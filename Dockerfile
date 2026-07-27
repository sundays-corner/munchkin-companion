FROM denoland/deno:latest
# Fresh uses this to bust client-side caches between deploys.
ARG VERSION=dev
ENV DENO_DEPLOYMENT_ID=${VERSION}
WORKDIR /app

# Install dependencies first so edits to source do not invalidate this layer.
COPY deno.json deno.lock ./
RUN deno install --allow-scripts

COPY . .
RUN deno task build

# Vite leaves the driver's https:// imports external, and its authentication path
# is loaded lazily on top of that, so `deno task build` caches neither. Without
# this the container fetches ~40 modules from deno.land on its first database
# connection, making startup depend on a third-party CDN staying reachable.
# Keep the version in step with main.ts.
RUN deno cache https://deno.land/x/mongo@v0.34.0/mod.ts \
               https://deno.land/x/mongo@v0.34.0/src/auth/mod.ts

EXPOSE 8000
# `deno serve` already listens on 0.0.0.0:8000 by default.
CMD ["deno", "task", "start"]
