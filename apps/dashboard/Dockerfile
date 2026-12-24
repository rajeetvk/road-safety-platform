# Build from the repository root: docker build -f apps/dashboard/Dockerfile .

FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/contracts/package.json packages/contracts/
COPY packages/safety-core/package.json packages/safety-core/
COPY apps/api/package.json apps/api/
COPY apps/dashboard/package.json apps/dashboard/
COPY apps/mobile/package.json apps/mobile/
COPY edge/simulator/package.json edge/simulator/
RUN npm ci --no-audit --no-fund --include-workspace-root -w @road-safety/contracts -w @road-safety/dashboard
COPY packages/contracts packages/contracts
COPY apps/dashboard apps/dashboard

# Next.js writes these values into the browser code, so they are set here.
ARG NEXT_PUBLIC_API_URL=http://localhost:4000
ARG NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=
ARG NEXT_PUBLIC_GOOGLE_MAP_ID=
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build -w @road-safety/contracts && npm run build -w @road-safety/dashboard

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000 NEXT_TELEMETRY_DISABLED=1
COPY --from=build /app/apps/dashboard/.next/standalone ./
COPY --from=build /app/apps/dashboard/.next/static apps/dashboard/.next/static
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --start-period=10s \
  CMD wget -qO /dev/null http://127.0.0.1:3000/ || exit 1
CMD ["node", "apps/dashboard/server.js"]
