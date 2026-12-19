# API and notifications. Build with --build-arg APP=server or APP=notifications.
FROM oven/bun:1.3.14-slim
ARG APP
WORKDIR /app
COPY . .
RUN bun install --frozen-lockfile --production --filter "@runify/${APP}"
ENV NODE_ENV=production APP=${APP}
USER bun
CMD ["sh", "-c", "exec bun apps/$APP/src/index.ts"]
