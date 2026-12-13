FROM node:22-bookworm-slim

RUN apt-get update && apt-get install -y curl ca-certificates dumb-init \
 && curl -fsSLo /usr/share/keyrings/brave-browser-archive-keyring.gpg https://brave-browser-apt-release.s3.brave.com/brave-browser-archive-keyring.gpg \
 && curl -fsSLo /etc/apt/sources.list.d/brave-browser-release.sources https://brave-browser-apt-release.s3.brave.com/brave-browser.sources \
 && apt-get update && apt-get install -y brave-browser \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY package.json .
RUN npm install
COPY . .
USER node
CMD ["dumb-init", "node", "server.js"]
