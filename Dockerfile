# syntax=docker/dockerfile:1

# Exact versions resolved from the `devEngines` ranges in package.json.
ARG NODE_VERSION
ARG PNPM_VERSION

# using alpine base image to avoid `sharp` memory leaks.
# @see https://sharp.pixelplumbing.com/install#linux-memory-allocator

# build
FROM node:${NODE_VERSION:?required}-alpine AS build

ARG PNPM_VERSION

ENV PNPM_HOME="/pnpm"
ENV PATH="${PNPM_HOME}/bin:${PATH}"
RUN npm install --global "pnpm@${PNPM_VERSION:?required}"

RUN mkdir /app && chown -R node:node /app
WORKDIR /app

USER node

ENV CI=true

# Keep the fetched store in a layer so an imported CI cache can support offline installs.
COPY --chown=node:node pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm fetch

COPY --chown=node:node package.json ./
# Nuxt build prepares the app after the source and deployment settings are present.
# Skip only the project postinstall so approved dependency scripts still run.
RUN cp package.json /tmp/app-package.json \
    && node --input-type=module -e 'import fs from "node:fs"; const manifest = JSON.parse(fs.readFileSync("package.json", "utf8")); delete manifest.scripts.postinstall; fs.writeFileSync("package.json", JSON.stringify(manifest));' \
    && pnpm install --frozen-lockfile --offline \
    && mv /tmp/app-package.json package.json

COPY --chown=node:node ./ ./

ENV NODE_ENV=production

ARG NUXT_PUBLIC_APP_BASE_URL
ARG NUXT_PUBLIC_APP_BOTS
ARG NUXT_PUBLIC_APP_GOOGLE_SITE_VERIFICATION
ARG NUXT_PUBLIC_APP_IMPRINT_CUSTOM_CONFIG
ARG NUXT_PUBLIC_APP_IMPRINT_SERVICE_BASE_URL
ARG NUXT_PUBLIC_APP_MATOMO_BASE_URL
ARG NUXT_PUBLIC_APP_MATOMO_ID
ARG NUXT_PUBLIC_APP_SERVICE_ID

# to mount secrets which need to be available at build time
# @see https://docs.docker.com/build/building/secrets/
RUN pnpm run build

# serve
FROM node:${NODE_VERSION}-alpine AS serve

RUN mkdir /app && chown -R node:node /app
WORKDIR /app

USER node

COPY --from=build --chown=node:node /app/.output ./

ENV NODE_ENV=production

EXPOSE 3000

CMD ["node", "./server/index.mjs"]
