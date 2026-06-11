# NOIR PREDICT — Football Intelligence, Refined.

NOIR PREDICT is a premium-feel football prediction platform built with React + TypeScript (Vite) frontend and a Node.js (Express) backend. It pulls live team and recent-match data from SportsDB using the API key set in `backend/.env` and uses OpenAI only for concise analyst-style commentary.

Quick start

1) Backend

```bash
cd backend
npm install
# Ensure Node 18+ so `fetch` is available.
# backend/.env includes SPORTSDB_API_KEY=123 and your OpenAI key for commentary.
node index.js
```

2) Frontend

```bash
cd frontend
npm install
npm run dev
```

Open the Vite URL (usually `http://localhost:5173`) and the backend should be on `http://localhost:3000`.

Notes
- SportsDB: the backend loads a broad live catalog of domestic and international soccer leagues from SportsDB and has no CSV fallback.
- OpenAI: the backend endpoint `/insights` uses the server-side `OPENAI_API_KEY` only for commentary. The server sends computed stats to the model and asks for concise analyst bullets.
- Navbar logo: place your uploaded asset at `frontend/public/navbar-logo.png` and the header will use it automatically.
- Security: never place your API keys in frontend code. Keep them in `backend/.env`.

