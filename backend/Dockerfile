FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

COPY Barberia.slnx .
COPY Barberia.Api/Barberia.Api.csproj Barberia.Api/
COPY Barberia.Application/Barberia.Application.csproj Barberia.Application/
COPY Barberia.Domain/Barberia.Domain.csproj Barberia.Domain/
COPY Barberia.Infrastructure/Barberia.Infrastructure.csproj Barberia.Infrastructure/
RUN dotnet restore Barberia.Api/Barberia.Api.csproj

COPY . .
RUN dotnet publish Barberia.Api/Barberia.Api.csproj -c Release -o /app --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS runtime
WORKDIR /app
COPY --from=build /app .

ENV ASPNETCORE_ENVIRONMENT=Production
EXPOSE 8080
ENV PORT=8080

ENTRYPOINT ["dotnet", "Barberia.Api.dll"]
