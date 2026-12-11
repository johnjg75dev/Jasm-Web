FROM node:20-slim
WORKDIR /app
COPY package.json ./
RUN npm install
COPY server.js ./
ENV PLATFORM_CONFIG=/app/config.yaml
EXPOSE 8899
CMD ["node", "server.js"]
