FROM node:24-bookworm-slim AS build
WORKDIR /app
RUN apt-get update && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx prisma generate && node scripts/build-production.mjs
EXPOSE 3000
CMD ["sh", "-c", "npx prisma migrate deploy && npm start"]
