# 003 One container and Postgres on the home server

Replaces [001](001_initial_architecture.md) and [002](002_dynamodb_table_structure.md).

## Considerations

001 ruled out a long-running container because of the cost of hosting one.
There is now a home server that runs all the time anyway, so another container on it costs nothing extra.

We also want features that suit a long-running server better than Lambda: websockets, and signing in on the backend.

## Design

One image holds a FastAPI application, which serves both the API and the built frontend. Postgres stores the data.
The home server deploys them from `compose.yml` whenever CI publishes a new image.

Serving the frontend and API from one address means there is no CORS to manage, and the browser sends the login cookie with each API call.

### Users

Cloudflare Access sits in front of the application and only lets in the household.
It signs a token for each request, which the application checks to find out who the user is.
Recipes and planned days record who created and last changed them.

The frontend still has its own Google sign in for now, which doesn't affect who the backend thinks the user is.

### Data

- `recipes` has a row for each recipe.
- `plan_days` has a row for each planned day, rather than one item for the whole plan. This lets us add updates to a single day later.
- A planned day holds a copy of its recipe, as it did in DynamoDB. Editing or deleting a recipe doesn't change what was planned.
- Days over 60 days old are hidden from the API but kept, where they used to be deleted.

### Structure

Each feature has its own package, and only its `service.py` reads or writes its data.
Anything that needs to happen when data changes has one place to go.

### Live updates

Open pages have a websocket, which sends the whole plan each time it changes. The plan is small, and this way a missed message can't leave a page out of date.
Pages save only the days that changed, so two people can edit the plan at once. If they change the same day, the last save wins.

The app tells its websockets about changes in memory, so it has to run as one process. Running more would need something shared, such as Postgres's `LISTEN` and `NOTIFY`.
