# TSPAPI

`tspapi` is the embeddable part of the project.

It gives you:

- wallet connection
- World ID verification
- a simple payment or claim step
- an Express backend that stores demo data locally

The idea is to keep merchant integration simple. A shop can call the API with its own `storeId`, `apiKey`, and `callerUrl`, and the backend will check that the request really comes from the registered shop URL.

## Run it locally

```bash
npm install
npm run build
npm run start:backend
```

The backend will print the active URL. If `3001` is taken, it will use the next free port.

## Demo pages

- `/` basic test page
- `/demo` cleaner demo page
- `/embed-example` very small integration example
- `/bestgrandma` intentionally simple merchant example

## How the secure merchant flow works

Each store has:

- a `storeId`
- an `apiKey`
- a registered `shop_url`
- a product mode (`sale` or `giveaway`)

The browser client sends:

- `storeId`
- `apiKey`
- `callerUrl`

The backend checks:

- the API key belongs to the store
- the host matches the registered shop URL
- the request origin matches
- the page path matches the configured product path

After that, the backend applies the actual product rules from the dashboard data:

- `sale` allows payment
- `giveaway` allows claim
- limited products enforce stock and per-wallet limits

## Main files

- [backend/server.js](/c:/Users/Student/Documents/humanvote/tspapi/backend/server.js)
- [backend/dashboard-service.js](/c:/Users/Student/Documents/humanvote/tspapi/backend/dashboard-service.js)
- [services/client.ts](/c:/Users/Student/Documents/humanvote/tspapi/services/client.ts)
- [services/api-client.ts](/c:/Users/Student/Documents/humanvote/tspapi/services/api-client.ts)
- [frontend/demo.html](/c:/Users/Student/Documents/humanvote/tspapi/frontend/demo.html)
- [frontend/bestgrandma.html](/c:/Users/Student/Documents/humanvote/tspapi/frontend/bestgrandma.html)

## SDK usage

```js
import { createClient } from "./dist/index.js";

const client = createClient({
  apiBaseUrl: "http://localhost:3001/api",
  storeId: "store_xxx",
  apiKey: "tsp_live_xxx",
  callerUrl: window.location.href,
});
```

From there you can call:

- `connectWallet()`
- `verifyHuman()`
- `connectAndVerify()`
- `getCheckoutSession()`
- `pay()`
- `claim()`

## Environment

`tspapi` reads the main repo `.env.local`.

Important values:

- `WORLD_APP_ID`
- `WORLD_RP_ID`
- `RP_SIGNING_KEY`
- `WORLD_ENVIRONMENT`
- `NEXT_PUBLIC_WORLD_ACTION`
- `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID`
