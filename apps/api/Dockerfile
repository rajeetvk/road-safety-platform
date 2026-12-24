# Build from the repository root: docker build -f apps/api/Dockerfile .

FROM node:22-alpine AS manifests
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/contracts/package.json packages/contracts/
COPY packages/safety-core/package.json packages/safety-core/
COPY apps/api/package.json apps/api/
COPY apps/dashboard/package.json apps/dashboard/
COPY apps/mobile/package.json apps/mobile/
COPY edge/simulator/package.json edge/simulator/

FROM manifests AS build
RUN npm ci --no-audit --no-fund --include-workspace-root -w @road-safety/contracts -w @road-safety/api
COPY packages/contracts packages/contracts
COPY apps/api apps/api
RUN npm run build -w @road-safety/contracts && npm run build -w @road-safety/api

FROM manifests AS runtime
ENV NODE_ENV=production
RUN npm ci --no-audit --no-fund --omit=dev -w @road-safety/contracts -w @road-safety/api \
  && npm cache clean --force
COPY --from=build /app/packages/contracts/dist packages/contracts/dist
COPY --from=build /app/apps/api/dist apps/api/dist
COPY apps/api/migrations apps/api/migrations
WORKDIR /app/apps/api
USER node
EXPOSE 4000
HEALTHCHECK --interval=10s --timeout=3s --start-period=20s \
  CMD wget -qO- http://127.0.0.1:4000/health || exit 1
CMD ["node", "dist/main.js"]
