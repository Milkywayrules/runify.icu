# API and notifications. Build with --build-arg APP=server or APP=notifications.
FROM oven/bun:1.3.14-slim
ARG APP
WORKDIR /app
COPY . .
RUN bun install --frozen-lockfile --production --filter "@runify/${APP}"
ENV NODE_ENV=production APP=${APP}
# Uploaded files when no bucket is set; a volume mounted here keeps this owner.
RUN mkdir -p /data/files && chown bun:bun /data/files
USER bun
CMD ["sh", "-c", "exec bun apps/$APP/src/index.ts"]
