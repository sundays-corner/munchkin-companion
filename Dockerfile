FROM denoland/deno:latest
ARG VERSION
ENV DENO_DEPLOYMENT_ID=${VERSION}
WORKDIR /app

COPY . .
RUN deno install --allow-scripts
RUN deno task build

EXPOSE 8000
CMD ["deno","task", "start","--host", "0.0.0.0"]