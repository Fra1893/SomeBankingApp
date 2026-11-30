FROM node:20-alpine AS build

WORKDIR /app

RUN apk add --no-cache git

RUN git clone -b develop https://github.com/Fra1893/SomeBankingApp.git /tmp/repo && \
    cp -r /tmp/repo/frontend/* /app/ && \
    rm -rf /tmp/repo

RUN npm install && npm run build

FROM nginx:alpine
COPY --from=build /app/dist/SomeBankingFrontend/browser /usr/share/nginx/html
EXPOSE 80