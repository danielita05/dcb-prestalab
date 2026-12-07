FROM node:22-alpine AS build
ARG APP_PATH=prestalab
ENV VITE_BASE_PATH=/${APP_PATH}/
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

FROM nginx:alpine
ARG APP_PATH=prestalab
ENV APP_PATH=${APP_PATH}
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html/${APP_PATH}
EXPOSE 80
