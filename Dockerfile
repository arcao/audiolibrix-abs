FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
# Comma-separated book languages to keep (e.g. cs or cs,sk); empty keeps all.
ENV BOOK_LANGUAGES=""
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY src ./src
USER node
EXPOSE 3002
CMD ["node", "src/server.js"]
