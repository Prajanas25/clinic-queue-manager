# Clinic Queue Manager

Patients waiting at a clinic often don't know when their turn will come. This app lets patients take a token online, lets reception manage the queue, and shows a public screen with the current token and estimated waits.

## Features
- Patients can take today's token online (one per phone number)
- Receptionist login, daily token numbers, call next, mark done, skip and rejoin
- Public screen with no patient names, refreshed every 5 seconds
- Wait estimate: patients ahead × average of the last 10 consultations (10 minutes if none; consultations under 1 minute are ignored)
- Rate limit on online booking (5 requests per 15 minutes per IP)

## Technologies and architecture
MongoDB (Mongoose), Express 5, React 18 (Vite) and Node.js. The React client calls the REST API through the Vite proxy.

- `server/src/app.js`: routes, rate limit and error handling
- `server/src/models.js`: schemas and indexes
- `server/src/logic.js`: clinic date, wait estimate and validation
- `client/src`: public screen, booking form and reception screen

Token numbers come from an atomic `$inc` counter. A partial unique index allows only one active consultation.

## Installation and execution
Needs Node 20.6 or later (tested on Node 22) and a running MongoDB.

    cd server
    npm install
    cp .env.example .env    # set JWT_SECRET
    npm run seed
    npm run dev

In a second terminal:

    cd client
    npm install
    npm run dev

Open http://localhost:5173 (reception: http://localhost:5173/#staff). The API runs on port 5001.

Demo login, for local use only: `reception@example.com` / `demo1234`. Seeding replaces today's queue.

## Screenshots
![Public screen](screenshots/public.png)
![Reception](screenshots/reception.png)

## Testing
Run `npm test` in `server/`. All 4 tests pass on Node 22. The first run downloads a MongoDB binary.

They cover the helper functions, login protection, concurrent token creation and calls, status rules, public-screen privacy and one online booking per phone number. The rate limit has no automated test.

Manual testing found 0-minute estimates after very short consultations. Consultations under 1 minute are now ignored.

## Known limitations
- One doctor, one clinic, one staff role
- Polling rather than WebSockets
- Online booking has no OTP or CAPTCHA
- The rate limit is per IP, so users behind a proxy may share it
- No login rate limiting, and the login token is kept in sessionStorage
- A rejoining patient goes to the back of the queue
- No history or reports screen
- `npm audit` reports vulnerabilities that still need review

## Code0 usage

| Activity | What Code0 did | What I verified | Outcome |
|---|---|---|---|
| Traced online booking | Followed the flow from `Book.jsx` to the server | It wrongly placed `issueToken` in `logic.js` (it is in `app.js`) and missed the Vite proxy | Understood the flow, including both database writes |
| Reviewed public routes | Flagged unlimited booking, unverified phone numbers and visible queue data | A test confirms the public response has no patient name | Chose to add rate limiting |
| Planned rate limiting | Planned a limiter for the booking route and proposed edits | Rejected a duplicate `dependencies` key and an oversized `app.js` edit | Applied the change myself; existing tests pass |

## AI assistance
Claude drafted the starter code, features and README, and suggested the rate limiter code and wait-estimate fix, which I applied. I used Code0 to trace, review and plan changes.
