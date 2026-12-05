FROM mcr.microsoft.com/dotnet/sdk:8.0 AS be
WORKDIR /app
COPY backend/ ./backend/
RUN dotnet publish backend/Exeu.Api/Exeu.Api.csproj -c Release -o /out

FROM mcr.microsoft.com/dotnet/aspnet:8.0
WORKDIR /app
COPY --from=be /out ./
# v1.8 storefront + dashboard: her index.html and entry bundle, plus the complete
# asset tree (hashed js chunks, css, fonts) and public images, copied wholesale.
COPY v18-live/ ./wwwroot/
COPY article-photos/ ./wwwroot/article-photos/
ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080
ENTRYPOINT ["dotnet","Exeu.Api.dll"]
