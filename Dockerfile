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

EXPOSE 8000
# `deno serve` already listens on 0.0.0.0:8000 by default.
CMD ["deno", "task", "start"]
