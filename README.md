# Fashion Pairing Web

A small React + TypeScript frontend for the Fashion Pairing demo. The browser handles presentation and user input; FastAPI owns authentication, wardrobe data, pairing review, validation, and persistence.

## Run locally

1. Install Node.js 20 or newer.
2. Start the FastAPI backend (see the backend repository README).
3. Copy `.env.example` to `.env` and set `VITE_API_BASE_URL` if the API is not at `http://127.0.0.1:8000`.
4. Install dependencies and start Vite:

   ```bash
   npm install
   npm run dev
   ```

5. Open the local URL printed by Vite (usually `http://localhost:5173`).

The backend must allow the Vite origin through CORS. For email confirmation, add the frontend confirmation URL (for example `http://localhost:5173/auth/confirmed`) to the Supabase Auth redirect URL allow-list and set the backend `FRONTEND_ORIGIN` to the same origin. After confirming, sign in to establish a backend session. No Supabase SDK, database credentials, or LLM credentials belong in this frontend.

## MVP flow

- Create an account or sign in through the FastAPI auth endpoints.
- Add, browse, and remove shirt and pants garments in your wardrobe.
- Select one of each and request a backend pairing review.
- Edit the suggested name and explicitly save a pairing as an outfit.
- Browse saved outfits.

The session access token is kept in browser `sessionStorage` and attached as a bearer token to protected API requests. Signing out clears it.

## API contract

The API base URL is configured with `VITE_API_BASE_URL`. The frontend calls `/auth/signup`, `/auth/login`, `/wardrobe/garments`, `/wardrobe/pairings/review`, and `/wardrobe/outfits`. Request/response mapping is centralized in `src/api.ts`.
