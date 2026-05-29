# Stage 1: install dependencies
FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json .
RUN npm ci

# Stage 2: dev server
FROM node:20-alpine AS runtime
WORKDIR /app

# node:alpine ships with a built-in 'node' user (uid=1000) — use it
COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --chown=node:node . .

USER node

EXPOSE 5173

HEALTHCHECK --interval=30s --timeout=10s --retries=3 --start-period=15s \
  CMD wget -qO- http://localhost:5173 > /dev/null 2>&1 || exit 1

CMD ["npm", "run", "dev", "--", "--host"]
