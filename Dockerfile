FROM node:20-bookworm AS fe
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
COPY logo.png /app/logo.png
RUN mkdir -p public/img && cp /app/logo.png public/img/exeu-logo-final.png \
 && grep -rl 'footer-logo-5.png' src | xargs -r sed -i 's#/img/footer-logo-5.png#/img/exeu-logo-final.png#g'
RUN npx vite build

FROM mcr.microsoft.com/dotnet/sdk:8.0 AS be
WORKDIR /app
COPY backend/ ./backend/
RUN dotnet publish backend/Exeu.Api/Exeu.Api.csproj -c Release -o /out

FROM mcr.microsoft.com/dotnet/aspnet:8.0
WORKDIR /app
COPY --from=be /out ./
COPY --from=fe /app/frontend/dist ./wwwroot
COPY article-photos/ ./wwwroot/article-photos/
ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080
ENTRYPOINT ["dotnet","Exeu.Api.dll"]
