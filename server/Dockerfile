
# Stage 1: Build React frontend
FROM node:20-alpine AS client-build

WORKDIR /client

COPY client/package*.json ./
RUN npm install

COPY client/ ./
RUN npm run build


# Stage 2: Prepare backend
FROM node:20-alpine AS server

WORKDIR /app

COPY server/package*.json ./
RUN npm install --omit=dev

COPY server/ ./

# Copy the built React frontend into the backend image
COPY --from=client-build /client/dist ./client-dist

ENV NODE_ENV=production

EXPOSE 4000

USER node

CMD ["node", "src/index.js"]
