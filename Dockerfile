FROM node:22-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY server.js ./
COPY public ./public
COPY migrations ./migrations
COPY scripts ./scripts
RUN node --check public/game.js && node --check server.js && node --check scripts/migrate.js
ENV NODE_ENV=production
ENV PORT=8080
EXPOSE 8080
CMD ["npm", "start"]