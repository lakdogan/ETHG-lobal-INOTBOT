const cors = require("cors");
const Database = require("better-sqlite3");
const dotenv = require("dotenv");
const express = require("express");
const fs = require("fs");
const { ethers } = require("ethers");
const http = require("http");
const path = require("path");
const { createDashboardService } = require("./dashboard-service");

function resolveEnvFile() {
  const candidates = [
    process.env.TSPAPI_ENV_FILE,
    path.resolve(process.cwd(), ".env.local"),
    path.resolve(__dirname, "../../.env.local"),
    path.resolve(process.cwd(), "../.env.local"),
    path.resolve(__dirname, "../.env.local"),
    path.resolve(process.cwd(), ".env"),
    path.resolve(__dirname, "../../.env"),
    path.resolve(__dirname, "../.env"),
  ].filter(Boolean);

  return candidates.find((candidate) => fs.existsSync(candidate)) ?? null;
}

const envFile = resolveEnvFile();
dotenv.config(envFile ? { path: envFile } : undefined);

const app = express();
const preferredPort = Number(process.env.PORT || 3001);
const maxPortRetries = 10;
const dbFile = process.env.SQLITE_FILE || path.join(__dirname, "database.sqlite");
const db = new Database(dbFile);

const WORLD_ID_ACTION =
  process.env.WORLD_ID_ACTION ||
  process.env.WORLD_ACTION ||
  process.env.NEXT_PUBLIC_WORLD_ACTION ||
  "connect";
const WORLD_ID_APP_ID =
  process.env.WORLD_ID_APP_ID ||
  process.env.WORLD_APP_ID ||
  process.env.NEXT_PUBLIC_WORLD_APP_ID ||
  process.env.NEXT_PUBLIC_APP_ID ||
  "app_staging_123";
const WORLD_ID_ENVIRONMENT =
  (
    process.env.WORLD_ID_ENVIRONMENT ||
    process.env.WORLD_ENVIRONMENT ||
    process.env.NEXT_PUBLIC_WORLD_ENVIRONMENT
  ) === "production"
    ? "production"
    : "staging";
const WORLD_ID_RP_ID =
  process.env.WORLD_ID_RP_ID ||
  process.env.WORLD_RP_ID ||
  process.env.NEXT_PUBLIC_RP_ID ||
  "rp_staging_123";
const WORLD_ID_RP_SIGNING_KEY =
  process.env.WORLD_ID_RP_SIGNING_KEY ||
  process.env.WORLD_RP_SIGNING_KEY ||
  process.env.RP_SIGNING_KEY ||
  "";
const WORLD_ID_VERIFY_BASE_URL =
  process.env.WORLD_ID_VERIFY_BASE_URL || "https://developer.world.org/api/v4";

const dashboardService = createDashboardService(db, { normalizeWalletAddress });

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "../../public")));
app.use(express.static(path.join(__dirname, "../frontend")));
app.get("/", (_req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/test.html"));
});
app.get("/bestgrandma", (_req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/bestgrandma.html"));
});
app.get("/demo", (_req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/demo.html"));
});
app.get("/embed-example", (_req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/embed-example.html"));
});
app.get("/embeded-example", (_req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/embed-example.html"));
});
app.get("/embedded-example", (_req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/embed-example.html"));
});

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    address TEXT PRIMARY KEY,
    world_id_nullifier_hash TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    from_address TEXT NOT NULL,
    to_address TEXT NOT NULL,
    amount REAL NOT NULL,
    tx_hash TEXT UNIQUE NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE INDEX IF NOT EXISTS idx_users_address ON users(address);
  CREATE INDEX IF NOT EXISTS idx_transactions_hash ON transactions(tx_hash);
  CREATE INDEX IF NOT EXISTS idx_transactions_to_address ON transactions(to_address);
  CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON transactions(created_at DESC);
`);

dashboardService.initialize();

function sendSuccess(res, data, status = 200) {
  return res.status(status).json({
    success: true,
    data,
    error: null,
  });
}

function sendError(res, code, message, status = 400, details) {
  return res.status(status).json({
    success: false,
    data: null,
    error: details === undefined ? { code, message } : { code, message, details },
  });
}

function normalizeWalletAddress(value) {
  if (typeof value !== "string") {
    return "";
  }

  const match = value.match(/0x[a-fA-F0-9]{40}$/);
  return match ? match[0].toLowerCase() : value.toLowerCase();
}

function normalizeAmountValue(value) {
  const parsed = Number.parseFloat(String(value ?? "").replace(",", "."));
  return Number.isFinite(parsed) && parsed > 0 ? parsed.toFixed(2) : null;
}

function getWorldIdNullifier(result) {
  if (!result || typeof result !== "object" || !Array.isArray(result.responses)) {
    throw new Error("World ID result is malformed.");
  }

  const firstResponse = result.responses[0];

  if (!firstResponse || typeof firstResponse !== "object") {
    throw new Error("World ID result did not include any responses.");
  }

  if (typeof firstResponse.nullifier === "string" && firstResponse.nullifier.length > 0) {
    return firstResponse.nullifier;
  }

  if (
    Array.isArray(firstResponse.session_nullifier) &&
    typeof firstResponse.session_nullifier[0] === "string"
  ) {
    return firstResponse.session_nullifier[0];
  }

  if (typeof result.nullifier_hash === "string" && result.nullifier_hash.length > 0) {
    return result.nullifier_hash;
  }

  throw new Error("World ID verification did not include a nullifier.");
}

function getWorldIdVerificationLevel(result) {
  if (!result || typeof result !== "object" || !Array.isArray(result.responses)) {
    return undefined;
  }

  const firstResponse = result.responses[0];

  if (!firstResponse || typeof firstResponse !== "object") {
    return undefined;
  }

  return typeof firstResponse.identifier === "string"
    ? firstResponse.identifier
    : undefined;
}

async function createRpContext(action) {
  if (!WORLD_ID_RP_SIGNING_KEY) {
    throw new Error("WORLD_ID_RP_SIGNING_KEY (or RP_SIGNING_KEY) is missing.");
  }

  const { signRequest } = await import("@worldcoin/idkit-core/signing");
  const signature = signRequest({
    action,
    signingKeyHex: WORLD_ID_RP_SIGNING_KEY,
  });

  return {
    created_at: signature.createdAt,
    expires_at: signature.expiresAt,
    nonce: signature.nonce,
    rp_id: WORLD_ID_RP_ID,
    signature: signature.sig,
  };
}

function getRequestOrigin(req) {
  if (typeof req.headers.origin === "string" && req.headers.origin.length > 0) {
    return req.headers.origin;
  }

  if (typeof req.headers.referer === "string" && req.headers.referer.length > 0) {
    try {
      return new URL(req.headers.referer).origin;
    } catch {
      return null;
    }
  }

  return null;
}

function getSecureStoreRequestMeta(req) {
  const storeId =
    typeof req.headers["x-tspapi-store-id"] === "string"
      ? req.headers["x-tspapi-store-id"]
      : typeof req.query.storeId === "string"
        ? req.query.storeId
        : typeof req.body?.storeId === "string"
          ? req.body.storeId
          : "";
  const apiKey =
    typeof req.headers["x-tspapi-api-key"] === "string"
      ? req.headers["x-tspapi-api-key"]
      : typeof req.headers["x-tspapi-key"] === "string"
        ? req.headers["x-tspapi-key"]
        : typeof req.query.apiKey === "string"
          ? req.query.apiKey
          : typeof req.body?.apiKey === "string"
            ? req.body.apiKey
            : "";
  const callerUrl =
    typeof req.headers["x-tspapi-caller-url"] === "string"
      ? req.headers["x-tspapi-caller-url"]
      : typeof req.query.callerUrl === "string"
        ? req.query.callerUrl
        : typeof req.body?.callerUrl === "string"
          ? req.body.callerUrl
          : "";

  return {
    apiKey: apiKey.trim(),
    callerUrl: callerUrl.trim(),
    storeId: storeId.trim(),
  };
}

function validatePublicStoreAccess(req) {
  const meta = getSecureStoreRequestMeta(req);

  if (!meta.storeId) {
    throw new Error("A storeId is required for secure merchant requests.");
  }

  if (!meta.apiKey) {
    throw new Error("An API key is required for secure merchant requests.");
  }

  if (!meta.callerUrl) {
    throw new Error("A caller URL is required for secure merchant requests.");
  }

  const storeAccess = dashboardService.getPublicStoreAccess(meta.storeId);

  if (!storeAccess) {
    throw new Error("Store access configuration was not found.");
  }

  if (storeAccess.apiKey !== meta.apiKey) {
    throw new Error("API key validation failed for this store.");
  }

  const callerValidation = dashboardService.validateCallerUrl(
    storeAccess,
    meta.callerUrl,
    getRequestOrigin(req),
  );

  return {
    callerValidation,
    storeAccess,
  };
}

app.get("/api/health", (_req, res) =>
  sendSuccess(res, {
    ok: true,
    worldIdAppIdConfigured: Boolean(WORLD_ID_APP_ID),
    worldIdRpIdConfigured: Boolean(WORLD_ID_RP_ID),
    worldIdSigningKeyConfigured: Boolean(WORLD_ID_RP_SIGNING_KEY),
  }),
);

app.get("/api/public/demo-config", (req, res) => {
  try {
    const config = dashboardService.getDemoStoreConfig(req.query.page);

    if (!config) {
      return sendError(res, "DEMO_STORE_NOT_FOUND", "Demo store config was not found.", 404);
    }

    return sendSuccess(res, config);
  } catch (error) {
    return sendError(
      res,
      "DEMO_CONFIG_FAILED",
      error instanceof Error ? error.message : "Failed to load the demo store config.",
      500,
    );
  }
});

app.post("/api/public/connect", (req, res) => {
  const address = normalizeWalletAddress(req.body?.address);
  const signature = req.body?.signature;
  const message = req.body?.message;

  if (!address || typeof signature !== "string" || typeof message !== "string") {
    return sendError(
      res,
      "INVALID_CONNECT_PAYLOAD",
      "Address, signature, and message are required.",
    );
  }

  try {
    validatePublicStoreAccess(req);

    const recoveredAddress = normalizeWalletAddress(ethers.verifyMessage(message, signature));

    if (recoveredAddress !== address) {
      return sendError(res, "INVALID_SIGNATURE", "Signature verification failed.");
    }

    db.prepare(
      `
        INSERT INTO users (address, updated_at)
        VALUES (?, CURRENT_TIMESTAMP)
        ON CONFLICT(address) DO UPDATE SET
          updated_at = CURRENT_TIMESTAMP
      `,
    ).run(address);

    return sendSuccess(res, { address });
  } catch (error) {
    return sendError(
      res,
      "SECURE_CONNECT_FAILED",
      error instanceof Error ? error.message : "Secure wallet verification failed.",
      400,
    );
  }
});

app.get("/api/worldid/prepare", async (req, res) => {
  try {
    const action =
      typeof req.query.action === "string" && req.query.action.length > 0
        ? req.query.action
        : WORLD_ID_ACTION;

    const rpContext = await createRpContext(action);

    return sendSuccess(res, {
      action,
      appId: WORLD_ID_APP_ID,
      environment: WORLD_ID_ENVIRONMENT,
      rpContext,
    });
  } catch (error) {
    console.error("World ID prepare error:", error);
    return sendError(
      res,
      "WORLD_ID_PREPARE_FAILED",
      error instanceof Error ? error.message : "Failed to prepare World ID.",
      500,
    );
  }
});

app.get("/api/public/worldid/prepare", async (req, res) => {
  try {
    validatePublicStoreAccess(req);

    const action =
      typeof req.query.action === "string" && req.query.action.length > 0
        ? req.query.action
        : WORLD_ID_ACTION;

    const rpContext = await createRpContext(action);

    return sendSuccess(res, {
      action,
      appId: WORLD_ID_APP_ID,
      environment: WORLD_ID_ENVIRONMENT,
      rpContext,
    });
  } catch (error) {
    return sendError(
      res,
      "SECURE_WORLD_ID_PREPARE_FAILED",
      error instanceof Error ? error.message : "Failed to prepare secure World ID.",
      400,
    );
  }
});

app.get("/api/public/checkout/session", (req, res) => {
  const walletAddress =
    typeof req.query.walletAddress === "string" && req.query.walletAddress.length > 0
      ? req.query.walletAddress
      : null;

  try {
    const { storeAccess } = validatePublicStoreAccess(req);
    return sendSuccess(
      res,
      dashboardService.getCheckoutSession(storeAccess.storeId, walletAddress),
    );
  } catch (error) {
    return sendError(
      res,
      "SECURE_CHECKOUT_SESSION_FAILED",
      error instanceof Error ? error.message : "Failed to load the secure checkout session.",
      400,
    );
  }
});

app.get("/api/dashboard/bootstrap", (_req, res) => {
  try {
    return sendSuccess(res, dashboardService.getBootstrapData());
  } catch (error) {
    console.error("Dashboard bootstrap error:", error);
    return sendError(
      res,
      "DASHBOARD_BOOTSTRAP_FAILED",
      error instanceof Error ? error.message : "Failed to build dashboard bootstrap data.",
      500,
    );
  }
});

app.post("/api/dashboard/stores", (req, res) => {
  try {
    const store = dashboardService.createStore(req.body);
    return sendSuccess(res, store, 201);
  } catch (error) {
    return sendError(
      res,
      "CREATE_STORE_FAILED",
      error instanceof Error ? error.message : "Failed to create the store.",
      400,
    );
  }
});

app.put("/api/dashboard/stores/:storeId", (req, res) => {
  try {
    const store = dashboardService.updateStore(req.params.storeId, req.body);
    return sendSuccess(res, store);
  } catch (error) {
    return sendError(
      res,
      "UPDATE_STORE_FAILED",
      error instanceof Error ? error.message : "Failed to update the store.",
      error instanceof Error && error.message === "Store not found." ? 404 : 400,
    );
  }
});

app.delete("/api/dashboard/stores/:storeId", (req, res) => {
  try {
    return sendSuccess(res, dashboardService.removeStore(req.params.storeId));
  } catch (error) {
    return sendError(
      res,
      "REMOVE_STORE_FAILED",
      error instanceof Error ? error.message : "Failed to remove the store.",
      400,
    );
  }
});

app.get("/api/dashboard/checkout/session", (req, res) => {
  const storeId = typeof req.query.storeId === "string" ? req.query.storeId : "";
  const walletAddress =
    typeof req.query.walletAddress === "string" && req.query.walletAddress.length > 0
      ? req.query.walletAddress
      : null;

  if (!storeId) {
    return sendError(res, "STORE_ID_REQUIRED", "A storeId query parameter is required.");
  }

  try {
    return sendSuccess(
      res,
      dashboardService.getCheckoutSession(storeId, walletAddress),
    );
  } catch (error) {
    return sendError(
      res,
      "CHECKOUT_SESSION_FAILED",
      error instanceof Error ? error.message : "Failed to load the checkout session.",
      error instanceof Error && error.message === "Store not found." ? 404 : 400,
    );
  }
});

app.post("/api/dashboard/checkout/verify", (req, res) => {
  try {
    const payload = dashboardService.verifyCheckout(
      String(req.body?.storeId ?? ""),
      req.body?.walletAddress,
    );
    return sendSuccess(res, payload);
  } catch (error) {
    return sendError(
      res,
      "CHECKOUT_VERIFY_FAILED",
      error instanceof Error ? error.message : "Failed to verify the dashboard checkout.",
      400,
    );
  }
});

app.post("/api/dashboard/checkout/pay", (req, res) => {
  try {
    const payload = dashboardService.payCheckout({
      amount: String(req.body?.amount ?? ""),
      storeId: String(req.body?.storeId ?? ""),
      txHash: String(req.body?.txHash ?? ""),
      walletAddress: req.body?.walletAddress,
    });
    return sendSuccess(res, payload);
  } catch (error) {
    return sendError(
      res,
      "CHECKOUT_PAY_FAILED",
      error instanceof Error ? error.message : "Failed to record the dashboard payment.",
      400,
    );
  }
});

app.post("/api/dashboard/checkout/claim", (req, res) => {
  try {
    const payload = dashboardService.claimCheckout({
      storeId: String(req.body?.storeId ?? ""),
      walletAddress: req.body?.walletAddress,
    });
    return sendSuccess(res, payload);
  } catch (error) {
    return sendError(
      res,
      "CHECKOUT_CLAIM_FAILED",
      error instanceof Error ? error.message : "Failed to record the dashboard claim.",
      400,
    );
  }
});

app.get("/api/worldid/status", (req, res) => {
  const address = normalizeWalletAddress(String(req.query.address || ""));

  if (!address) {
    return sendError(res, "INVALID_ADDRESS", "An address query parameter is required.");
  }

  const row = db
    .prepare("SELECT world_id_nullifier_hash FROM users WHERE address = ?")
    .get(address);

  return sendSuccess(res, {
    connected: Boolean(row?.world_id_nullifier_hash),
    nullifierHash: row?.world_id_nullifier_hash ?? null,
  });
});

app.get("/api/public/worldid/status", (req, res) => {
  const address = normalizeWalletAddress(String(req.query.address || ""));

  if (!address) {
    return sendError(res, "INVALID_ADDRESS", "An address query parameter is required.");
  }

  try {
    validatePublicStoreAccess(req);
  } catch (error) {
    return sendError(
      res,
      "SECURE_WORLD_ID_STATUS_FAILED",
      error instanceof Error ? error.message : "Failed secure store validation.",
      400,
    );
  }

  const row = db
    .prepare("SELECT world_id_nullifier_hash FROM users WHERE address = ?")
    .get(address);

  return sendSuccess(res, {
    connected: Boolean(row?.world_id_nullifier_hash),
    nullifierHash: row?.world_id_nullifier_hash ?? null,
  });
});

app.post("/api/worldid/connect", async (req, res) => {
  const address = normalizeWalletAddress(req.body?.address);
  const idkitResult = req.body?.idkitResult;

  if (!address) {
    return sendError(res, "INVALID_ADDRESS", "A wallet address is required.");
  }

  if (!idkitResult) {
    return sendError(res, "INVALID_PROOF", "A World ID result payload is required.");
  }

  try {
    const response = await fetch(`${WORLD_ID_VERIFY_BASE_URL.replace(/\/$/, "")}/verify/${WORLD_ID_RP_ID}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(idkitResult),
    });

    const verificationPayload = await response.json().catch(() => null);

    if (!response.ok || !verificationPayload?.success) {
      return sendError(
        res,
        "WORLD_ID_VERIFY_FAILED",
        verificationPayload?.detail ||
          verificationPayload?.message ||
          "World ID verification failed.",
        400,
        verificationPayload,
      );
    }

    const nullifierHash = getWorldIdNullifier(idkitResult);
    const verificationLevel = getWorldIdVerificationLevel(idkitResult);

    db.prepare(
      `
        INSERT INTO users (address, world_id_nullifier_hash, updated_at)
        VALUES (?, ?, CURRENT_TIMESTAMP)
        ON CONFLICT(address) DO UPDATE SET
          world_id_nullifier_hash = excluded.world_id_nullifier_hash,
          updated_at = CURRENT_TIMESTAMP
      `,
    ).run(address, nullifierHash);

    console.log(`World ID connected for ${address}`);

    return sendSuccess(res, {
      nullifierHash,
      verificationLevel: verificationLevel ?? null,
      verifiedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("World ID verification error:", error);
    return sendError(
      res,
      "WORLD_ID_VERIFY_FAILED",
      error instanceof Error ? error.message : "World ID verification failed.",
      500,
    );
  }
});

app.post("/api/public/worldid/connect", async (req, res) => {
  const address = normalizeWalletAddress(req.body?.address);
  const idkitResult = req.body?.idkitResult;

  if (!address) {
    return sendError(res, "INVALID_ADDRESS", "A wallet address is required.");
  }

  if (!idkitResult) {
    return sendError(res, "INVALID_PROOF", "A World ID result payload is required.");
  }

  try {
    validatePublicStoreAccess(req);

    const response = await fetch(`${WORLD_ID_VERIFY_BASE_URL.replace(/\/$/, "")}/verify/${WORLD_ID_RP_ID}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(idkitResult),
    });

    const verificationPayload = await response.json().catch(() => null);

    if (!response.ok || !verificationPayload?.success) {
      return sendError(
        res,
        "WORLD_ID_VERIFY_FAILED",
        verificationPayload?.detail ||
          verificationPayload?.message ||
          "World ID verification failed.",
        400,
        verificationPayload,
      );
    }

    const nullifierHash = getWorldIdNullifier(idkitResult);
    const verificationLevel = getWorldIdVerificationLevel(idkitResult);

    db.prepare(
      `
        INSERT INTO users (address, world_id_nullifier_hash, updated_at)
        VALUES (?, ?, CURRENT_TIMESTAMP)
        ON CONFLICT(address) DO UPDATE SET
          world_id_nullifier_hash = excluded.world_id_nullifier_hash,
          updated_at = CURRENT_TIMESTAMP
      `,
    ).run(address, nullifierHash);

    return sendSuccess(res, {
      nullifierHash,
      verificationLevel: verificationLevel ?? null,
      verifiedAt: new Date().toISOString(),
    });
  } catch (error) {
    return sendError(
      res,
      "SECURE_WORLD_ID_VERIFY_FAILED",
      error instanceof Error ? error.message : "Secure World ID verification failed.",
      400,
    );
  }
});

app.post("/api/connect", (req, res) => {
  const address = normalizeWalletAddress(req.body?.address);
  const signature = req.body?.signature;
  const message = req.body?.message;

  if (!address || typeof signature !== "string" || typeof message !== "string") {
    return sendError(
      res,
      "INVALID_CONNECT_PAYLOAD",
      "Address, signature, and message are required.",
    );
  }

  try {
    const recoveredAddress = normalizeWalletAddress(ethers.verifyMessage(message, signature));

    if (recoveredAddress !== address) {
      return sendError(res, "INVALID_SIGNATURE", "Signature verification failed.");
    }

    db.prepare(
      `
        INSERT INTO users (address, updated_at)
        VALUES (?, CURRENT_TIMESTAMP)
        ON CONFLICT(address) DO UPDATE SET
          updated_at = CURRENT_TIMESTAMP
      `,
    ).run(address);

    console.log(`Wallet connected: ${address}`);
    return sendSuccess(res, { address });
  } catch (error) {
    return sendError(
      res,
      "CONNECT_FAILED",
      error instanceof Error ? error.message : "Wallet verification failed.",
      400,
    );
  }
});

app.post("/api/pay", (req, res) => {
  const address = normalizeWalletAddress(req.body?.address);
  const txHash = req.body?.txHash;
  const amount = String(req.body?.amount || "0.01");

  if (!address || typeof txHash !== "string") {
    return sendError(
      res,
      "INVALID_PAYMENT_PAYLOAD",
      "Address and transaction hash are required.",
    );
  }

  const row = db.prepare("SELECT * FROM users WHERE address = ?").get(address);

  if (!row) {
    return sendError(
      res,
      "USER_NOT_FOUND",
      "User not found. Connect the wallet first.",
    );
  }

  db.prepare(
    "INSERT INTO transactions (from_address, to_address, amount, tx_hash) VALUES (?, ?, ?, ?)",
  ).run(address, address, amount, txHash);

  console.log(`Payment recorded: ${amount} ETH from ${address} (${txHash})`);
  return sendSuccess(res, { amount, txHash });
});

app.post("/api/public/pay", (req, res) => {
  const address = normalizeWalletAddress(req.body?.address);
  const txHash = req.body?.txHash;
  const amount = String(req.body?.amount || "0.01");

  if (!address || typeof txHash !== "string") {
    return sendError(
      res,
      "INVALID_PAYMENT_PAYLOAD",
      "Address and transaction hash are required.",
    );
  }

  let storeAccess;

  try {
    ({ storeAccess } = validatePublicStoreAccess(req));
  } catch (error) {
    return sendError(
      res,
      "SECURE_PAYMENT_FAILED",
      error instanceof Error ? error.message : "Secure store validation failed.",
      400,
    );
  }

  try {
    const checkout = dashboardService.getCheckoutSession(storeAccess.storeId, address);

    if (checkout.optionType !== "sale") {
      return sendError(
        res,
        "INVALID_PAYMENT_MODE",
        "Payments are only allowed for sale products.",
        400,
      );
    }

    const expectedAmount = normalizeAmountValue(checkout.tokenPrice);
    const requestedAmount = normalizeAmountValue(amount);

    if (!expectedAmount || !requestedAmount || expectedAmount !== requestedAmount) {
      return sendError(
        res,
        "INVALID_PAYMENT_AMOUNT",
        `The payment amount must match the configured token price (${checkout.tokenPrice} ${checkout.tokenSymbol ?? ""}).`.trim(),
        400,
      );
    }

    const payload = db.transaction(() => {
      db.prepare(
        "INSERT INTO transactions (from_address, to_address, amount, tx_hash) VALUES (?, ?, ?, ?)",
      ).run(address, storeAccess.walletAddress, requestedAmount, txHash);

      return dashboardService.payCheckout({
        amount: requestedAmount,
        storeId: storeAccess.storeId,
        txHash,
        walletAddress: address,
      });
    })();

    return sendSuccess(res, {
      amount: requestedAmount,
      checkout: payload.checkout,
      store: payload.store,
      storeId: storeAccess.storeId,
      txHash,
    });
  } catch (error) {
    return sendError(
      res,
      "SECURE_PAYMENT_FAILED",
      error instanceof Error ? error.message : "Failed to record the secure payment.",
      400,
    );
  }
});

app.post("/api/public/claim", (req, res) => {
  const address = normalizeWalletAddress(req.body?.address);

  if (!address) {
    return sendError(res, "INVALID_ADDRESS", "A wallet address is required.");
  }

  try {
    const { storeAccess } = validatePublicStoreAccess(req);
    const payload = dashboardService.claimCheckout({
      storeId: storeAccess.storeId,
      walletAddress: address,
    });

    return sendSuccess(res, {
      checkout: payload.checkout,
      store: payload.store,
      storeId: storeAccess.storeId,
    });
  } catch (error) {
    return sendError(
      res,
      "SECURE_CLAIM_FAILED",
      error instanceof Error ? error.message : "Failed to record the secure claim.",
      400,
    );
  }
});

function startServer(port, attempt = 0) {
  const server = http.createServer(app);

  server.once("error", (error) => {
    if (error && error.code === "EADDRINUSE" && attempt < maxPortRetries) {
      const fallbackPort = port + 1;
      console.warn(
        `Port ${port} is already in use. Retrying on http://localhost:${fallbackPort}...`,
      );
      startServer(fallbackPort, attempt + 1);
      return;
    }

    console.error("Failed to start backend server:", error);
    process.exit(1);
  });

  server.once("listening", () => {
    const address = server.address();
    const activePort =
      address && typeof address === "object" ? address.port : port;

    console.log(`Backend server running at http://localhost:${activePort}`);
    console.log(`Test page available at http://localhost:${activePort}/`);
    console.log(`BestGrandma page available at http://localhost:${activePort}/bestgrandma`);
    console.log(`Demo page available at http://localhost:${activePort}/demo`);
    console.log(`Embed example available at http://localhost:${activePort}/embed-example`);
    if (envFile) {
      console.log(`Environment loaded from ${envFile}`);
    }
  });

  server.listen(port);
}

startServer(preferredPort);
