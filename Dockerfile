FROM node:20-bookworm-slim AS base
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json turbo.json ./
COPY apps/api/package.json ./apps/api/
COPY apps/client/package.json ./apps/client/

# Install all deps
RUN npm ci

# Copy source
COPY apps/api ./apps/api
COPY apps/client ./apps/client

# Build client
FROM base AS client-build
RUN npm run build --filter=client

# Build API
FROM base AS api-build
RUN npm run build --filter=api
RUN npx prisma generate --schema=apps/api/src/prisma/schema.prisma

# Final image
FROM node:20-bookworm-slim AS runner
WORKDIR /app

# Install Railpack
RUN apt-get update && apt-get install -y --no-install-recommends curl bash git ca-certificates && rm -rf /var/lib/apt/lists/*
RUN curl -fsSL https://railpack.com/install.sh | sh -s -- --bin-dir /usr/local/bin && \
    command -v railpack >/dev/null 2>&1 && \
    railpack --version

# Install Docker CLI
RUN apt-get update && apt-get install -y --no-install-recommends docker.io && rm -rf /var/lib/apt/lists/*

COPY --from=api-build /app/apps/api/dist ./apps/api/dist
COPY --from=api-build /app/node_modules ./node_modules
COPY --from=client-build /app/apps/client/dist ./apps/client/dist
COPY apps/api/src/prisma ./apps/api/src/prisma
COPY package.json ./

# Railpack CLI changed `--image` -> `--name` (v0.23+). Ensure runtime uses the correct flag.
RUN sed -i "s/--image/--name/g" /app/apps/api/dist/pipeline/railpack.service.js

EXPOSE 3001
CMD ["sh", "-c", "npx prisma migrate deploy --schema=apps/api/src/prisma/schema.prisma && node apps/api/dist/main"]

