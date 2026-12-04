# Site `output: "export"` ile tamamen statik üretiliyor (out/); `next start` bu modda çalışmaz.
# Bu yüzden Node yalnızca build için kullanılır, servis eden nginx'tir (son imajda Node yok).

FROM node:lts-trixie-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM nginxinc/nginx-unprivileged:stable-alpine AS deploy
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/out /usr/share/nginx/html
EXPOSE 3000
