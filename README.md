# ReviewPilot dashboard

This is the standalone React/Vite dashboard and can be pushed to its own repository.

## Run locally

Start the NestJS API from the backend repository with `npm run start:dev`, then in a second terminal:

```powershell
npm ci
npm run dev
```

Open the Vite URL shown in the terminal (default `http://localhost:5173`). The dev server proxies `/api` and `/auth` requests to `http://localhost:3000`. To use a separately hosted API, set `VITE_API_URL` to its base URL before starting or building the frontend.

The API and PostgreSQL database must be configured and running. Users sign in with GitHub before accessing review data. Configure the GitHub App callback and CORS origin on the backend; see the backend repository's README for its environment variables. The dashboard reads `GET /api/dashboard`, `GET /api/reviews`, and `GET /api/reviews/:reviewId`; finding feedback is sent to `POST /api/reviews/:reviewId/findings/:findingId/feedback`.

Build the static frontend bundle with:

```powershell
npm run build
```

The output is written to `dist/`.

## Deploy on Render

Create a Static Site from this repository and leave **Root Directory** empty (the repository itself is the frontend root). Use `npm ci && npm run build` as the build command and `dist` as the publish directory. Set `VITE_API_URL` to the backend Web Service URL and add a rewrite from `/*` to `/index.html`.
