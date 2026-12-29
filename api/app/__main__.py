"""Runs the server with python -m app."""

import uvicorn

if __name__ == "__main__":
    # No log_config, so that Uvicorn's lines are JSON too (see logging.py).
    uvicorn.run("app.main:create_app", factory=True, host="0.0.0.0", port=8080, log_config=None)
