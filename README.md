# Simple Banking Application

This demonstration uses a FastAPI banking API, an Angular frontend, and Keycloak
for authentication. **All authenticated users share all banking data and can
perform all operations**, including viewing audit logs. There is no
customer-level authorization. This is not a production banking system.

## Requirements

- Python 3.10 or later
- Node.js and npm
- Docker with Compose, for the local Keycloak instance

## Run locally

### 1. Start Keycloak

From the repository root, set admin credentials in your terminal and start
Keycloak:

```powershell
$env:KEYCLOAK_ADMIN_USER = "admin"
$env:KEYCLOAK_ADMIN_PASSWORD = "<choose-a-local-password>"
docker compose up -d
```

Wait for Keycloak at `http://localhost:8080`, then open
`http://localhost:4200` after starting the frontend. The login page offers
registration. The realm is imported only when first created; its data persists
in the `keycloak-data` volume. Changes to the realm JSON do not automatically
update an already-imported realm.

The local realm enables public registration and uses Keycloak development mode.
It is for local use only. Never expose this configuration publicly.

### 2. Start the backend

From `backend`, create a virtual environment and install dependencies:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn main:app --reload
```

The API is at `http://127.0.0.1:8000`; documentation is at
`http://127.0.0.1:8000/docs`. All banking endpoints require a Keycloak bearer
access token with audience `banking-api`. The API validates the signature,
issuer, audience, expiry and token type against Keycloak's public keys.
The SQLite database remains at `backend/bank.db`; existing users are unchanged
and are not linked to Keycloak identities.

To use a different Keycloak realm, set `KEYCLOAK_ISSUER` to its exact issuer URL
and `KEYCLOAK_AUDIENCE` to its API audience before starting the API. Configure
the frontend's URL, realm, client ID and API URL in
`frontend/src/app/core/auth.ts` and configure the Keycloak client with the
appropriate redirect URIs, web origins, and access-token audience mapper.
Use HTTPS outside localhost.

### 3. Start the frontend

In another terminal, from `frontend`:

```powershell
npm ci
npm start
```

Open `http://localhost:4200`. Login uses the authorization-code flow with PKCE;
tokens are held in memory and refreshed before API requests. Sign out using
the portal button. The API validates access tokens locally; a token already
issued before logout remains usable until it expires.

## Tests

For backend authentication tests, install `httpx` in the backend virtual
environment and run:

```powershell
.\.venv\Scripts\python.exe -m pip install httpx
.\.venv\Scripts\python.exe -m unittest test_auth
```

Run these commands from `backend`. Build the frontend from `frontend` with
`npm run build`. To run the focused frontend authentication tests:

```powershell
npm test -- --watch=false --browsers=ChromeHeadless --include=src/app/core/auth.interceptor.spec.ts
```
