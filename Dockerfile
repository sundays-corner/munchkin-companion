FROM denoland/deno:latest
ARG VERSION
ENV DENO_DEPLOYMENT_ID=${VERSION}
WORKDIR /app

COPY . .
RUN deno install --allow-scripts
RUN deno task build

EXPOSE 8080
CMD ["deno", "serve", "-A", "_fresh/server.js"]