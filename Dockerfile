# Production image for AWS (ECS Fargate).
FROM node:24-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:24-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 NEXT_OUTPUT=standalone
# Public values are baked into the browser bundle at build time; secrets are never passed here.
ARG NEXT_PUBLIC_AUTH0_NAMESPACE=""
ENV NEXT_PUBLIC_AUTH0_NAMESPACE=$NEXT_PUBLIC_AUTH0_NAMESPACE
# One ID per deploy (the commit). A browser still on an older version is detected and fully reloaded instead of
# asking for script files that no longer exist (Next.js version-skew protection).
ARG NEXT_DEPLOYMENT_ID=""
ENV NEXT_DEPLOYMENT_ID=$NEXT_DEPLOYMENT_ID
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx next build --webpack

FROM node:24-slim AS run
WORKDIR /app
ARG NEXT_DEPLOYMENT_ID=""
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0 NEXT_DEPLOYMENT_ID=$NEXT_DEPLOYMENT_ID
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
# AWS sets HOSTNAME to the container's internal name; listen on every address so health checks reach it.
CMD ["sh", "-c", "HOSTNAME=0.0.0.0 exec node server.js"]
