# Clinic Queue Manager

Patients waiting at a clinic often don't know when their turn will come. This app lets reception issue tokens and shows a public screen with the current token and estimated waits.

## Features
- Patients can take today's token online (one per phone number)
- Receptionist login, daily token numbers, call next, done, skip and rejoin
- Public screen with no patient names, refreshed every 5 seconds
- Wait estimate: patients ahead × average of the last 10 consultations (10 minutes if none)

## Stack and architecture
MongoDB (Mongoose), Express 5, React 18 (Vite), Node.js. The React client calls the REST API through the Vite proxy.

- `server/src/app.js` routes and error handling
- `server/src/models.js` schemas and indexes
- `server/src/logic.js` dates, estimate and validation
- `client/src` public screen and reception screen

Unique token numbers use an atomic `$inc` counter. A partial unique index allows only one active consultation.

## Run locally
Needs Node 20.6+ and MongoDB.

    cd server && npm install && cp .env.example .env   # set JWT_SECRET
    npm run seed && npm run dev
    # second terminal
    cd client && npm install && npm run dev

Open http://localhost:5173. Demo login: `reception@example.com` / `demo1234` (local demo only). Seeding replaces today's queue.

## Testing
`cd server && npm test` (the first run downloads a MongoDB binary). Covers login protection, concurrent token creation and calls, status rules and public-screen privacy.

Add your results and manual test notes here.

## Screenshots
Add the public screen and reception screen.

## Known limitations
- Online booking has no OTP, CAPTCHA or rate limit, so fake bookings are possible
- One doctor, one clinic, one staff role
- Polling rather than WebSockets
- No login rate limiting, and the token is kept in sessionStorage
- A rejoining patient goes to the back of the queue
- No history or reports screen

## Code0 usage
For each of 3–5 activities, record what you actually did:

| Activity | What Code0 did | What I verified | Outcome |
|---|---|---|---|

## AI assistance
The starter code was drafted with Claude, then reviewed with Code0. Update this to match what you did.
