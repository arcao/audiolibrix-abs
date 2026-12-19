# Dependencies are pure JavaScript: install them natively, not under QEMU.
FROM --platform=$BUILDPLATFORM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
# Comma-separated book languages to keep (e.g. cs or cs,sk); empty keeps all.
ENV BOOK_LANGUAGES=""
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src
USER node
EXPOSE 3002
CMD ["node", "src/server.js"]
