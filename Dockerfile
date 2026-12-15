FROM node:20-alpine
WORKDIR /app
COPY server/package*.json server/
COPY client/package*.json client/
RUN npm install --prefix server --omit=dev && npm install --prefix client
COPY . .
RUN npm run build --prefix client
ENV NODE_ENV=production PORT=5000
EXPOSE 5000
CMD ["node", "server/src/index.js"]
