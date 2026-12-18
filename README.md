# Spotify Backend

Node.js and TypeScript REST API using Express and PostgreSQL.

## Local development

Create a local Compose environment file from the template, replace its sample password and JWT secret, then start the app and PostgreSQL:

```sh
cp .env.docker.example .env.docker
docker compose --env-file .env.docker up --build
```

The health endpoint is at `http://localhost:3000/health`. PostgreSQL is available to the host on port 5433 by default.

## API

- `GET /api/songs` lists and searches songs.
- `POST /api/songs` creates a song (admin JWT required).
- `PUT /api/songs/:id` updates a song (admin JWT required).
- `POST /api/auth/register` and `POST /api/auth/login` manage accounts.
- Playlist routes are under `/api/playlists`.

## AWS deployment

See [DEPLOYMENT_AWS.md](./DEPLOYMENT_AWS.md) for the production image, Secrets Manager, IAM, ECR, EC2, and RDS deployment configuration.

Do not commit `.env` files, AWS credentials, database passwords, JWT signing secrets, or private keys. Environment files are ignored by Git; only the example templates are intended to be tracked.
