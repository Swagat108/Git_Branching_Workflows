# MERN Calculator

A small React and Vite calculator with an Express API and optional MongoDB history. Calculations continue to work when MongoDB is unavailable; history is kept in memory for that backend session.

## Requirements

- Node.js 20.19+ or 22.12+
- MongoDB (optional; omit `MONGO_URI` to use in-memory history)

## Setup

1. Install dependencies from the project root:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and set `MONGO_URI` if you want persistent history.

3. Start the backend and frontend together:

   ```bash
   npm run dev
   ```

   The API runs on port 5000 and Vite serves the app on port 5173. Vite proxies `/api` requests to the backend. You can set `PORT` in `.env` for the backend; update the Vite proxy in `FrontEnd/vite.config.js` to match if you change it.

## Other commands

- `npm start` starts the backend.
- `npm run client` starts only the frontend.
- `npm run build` creates a production frontend build in `FrontEnd/dist`.

The calculator supports mouse and keyboard input: digits, `+`, `-`, `*`, `/`, `.`, `%`, Enter, Backspace, and Escape. The API exposes `POST /api/calculate`, `GET /api/history` (up to 20 newest entries), and `DELETE /api/history`.
