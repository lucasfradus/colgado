# Imagen oficial de Playwright: trae Chromium y sus dependencias. La versión tiene que
# coincidir con la de "playwright" en package.json.
FROM mcr.microsoft.com/playwright:v1.66.0-noble
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json* ./
RUN npm install --omit=dev --no-audit --no-fund
COPY *.js ./
USER pwuser
EXPOSE 8080
CMD ["node", "server.js"]
