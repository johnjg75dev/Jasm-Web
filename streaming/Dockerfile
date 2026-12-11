FROM node:20-slim
WORKDIR /app
COPY package.json ./
RUN npm install
COPY server.js ./
COPY config.yaml ./
ENV PLATFORM_CONFIG=/app/config.yaml
EXPOSE 3003
CMD ["node", "server.js"]
