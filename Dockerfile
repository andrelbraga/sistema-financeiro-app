FROM postgres:15-alpine

ENV POSTGRES_DB=sistema_financeiro \
  POSTGRES_USER=postgres \
  POSTGRES_PASSWORD=postgres

# Copy initialization SQL to Postgres entrypoint directory so it runs on first start
COPY docker/init/init.sql /docker-entrypoint-initdb.d/init.sql

EXPOSE 5432
