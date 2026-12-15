# UI Athlete Hub: build statica Nuxt (SPA) servita da nginx.
# nginx inoltra /api/ al gateway, così UI e API stanno sullo stesso dominio:
# niente CORS e i cookie di login (HttpOnly, SameSite=Lax) funzionano.

FROM node:22-alpine AS build
WORKDIR /app
RUN corepack enable

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .

# Le variabili VITE_* vengono fissate nel codice al momento della build.
# /api/v1 è relativo: la UI chiama lo stesso dominio da cui è servita.
ARG VITE_ATHLETE_HUB_API=/api/v1
ARG VITE_ATHLETE_HUB_SITE_URL=
ARG VITE_REQUIRE_INVITATION_CODE=
ARG VITE_EMAILJS_SERVICE_ID=
ARG VITE_EMAILJS_TEMPLATE_ID=
ARG VITE_EMAILJS_PUBLIC_KEY=
ARG VITE_ATHLETE_HUB_FORM_ENDPOINT=
ENV VITE_ATHLETE_HUB_API=$VITE_ATHLETE_HUB_API \
    VITE_ATHLETE_HUB_SITE_URL=$VITE_ATHLETE_HUB_SITE_URL \
    VITE_REQUIRE_INVITATION_CODE=$VITE_REQUIRE_INVITATION_CODE \
    VITE_EMAILJS_SERVICE_ID=$VITE_EMAILJS_SERVICE_ID \
    VITE_EMAILJS_TEMPLATE_ID=$VITE_EMAILJS_TEMPLATE_ID \
    VITE_EMAILJS_PUBLIC_KEY=$VITE_EMAILJS_PUBLIC_KEY \
    VITE_ATHLETE_HUB_FORM_ENDPOINT=$VITE_ATHLETE_HUB_FORM_ENDPOINT

RUN pnpm run generate

FROM nginx:1.27-alpine AS runtime
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/.output/public /usr/share/nginx/html
EXPOSE 80
