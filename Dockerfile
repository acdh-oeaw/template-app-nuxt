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

# Build-time environment variables are passed as a single secret, so they don't need to be listed here.
# It is a shell script with an assignment for each variable, which `.env` files are as well.
# @see https://docs.docker.com/build/building/secrets/
# Secrets don't invalidate the build cache, so the sha256 hash of the file is passed as a build arg.
ARG BUILD_ENV_HASH

# Installing dependencies also validates the variables, because it runs `nuxt prepare`.
RUN --mount=type=secret,id=build_env,uid=1000,required=true \
	echo "${BUILD_ENV_HASH:?required}  /run/secrets/build_env" | sha256sum -c - \
	&& set -a && . /run/secrets/build_env && set +a \
	&& pnpm install --frozen-lockfile --offline \
	&& NODE_ENV=production pnpm run build

# serve
FROM node:${NODE_VERSION}-alpine AS serve

RUN mkdir /app && chown -R node:node /app
WORKDIR /app

USER node

COPY --from=build --chown=node:node /app/.output ./

ENV NODE_ENV=production

# Name of the app in its traces.
ARG OTEL_SERVICE_NAME
ENV OTEL_SERVICE_NAME="${OTEL_SERVICE_NAME}"
# The collector of the ACDH cluster. Without an endpoint, the app is not traced.
ENV OTEL_EXPORTER_OTLP_ENDPOINT="http://k8s-infra-otel-agent.signoz-k8s-infra:4318"

EXPOSE 3000

CMD ["node", "./server/index.mjs"]
