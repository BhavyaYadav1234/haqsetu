FROM node:22-alpine
WORKDIR /app
COPY package.json server.js ./
COPY api ./api
COPY public ./public
EXPOSE 8080
CMD ["npm", "start"]