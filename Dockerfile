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

COPY --chown=node:node package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# Node.js is provided by the base image.
ENV PNPM_CONFIG_RUNTIME=false

RUN pnpm fetch

COPY --chown=node:node ./ ./

ARG NUXT_PUBLIC_APP_BASE_URL
ARG NUXT_PUBLIC_APP_BOTS
ARG NUXT_PUBLIC_APP_GOOGLE_SITE_VERIFICATION
ARG NUXT_PUBLIC_APP_IMPRINT_CUSTOM_CONFIG
ARG NUXT_PUBLIC_APP_IMPRINT_SERVICE_BASE_URL
ARG NUXT_PUBLIC_APP_MATOMO_BASE_URL
ARG NUXT_PUBLIC_APP_MATOMO_ID
ARG NUXT_PUBLIC_APP_SERVICE_ID

RUN pnpm install --frozen-lockfile --offline

ENV NODE_ENV=production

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
