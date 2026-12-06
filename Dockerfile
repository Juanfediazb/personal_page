# The personal page is static, so the image is just nginx and the built folder.
# Build the site first, then build from this directory:
#
#   pnpm build
#   docker build -t personal-page .
#   docker run --rm -p 8080:80 personal-page
#
# then open http://localhost:8080

FROM nginx:stable-alpine
LABEL org.opencontainers.image.title="jfdiazbus personal page" \
      org.opencontainers.image.description="Services, blog and accounts, built to static files and served by nginx"
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY dist/ /usr/share/nginx/html/
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD wget --quiet --spider http://127.0.0.1/ || exit 1
