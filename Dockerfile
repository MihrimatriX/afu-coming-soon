# Site `output: "export"` ile tamamen statik üretiliyor (out/); `next start` bu modda çalışmaz.
# Node yalnızca build için kullanılır. Dışarıya açma, gzip ve cache sunucudaki nginx reverse proxy'de;
# konteyner sadece dosyaları verir: static-web-server, Rust ile yazılmış tek dosyalık sunucu (~5 MB imaj).

FROM node:lts-trixie-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM joseluisq/static-web-server:2 AS deploy
COPY --from=build /app/out /public
# IPv4'e bağlan (IPv6'sız host'larda [::] açılmıyor); cache ve sıkıştırma reverse proxy'nin işi
ENV SERVER_HOST=0.0.0.0 \
    SERVER_PORT=3000 \
    SERVER_ROOT=/public \
    SERVER_ERROR_PAGE_404=/public/404.html \
    SERVER_CACHE_CONTROL_HEADERS=false \
    SERVER_COMPRESSION=false
EXPOSE 3000
