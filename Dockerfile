FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
RUN apt-get update && apt-get install -y --no-install-recommends curl unzip ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /src
RUN curl -fsSL -o s.zip "https://github.com/shahygamal2026/exeu/releases/download/v1.9-bigger-switcher/1-exeu-source-v1.9.zip" && unzip -q s.zip
RUN dotnet publish exeu-source-v1.9/v1.6-original-source/exeu-app/backend/Exeu.Api/Exeu.Api.csproj -c Release -o /out
RUN mkdir -p /out/wwwroot && cp -r exeu-source-v1.9/deployed-live-build/. /out/wwwroot/ && cp -r exeu-source-v1.9/v1.6-original-source/exeu-app/frontend/public/. /out/wwwroot/
FROM mcr.microsoft.com/dotnet/aspnet:8.0
WORKDIR /app
COPY --from=build /out .
ENV ASPNETCORE_ENVIRONMENT=Production
ENV Database__Provider=Sqlite
ENV ConnectionStrings__Default="Data Source=/app/exeu.db"
ENV Seed__DemoAccounts=false
EXPOSE 8080
CMD ["sh","-c","ASPNETCORE_URLS=http://0.0.0.0:${PORT:-8080} dotnet Exeu.Api.dll"]
