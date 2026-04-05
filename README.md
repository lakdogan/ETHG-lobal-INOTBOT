# HumanGate

HumanGate is a small demo project built around three ideas:

- connect a wallet
- verify that the user is a real human with World ID
- unlock a claim or purchase flow after verification

The repo also includes a second surface called `tspapi`. That part is a lightweight SDK + Express backend so the same flow can be embedded into very simple merchant pages without forcing people to rebuild their site in React.

## What is in this repo

- `/` is the main HumanGate demo
- `/tradingcards` is the trading card shop demo
- `/inotrobot` is the INOTBOT dashboard / admin prototype
- `/tspapi` in the root is the separate SDK + backend package

## Running the app

For the main Next.js app:

```bash
npm install
npm run dev
```

Then open:

- `http://localhost:3000/`
- `http://localhost:3000/tradingcards`
- `http://localhost:3000/inotrobot` for the INOTBOT dashboard

## Running the merchant API demo

The merchant API lives in `tspapi`.

```bash
cd tspapi
npm install
npm run build
npm run start:backend
```

Then open the URL printed in the terminal. Common pages are:

- `/`
- `/demo`
- `/embed-example`
- `/bestgrandma`

## Environment

The project reads from the root `.env.local`.

The most important values are:

- `WORLD_APP_ID`
- `WORLD_RP_ID`
- `RP_SIGNING_KEY`
- `WORLD_ENVIRONMENT`
- `NEXT_PUBLIC_WORLD_ACTION`
- `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID`

## Notes

- The `tspapi` backend uses local SQLite for demo data.
- If port `3001` is busy, the backend will move to the next free port.
- The dashboard and the merchant demos share the same general World ID / wallet flow, but they are shown through different UIs.

## AI Usage

AI was used in two main ways during this project:

- to help create or refine some visual demo assets such as the logo, product image, and grandma image
- to support research, prototyping, and comparison work while building the SDK and merchant integration flow

The actual project wiring, debugging, and local testing were still done in the codebase itself.

## Docs

Planning notes for the dashboard work live in [docs/README.md](/c:/Users/Student/Documents/humanvote/docs/README.md).
