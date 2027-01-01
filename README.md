# Recipe manager

An application for a household to manage a list of recipes and help with meal planning.

One container runs a FastAPI application, which serves the API and a React / Vite single page application. Postgres stores the data.
It's designed to run on a home server behind [Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/access-controls/), which decides who can use it.

`docs/adr` explains why it's built this way.

## On a phone

The site can go on a phone's home screen, and then opens like an app. On an iPhone, open it in Safari and choose **Share**, then **Add to Home Screen**. On Android, open it in Chrome and choose **Add to Home screen** from the menu. An iPhone asks for a login again the first time. The app needs a connection, and keeps no recipes on the phone.

## Development

You need Docker, [uv](https://docs.astral.sh/uv/) and the Node version in `.nvmrc`.

To run everything as it runs on the server, at http://localhost:8080:

```bash
export DB_PASSWORD=dev DATA_DIR=/unused
docker compose -f compose.yml -f compose.dev.yml up --build
```

Every request counts as `test@example.com`. Set `DEV_USER_EMAIL` to be someone else.

For live reloading, keep the containers running, create `frontend/.env` from `frontend/.env.example` with `VITE_API_BASE_URL="http://localhost:8080"`, and run:

```bash
cd frontend
npm ci
npm start
```

### Tests

The tests use a real Postgres. By default that's the one from the command above, in a separate `recipes_test` database. The password has to be `recipes`, so either set `DB_PASSWORD=recipes` before you first start it, or set `TEST_DATABASE_URL`.

```bash
cd api
uv run pytest
uv run ruff check . && uv run ruff format .
```

The browser tests need Chrome, and use the app from the first command above. **They delete every recipe and planned day in it.**

```bash
cd e2e
npm ci
npm test
```

### Changing the database

Change the models, then create a migration and check what it does:

```bash
cd api
DATABASE_URL=postgresql+psycopg://recipes:dev@localhost:5433/recipes uv run alembic revision --autogenerate --rev-id 0002 -m "Describe the change"
```

The container applies migrations when it starts.

## Settings

| Variable                 | Use                                                                              |
| ------------------------ | -------------------------------------------------------------------------------- |
| `DB_PASSWORD`            | The database password. It goes into a URL, so use only letters and digits        |
| `DATA_DIR`               | The folder on the server that holds the database                                 |
| `ACCESS_TEAM_DOMAIN`     | The Cloudflare Access team domain, such as `my-team.cloudflareaccess.com`         |
| `ACCESS_AUD`             | The audience (AUD) tag of the Access application in front of this one            |
| `GOOGLE_CREDENTIALS_B64` | The key of the service account that updates the calendar, from `base64 < key.json \| tr -d '\n'` |
| `GOOGLE_CALENDAR_ID`     | The calendar to update. **Every event in it is replaced**, so don't share it with anything else |
| `IMAGE_TAG`              | The image to run. Defaults to `main`                                             |

### Google set up

1. Create a Google Cloud project and enable the Calendar API. This application uses no paid resources in Google Cloud.
2. Create a service account and save its JSON key for `GOOGLE_CREDENTIALS_B64`.
3. Create a new Google Calendar, and share edit permissions with the service account's email.

## Deployment

A push to `main` runs the tests, then publishes `ghcr.io/alex9smith/recipe-manager` with the tags `main` and `sha-<commit>`. The server checks for changes every 5 minutes.

The calendar is updated by a separate scheduled run:

```bash
docker compose run --rm calendar-sync
```

It tries 3 times. If it still fails, the last line of its output starts with the reason.

### Rolling back

Set `IMAGE_TAG` to an earlier `sha-` tag. If a migration was added since then, undo it first, using the newer image. An older image can't start on a database with a migration it doesn't know.

```bash
docker compose exec web alembic downgrade <the older image's last migration>
```

### Moving the data from DynamoDB

```bash
aws dynamodb scan --table-name recipe_manager --output json > export.json
docker exec -i recipe-manager-web-1 python -m app.import_dynamodb < export.json
```

It refuses to touch a database that already has data, unless you add `--replace`. Keep the export out of the repo.
