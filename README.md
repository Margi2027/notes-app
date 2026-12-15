# React + FastAPI + PostgreSQL + Redis Dashboard

A containerized full-stack notes application built with **React
(Vite)**, **Nginx**, **FastAPI**, **PostgreSQL**, **Redis**, and
**Docker Compose**.

The application demonstrates a practical multi-container architecture:

-   React provides the browser-based user interface.
-   Nginx serves the compiled React application and reverse-proxies API
    requests to FastAPI.
-   FastAPI exposes REST APIs and implements the application logic.
-   PostgreSQL stores notes as the persistent source of truth.
-   Redis caches the notes-list response to reduce repeated database
    reads.
-   Docker Compose runs the services on separate application and data
    networks.
-   External Docker volumes preserve PostgreSQL and Redis data across
    container recreation.

> This is a production-oriented learning starter, not a fully hardened
> production deployment. Review the security and operational checklist
> before exposing it publicly.

------------------------------------------------------------------------

## 1. Architecture

``` text
                    Browser
                       |
                       | http://localhost:8082
                       v
              +-------------------+
              |   Frontend        |
              |   Nginx :80      |
              |   Host :8082     |
              +-------------------+
                       |
             /api/*    | Reverse proxy
                       v
              +-------------------+
              |   FastAPI         |
              |   Backend :8000  |
              |   Host :8081     |
              +-------------------+
                    /       \
                   /         \
                  v           v
        +----------------+  +----------------+
        | PostgreSQL     |  | Redis          |
        | Container :5432|  | Container :6379|
        | Host :5444     |  | Host :6371     |
        +----------------+  +----------------+
               |                    |
               v                    v
        postgres-app           redis-app
        external volume        external volume
```

### Docker network design

  Service      `app-network`   `data-network`
  ---------- --------------- ----------------
  frontend               Yes               No
  backend                Yes              Yes
  postgres                No              Yes
  redis                   No              Yes

The frontend reaches the backend through the application network. The
backend reaches PostgreSQL and Redis through the data network.

Containers use Compose service names for internal communication:

-   PostgreSQL: `postgres:5432`
-   Redis: `redis:6379`
-   Backend: `backend:8000`

The browser uses the host-published frontend port:
`http://localhost:8082`.

------------------------------------------------------------------------

## 2. Technology stack

  Component           Technology       Responsibility
  ------------------- ---------------- ------------------------------------
  Frontend            React + Vite     User interface
  Web server          Nginx            Static files and API reverse proxy
  Backend             FastAPI          REST API and application logic
  Database            PostgreSQL 16    Persistent application data
  Cache               Redis 7          Temporary cached responses
  Container runtime   Docker           Container execution
  Orchestration       Docker Compose   Multi-container lifecycle

------------------------------------------------------------------------

## 3. Project structure

The main project is organized into frontend, backend, and Compose
configuration directories.

``` text
redis-postgres-dashboard/
├── frontend/
│   ├── Dockerfile
│   ├── nginx configuration
│   ├── package.json
│   └── source files
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   └── app/
│       ├── main.py
│       └── application modules
├── .env
├── .env.example
└── docker-compose.yml
```

The exact source-file layout may contain additional files depending on
the version of the project.

------------------------------------------------------------------------

## 4. Prerequisites

Install the following on your Linux machine:

-   Docker Engine
-   Docker Compose plugin
-   Git (optional, for source control)
-   A web browser

Verify Docker:

``` bash
docker --version
docker compose version
```

------------------------------------------------------------------------

## 5. Configure environment variables

Create your environment file from the example, if one is provided:

``` bash
cp .env.example .env
```

Otherwise, create `.env` in the project root:

``` env
POSTGRES_DB=appdb
POSTGRES_USER=app_user
POSTGRES_PASSWORD=REPLACE_WITH_A_STRONG_PASSWORD

CACHE_TTL_SECONDS=30

DATABASE_URL=postgresql+psycopg://app_user:REPLACE_WITH_A_STRONG_PASSWORD@postgres:5432/appdb
REDIS_URL=redis://redis:6379/0
```

Replace the placeholder password in both `POSTGRES_PASSWORD` and
`DATABASE_URL` with the same password.

If the password contains reserved URL characters such as `@`, `:`, `/`,
`#`, or `%`, URL-encode the password portion in `DATABASE_URL`. A strong
URL-safe password avoids this complication.

**Important:**

-   Do not commit `.env` to Git.
-   Keep `.env` out of public repositories.
-   Do not reuse passwords from other projects.
-   Restrict access to environment files.
-   The database URL uses `postgres` as the hostname because that is the
    service name on the Docker network. Do not use `localhost` from
    inside the backend container.

------------------------------------------------------------------------

## 6. Create external Docker networks and volumes

This project uses external networks and named volumes. Create them
before starting the Compose application.

### Create networks

``` bash
docker network create --driver bridge app-network
docker network create --driver bridge data-network
```

### Create persistent volumes

``` bash
docker volume create postgres-app
docker volume create redis-app
```

Verify:

``` bash
docker network ls
docker volume ls
```

Because these resources are declared as external in Compose, Compose
expects them to exist already.

**Data safety:** Container recreation does not require deleting these
volumes. Never run `docker volume rm postgres-app` or
`docker volume rm redis-app` unless you intentionally want to remove the
corresponding persisted data and have verified backups.

------------------------------------------------------------------------

## 7. Start the application

From the project root:

``` bash
docker compose up -d --build
```

This builds the frontend and backend images and starts the services in
the background.

Check the containers:

``` bash
docker compose ps
```

Follow logs:

``` bash
docker compose logs -f
```

Follow an individual service:

``` bash
docker compose logs -f frontend
docker compose logs -f backend
docker compose logs -f postgres
docker compose logs -f redis
```

### Expected host port mappings

The frontend Nginx server listens on port **80 inside its container**.
The correct Compose mapping is:

``` yaml
frontend:
  ports:
    - "8082:80"
```

The mapping format is:

``` text
HOST_PORT:CONTAINER_PORT
```

Expected mappings:

  Service             Host port   Container port
  ----------------- ----------- ----------------
  Frontend Nginx           8082               80
  FastAPI backend          8081             8000
  PostgreSQL               5444             5432
  Redis                    6371             6379

Open the frontend:

``` text
http://localhost:8082
```

The backend API is available at:

``` text
http://localhost:8081
```

------------------------------------------------------------------------

## 8. Application API

The application provides note-management endpoints.

### List notes

``` http
GET /api/notes
```

Expected flow:

1.  FastAPI checks Redis for the cached notes list.
2.  If the cache exists, the cached response is returned.
3.  If the cache is missing, FastAPI reads the notes from PostgreSQL.
4.  FastAPI stores the result in Redis for the configured cache TTL.
5.  The response is returned to the client.

### Create a note

``` http
POST /api/notes
Content-Type: application/json
```

Example request body (adjust fields to match the application's schema):

``` json
{
  "title": "Learn Docker",
  "content": "Understand Docker networks and volumes"
}
```

Expected flow:

1.  FastAPI receives the request.
2.  The note is written to PostgreSQL.
3.  The relevant Redis cache entry is invalidated.
4.  The next list request reloads current data from PostgreSQL and
    repopulates Redis.

The exact request schema and response fields are defined by the backend
implementation.

------------------------------------------------------------------------

## 9. PostgreSQL and Redis checks

### Check PostgreSQL

``` bash
docker exec -it postgres psql -U app_user -d appdb
```

Inside `psql`:

``` sql
\dt
SELECT * FROM notes;
\q
```

The table name may differ if the application model or migrations have
been changed.

### Check Redis

``` bash
docker exec -it redis redis-cli
```

Inside the Redis prompt:

``` redis
PING
KEYS *
GET notes:list
```

Expected response to `PING`:

``` text
PONG
```

Use `KEYS *` only for small development datasets. For production Redis
instances, prefer `SCAN` to avoid blocking Redis while iterating over
keys.

------------------------------------------------------------------------

## 10. Useful Docker Compose commands

  Task                                 Command
  ------------------------------------ --------------------------------------------------
  Start all services                   `docker compose up -d`
  Build and start                      `docker compose up -d --build`
  List services                        `docker compose ps`
  Follow all logs                      `docker compose logs -f`
  Backend logs                         `docker compose logs -f backend`
  Frontend logs                        `docker compose logs -f frontend`
  Restart backend                      `docker compose restart backend`
  Recreate frontend                    `docker compose up -d --force-recreate frontend`
  Rebuild frontend                     `docker compose up -d --build frontend`
  Stop and remove Compose containers   `docker compose down`

`docker compose down` removes the Compose containers and default Compose
resources, but it does not remove the external volumes and external
networks declared by this project.

Avoid `docker compose down -v` as a routine cleanup command. Understand
exactly which volumes are attached before removing data.

------------------------------------------------------------------------

## 11. Troubleshooting

### A. Browser says "This site can't be reached"

Check the frontend container:

``` bash
docker compose ps
docker logs frontend
```

Check the published port:

``` bash
docker port frontend
```

The expected mapping is similar to:

``` text
80/tcp -> 0.0.0.0:8082
```

Test locally:

``` bash
curl -I http://localhost:8082
```

If Nginx listens on container port 80, make sure Compose contains:

``` yaml
ports:
  - "8082:80"
```

Then recreate only the frontend:

``` bash
docker compose up -d --force-recreate frontend
```

### B. Backend cannot authenticate to PostgreSQL

Typical error:

``` text
password authentication failed for user "app_user"
```

Check that `DATABASE_URL` uses the actual PostgreSQL username, password,
database, and service hostname.

Connect locally:

``` bash
docker exec -it postgres psql -U app_user -d appdb
```

If the password stored in PostgreSQL needs to be changed, use:

``` sql
\password app_user
```

Update the password in both `POSTGRES_PASSWORD` and `DATABASE_URL` in
`.env`, then recreate the backend:

``` bash
docker compose up -d --force-recreate backend
```

**PostgreSQL initialization detail:** The official PostgreSQL image
applies `POSTGRES_USER`, `POSTGRES_PASSWORD`, and `POSTGRES_DB` when
initializing an empty data directory. Changing these environment
variables later does not automatically change an existing database
role's password. Change the role password inside PostgreSQL.

### C. Backend is unhealthy

Inspect:

``` bash
docker compose ps
docker logs backend
docker inspect backend --format '{{json .State.Health}}'
```

Check database and Redis health:

``` bash
docker compose ps postgres redis
```

### D. Frontend loads but API requests fail

Check:

1.  Backend is running and healthy.
2.  Nginx reverse-proxy configuration points to `backend:8000`.
3.  Frontend API requests use the expected `/api/` path.
4.  Frontend and backend share `app-network`.

Useful checks:

``` bash
docker network inspect app-network
docker logs frontend
docker logs backend
```

### E. Redis connection errors

Check Redis:

``` bash
docker exec -it redis redis-cli ping
```

Check that the backend uses:

``` env
REDIS_URL=redis://redis:6379/0
```

The backend and Redis must share `data-network`.

------------------------------------------------------------------------

## 12. Data persistence

PostgreSQL and Redis use named external volumes:

-   `postgres-app`
-   `redis-app`

These volumes store data outside the lifecycle of individual containers.
Removing and recreating a container does not normally remove its named
volume.

Inspect volume details:

``` bash
docker volume inspect postgres-app
docker volume inspect redis-app
```

Persistent volumes are not backups. For important data, configure and
test regular database backups and recovery.

------------------------------------------------------------------------

## 13. Security and production-hardening checklist

Before exposing this application to the internet:

-   [ ] Remove public host port mappings for PostgreSQL and Redis unless
    operationally required.
-   [ ] Keep the database and cache reachable only through the private
    data network.
-   [ ] Use strong, unique secrets and a secure secret-management
    process.
-   [ ] Keep `.env` out of source control.
-   [ ] Configure HTTPS/TLS at an appropriate ingress or reverse-proxy
    layer.
-   [ ] Add authentication and authorization to application APIs.
-   [ ] Validate and limit incoming request data.
-   [ ] Use database migrations (for example, Alembic) instead of
    relying on automatic table creation for schema changes.
-   [ ] Configure database backups and test restore procedures.
-   [ ] Configure log collection, monitoring, and alerting.
-   [ ] Review container privileges, user IDs, image updates, and
    resource limits.
-   [ ] Review Redis persistence and recovery requirements.
-   [ ] Add application-level readiness and liveness checks.
-   [ ] Review CORS, security headers, and rate limiting.

The current Compose configuration publishes backend, PostgreSQL, and
Redis ports on the host for development access. In a production
deployment, normally publish only the frontend or a dedicated
ingress/reverse proxy and keep data services private.

------------------------------------------------------------------------

## 14. Learning outcomes

This project provides hands-on experience with:

1.  Building a React frontend and a FastAPI backend.
2.  Creating Dockerfiles and building container images.
3.  Running multiple services with Docker Compose.
4.  Configuring Docker bridge networks and service-name DNS.
5.  Persisting data with external named volumes.
6.  Connecting FastAPI to PostgreSQL.
7.  Using Redis as an application cache.
8.  Configuring Nginx as a reverse proxy.
9.  Configuring health checks and service dependencies.
10. Troubleshooting port mappings, container logs, database
    authentication, and service connectivity.

------------------------------------------------------------------------

## 15. Quick start summary

After creating `.env`, external networks, and external volumes:

``` bash
docker compose up -d --build
docker compose ps
curl -I http://localhost:8082
```

Open:

``` text
http://localhost:8082
```

To inspect logs:

``` bash
docker compose logs -f
```

------------------------------------------------------------------------

## License

Add a license before distributing this project publicly.
