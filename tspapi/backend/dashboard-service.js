const { randomUUID } = require("crypto");

const NAV_ITEMS = [
  {
    current: true,
    description: "Infrastructure summary and merchant health",
    label: "Control center",
    viewId: "merchant",
  },
  {
    description: "Create merchant stores and cashier profiles",
    label: "Merchant dashboard",
    viewId: "manage-stores",
  },
  {
    description: "World ID gate plus wallet-based checkout",
    label: "Checkout flow",
    viewId: "checkout-flow",
  },
];

const DEFAULT_MERCHANT = {
  email: "ops@bot.cash",
  id: "merch_inotrobot_owner",
  name: "Maya Chen",
  organizationName: "BOT Systems",
  role: "owner",
};

const DEFAULT_STORE_SEED = [
  {
    acceptedAssets: ["USDC", "ETH"],
    apiKey: "tsp_live_enterpri_4f8b9a1ca730",
    cashierLabel: "Enterprise cashier",
    exposeInDashboard: true,
    id: "store_enterprise_console",
    monthlyVolumeUsd: "$184k",
    name: "Enterprise cashier",
    networkLabel: "Base mainnet",
    optionType: "sale",
    productId: "product_enterprise_console",
    productName: "Enterprise annual plan",
    productUrlPath: "/annual-plan",
    saleType: "limited",
    shopUrl: "https://enterprise.bot.cash",
    slug: "enterprise-cashier",
    status: "live",
    stockTotal: 48,
    tokenPrice: "249.00",
    tokenSymbol: "USDC",
    walletAddress: "0x1F066fA0117b3a6D91A0AA72E3cD5Fa9d72A2F7b",
    worldIdProtection: true,
    limitPerWallet: 2,
  },
  {
    acceptedAssets: ["USDC"],
    apiKey: "tsp_live_apimeter_42af51f258d1",
    cashierLabel: "API metering cashier",
    exposeInDashboard: true,
    id: "store_api_metering",
    monthlyVolumeUsd: "$72k",
    name: "API metering",
    networkLabel: "Optimism sandbox",
    optionType: "sale",
    productId: "product_api_metering",
    productName: "Metered API seat",
    productUrlPath: "/metered-api",
    saleType: "permanent",
    shopUrl: "https://api-metering.bot.cash",
    slug: "api-metering",
    status: "review",
    stockTotal: null,
    tokenPrice: "49.00",
    tokenSymbol: "USDC",
    walletAddress: "0x5f4d2B3B7364794e2B2B4CE91eE28EfA7d4b645C",
    worldIdProtection: true,
    limitPerWallet: null,
  },
  {
    acceptedAssets: ["USDC", "DAI"],
    apiKey: "tsp_live_partner_194ed1a0bb52",
    cashierLabel: "Partner credits cashier",
    exposeInDashboard: true,
    id: "store_partner_credits",
    monthlyVolumeUsd: "$39k",
    name: "Partner credits",
    networkLabel: "Polygon pilot",
    optionType: "giveaway",
    productId: "product_partner_credits",
    productName: "Partner credit giveaway",
    productUrlPath: "/partner-credit-drop",
    saleType: null,
    shopUrl: "https://partner-credits.bot.cash",
    slug: "partner-credits",
    status: "draft",
    stockTotal: 150,
    tokenPrice: null,
    tokenSymbol: null,
    walletAddress: "0xB66A59A829f8e6d6E7A032BC4A6d2B1A77CC71F4",
    worldIdProtection: true,
    limitPerWallet: 1,
  },
];

const LOCAL_DEMO_STORE_SEED = [
  {
    acceptedAssets: ["ETH"],
    apiKey: "tsp_demo_test_11c2b2f8f0aa",
    cashierLabel: "Local SDK test",
    exposeInDashboard: false,
    id: "store_sdk_test",
    monthlyVolumeUsd: "$0",
    name: "SDK test page",
    networkLabel: "Localhost demo",
    optionType: "sale",
    productId: "product_sdk_test",
    productName: "Test page checkout",
    productUrlPath: "/",
    saleType: "limited",
    shopUrl: "http://localhost",
    slug: "sdk-test-page",
    status: "live",
    stockTotal: 100,
    tokenPrice: "0.01",
    tokenSymbol: "ETH",
    walletAddress: "0x1111111111111111111111111111111111111111",
    worldIdProtection: true,
    limitPerWallet: 1,
  },
  {
    acceptedAssets: ["ETH"],
    apiKey: "tsp_demo_live_6d5ae511f4ba",
    cashierLabel: "Local demo checkout",
    exposeInDashboard: false,
    id: "store_sdk_demo",
    monthlyVolumeUsd: "$0",
    name: "SDK demo page",
    networkLabel: "Localhost demo",
    optionType: "sale",
    productId: "product_sdk_demo",
    productName: "Demo checkout",
    productUrlPath: "/demo",
    saleType: "limited",
    shopUrl: "http://localhost",
    slug: "sdk-demo-page",
    status: "live",
    stockTotal: 100,
    tokenPrice: "0.01",
    tokenSymbol: "ETH",
    walletAddress: "0x2222222222222222222222222222222222222222",
    worldIdProtection: true,
    limitPerWallet: 1,
  },
  {
    acceptedAssets: ["ETH"],
    apiKey: "tsp_demo_embed_7b913e55ca21",
    cashierLabel: "Local embed checkout",
    exposeInDashboard: false,
    id: "store_sdk_embed",
    monthlyVolumeUsd: "$0",
    name: "SDK embed page",
    networkLabel: "Localhost demo",
    optionType: "sale",
    productId: "product_sdk_embed",
    productName: "Embed checkout",
    productUrlPath: "/embed-example",
    saleType: "limited",
    shopUrl: "http://localhost",
    slug: "sdk-embed-page",
    status: "live",
    stockTotal: 100,
    tokenPrice: "0.01",
    tokenSymbol: "ETH",
    walletAddress: "0x3333333333333333333333333333333333333333",
    worldIdProtection: true,
    limitPerWallet: 1,
  },
];

function createDashboardService(db, options = {}) {
  const normalizeWalletAddress =
    options.normalizeWalletAddress ??
    ((value) => (typeof value === "string" ? value.toLowerCase() : ""));

  function normalizeProductUrlPath(value) {
    const raw = String(value ?? "").trim();

    if (!raw) {
      return "/product";
    }

    let normalizedPath = raw;

    if (/^https?:\/\//i.test(raw)) {
      try {
        normalizedPath = new URL(raw).pathname || "/product";
      } catch {
        normalizedPath = raw;
      }
    }

    const prefixed = normalizedPath.startsWith("/") ? normalizedPath : `/${normalizedPath}`;
    const compacted = prefixed.replace(/\/{2,}/g, "/").replace(/\s+/g, "-");
    return compacted === "/" ? "/" : compacted.replace(/\/+$/, "");
  }

  function buildProductUrl(shopUrl, productUrlPath) {
    return `${String(shopUrl).replace(/\/+$/, "")}${normalizeProductUrlPath(productUrlPath)}`;
  }

  function isLoopbackHost(value) {
    return value === "localhost" || value === "127.0.0.1" || value === "[::1]";
  }

  function createPreviewApiKey(apiKey) {
    return `${apiKey.slice(0, 16)}...${apiKey.slice(-4)}`;
  }

  function createStoreApiKey(slug) {
    return `tsp_live_${slug.replace(/[^a-z0-9]/gi, "").slice(0, 12).padEnd(12, "x")}_${randomUUID().replace(/-/g, "").slice(0, 10)}`;
  }

  function ensureColumn(tableName, columnName, definition) {
    const columns = db.prepare(`PRAGMA table_info(${tableName})`).all();
    const hasColumn = columns.some((column) => column.name === columnName);

    if (!hasColumn) {
      db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${definition}`);
    }
  }

  function initialize() {
    db.exec(`
      CREATE TABLE IF NOT EXISTS dashboard_merchants (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL,
        name TEXT NOT NULL,
        organization_name TEXT NOT NULL,
        role TEXT NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS dashboard_stores (
        id TEXT PRIMARY KEY,
        merchant_id TEXT NOT NULL,
        name TEXT NOT NULL UNIQUE,
        slug TEXT NOT NULL UNIQUE,
        wallet_address TEXT NOT NULL,
        shop_url TEXT NOT NULL UNIQUE,
        status TEXT NOT NULL,
        sale_mode TEXT NOT NULL,
        accepted_assets_json TEXT NOT NULL,
        active_product_id TEXT,
        api_key_preview TEXT NOT NULL,
        cashier_label TEXT NOT NULL,
        monthly_volume_usd TEXT NOT NULL,
        network_label TEXT NOT NULL,
        world_id_protection INTEGER NOT NULL DEFAULT 1,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (merchant_id) REFERENCES dashboard_merchants(id)
      );

      CREATE TABLE IF NOT EXISTS dashboard_products (
        id TEXT PRIMARY KEY,
        store_id TEXT NOT NULL,
        name TEXT NOT NULL,
        product_url_path TEXT NOT NULL,
        option_type TEXT NOT NULL,
        sale_type TEXT,
        limit_per_wallet INTEGER,
        token_price TEXT,
        token_symbol TEXT,
        stock_total INTEGER,
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (store_id) REFERENCES dashboard_stores(id)
      );

      CREATE TABLE IF NOT EXISTS dashboard_checkout_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        store_id TEXT NOT NULL,
        product_id TEXT NOT NULL,
        wallet_address TEXT NOT NULL,
        event_type TEXT NOT NULL,
        tx_hash TEXT UNIQUE,
        amount TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (store_id) REFERENCES dashboard_stores(id),
        FOREIGN KEY (product_id) REFERENCES dashboard_products(id)
      );

      CREATE INDEX IF NOT EXISTS idx_dashboard_stores_merchant_id ON dashboard_stores(merchant_id);
      CREATE INDEX IF NOT EXISTS idx_dashboard_products_store_id ON dashboard_products(store_id);
      CREATE INDEX IF NOT EXISTS idx_dashboard_checkout_events_product_wallet ON dashboard_checkout_events(product_id, wallet_address);
      CREATE INDEX IF NOT EXISTS idx_dashboard_checkout_events_store_wallet ON dashboard_checkout_events(store_id, wallet_address);
    `);

    ensureColumn("dashboard_stores", "api_key", "TEXT");
    ensureColumn("dashboard_stores", "expose_in_dashboard", "INTEGER NOT NULL DEFAULT 1");

    seedDefaults();
    backfillStoreCredentials();
  }

  function insertSeedStore(seed) {
    const insertStore = db.prepare(`
      INSERT OR IGNORE INTO dashboard_stores (
        id, merchant_id, name, slug, wallet_address, shop_url, status, sale_mode,
        accepted_assets_json, active_product_id, api_key, api_key_preview, cashier_label,
        monthly_volume_usd, network_label, world_id_protection, expose_in_dashboard
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertProduct = db.prepare(`
      INSERT OR IGNORE INTO dashboard_products (
        id, store_id, name, product_url_path, option_type, sale_type,
        limit_per_wallet, token_price, token_symbol, stock_total, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertStore.run(
      seed.id,
      getMerchantProfile().id,
      seed.name,
      seed.slug,
      normalizeWalletAddress(seed.walletAddress),
      seed.shopUrl,
      seed.status,
      seed.optionType,
      JSON.stringify(seed.acceptedAssets),
      seed.productId,
      seed.apiKey,
      createPreviewApiKey(seed.apiKey),
      seed.cashierLabel,
      seed.monthlyVolumeUsd,
      seed.networkLabel,
      seed.worldIdProtection ? 1 : 0,
      seed.exposeInDashboard ? 1 : 0,
    );

    const resolvedStore = db
      .prepare(
        `
          SELECT id
          FROM dashboard_stores
          WHERE id = ?
             OR lower(shop_url) = lower(?)
             OR lower(slug) = lower(?)
             OR lower(name) = lower(?)
          ORDER BY CASE WHEN id = ? THEN 0 ELSE 1 END
          LIMIT 1
        `,
      )
      .get(seed.id, seed.shopUrl, seed.slug, seed.name, seed.id);

    if (!resolvedStore) {
      return;
    }

    const hasAnyProduct = db
      .prepare("SELECT id FROM dashboard_products WHERE store_id = ? LIMIT 1")
      .get(resolvedStore.id);

    if (!hasAnyProduct) {
      insertProduct.run(
        seed.productId,
        resolvedStore.id,
        seed.productName,
        normalizeProductUrlPath(seed.productUrlPath),
        seed.optionType,
        seed.saleType,
        seed.limitPerWallet,
        seed.tokenPrice,
        seed.tokenSymbol,
        seed.stockTotal,
        1,
      );
    }
  }

  function seedDefaults() {
    const hasMerchant = db
      .prepare("SELECT COUNT(*) AS count FROM dashboard_merchants")
      .get().count;

    if (hasMerchant === 0) {
      db.prepare(
        `
          INSERT INTO dashboard_merchants (id, email, name, organization_name, role)
          VALUES (?, ?, ?, ?, ?)
        `,
      ).run(
        DEFAULT_MERCHANT.id,
        DEFAULT_MERCHANT.email,
        DEFAULT_MERCHANT.name,
        DEFAULT_MERCHANT.organizationName,
        DEFAULT_MERCHANT.role,
      );
    }

    const transaction = db.transaction(() => {
      for (const seed of DEFAULT_STORE_SEED) {
        insertSeedStore(seed);
      }

      for (const seed of LOCAL_DEMO_STORE_SEED) {
        insertSeedStore(seed);
      }
    });

    transaction();
  }

  function backfillStoreCredentials() {
    const stores = db
      .prepare("SELECT id, slug, api_key FROM dashboard_stores")
      .all();

    const updateStore = db.prepare(
      "UPDATE dashboard_stores SET api_key = ?, api_key_preview = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
    );

    const transaction = db.transaction(() => {
      for (const store of stores) {
        if (typeof store.api_key === "string" && store.api_key.length > 0) {
          updateStore.run(store.api_key, createPreviewApiKey(store.api_key), store.id);
          continue;
        }

        const apiKey = createStoreApiKey(store.slug ?? store.id);
        updateStore.run(apiKey, createPreviewApiKey(apiKey), store.id);
      }
    });

    transaction();
  }

  function parseAcceptedAssets(value) {
    try {
      const parsed = JSON.parse(value);
      if (!Array.isArray(parsed)) {
        return ["USDC"];
      }

      const normalized = [
        ...new Set(parsed.map((entry) => String(entry).trim().toUpperCase()).filter(Boolean)),
      ];
      return normalized.length > 0 ? normalized : ["USDC"];
    } catch {
      return ["USDC"];
    }
  }

  function normalizeAcceptedAssets(value) {
    if (!Array.isArray(value)) {
      return ["USDC"];
    }

    const normalized = [
      ...new Set(value.map((entry) => String(entry).trim().toUpperCase()).filter(Boolean)),
    ];
    return normalized.length > 0 ? normalized : ["USDC"];
  }

  function parseNullablePositiveInteger(value) {
    if (value === null || value === undefined || value === "") {
      return null;
    }

    const parsed = Number.parseInt(String(value), 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }

  function parseRequiredPositiveInteger(value, message) {
    const parsed = parseNullablePositiveInteger(value);

    if (parsed === null) {
      throw new Error(message);
    }

    return parsed;
  }

  function parseNullablePrice(value) {
    if (value === null || value === undefined || value === "") {
      return null;
    }

    const normalized = String(value).trim().replace(",", ".");
    const parsed = Number.parseFloat(normalized);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return null;
    }

    return parsed.toFixed(2);
  }

  function assertUniqueValue(sql, value, fieldLabel, excludedId) {
    const row = db.prepare(sql).get(value);
    if (row && row.id !== excludedId) {
      throw new Error(`${fieldLabel} already taken. Retry input.`);
    }
  }

  function normalizeStoreInput(input, excludedStoreId) {
    const displayName = String(input?.displayName ?? "").trim();
    const username = String(input?.username ?? "").trim().toLowerCase();
    const wallet = normalizeWalletAddress(String(input?.wallet ?? "").trim());
    const shopUrl = String(input?.shopUrl ?? "").trim().replace(/\/+$/, "");
    const productName = String(input?.productName ?? "").trim();
    const productUrlPath = normalizeProductUrlPath(input?.productUrlPath);
    const campaignMode = input?.campaignMode === "giveaway" ? "giveaway" : "sale";
    const saleType = input?.saleType === "permanent" ? "permanent" : "limited";
    const acceptedAssets = normalizeAcceptedAssets(input?.acceptedAssets);

    if (!displayName) {
      throw new Error("Display Name is required.");
    }

    if (!username) {
      throw new Error("Username is required.");
    }

    if (!/^0x[a-f0-9]{40}$/i.test(wallet)) {
      throw new Error("A valid wallet address is required.");
    }

    if (!shopUrl || !/^https?:\/\//i.test(shopUrl)) {
      throw new Error("Shop URL must be a valid absolute URL.");
    }

    if (!productName) {
      throw new Error("Product name is required.");
    }

    const retryValues = [displayName, username, shopUrl];
    if (retryValues.some((value) => value.toLowerCase() === "already taken")) {
      throw new Error("Display Name, Username, or Shopurl already taken. Retry input.");
    }

    assertUniqueValue(
      "SELECT id FROM dashboard_stores WHERE lower(name) = lower(?)",
      displayName,
      "Display Name",
      excludedStoreId,
    );
    assertUniqueValue(
      "SELECT id FROM dashboard_stores WHERE lower(slug) = lower(?)",
      username,
      "Username",
      excludedStoreId,
    );
    assertUniqueValue(
      "SELECT id FROM dashboard_stores WHERE lower(shop_url) = lower(?)",
      shopUrl,
      "Shopurl",
      excludedStoreId,
    );

    const tokenPrice = campaignMode === "sale" ? parseNullablePrice(input?.tokenPrice) : null;

    if (campaignMode === "sale" && tokenPrice === null) {
      throw new Error("Enter Price is required for sale products.");
    }

    const tokenSymbol =
      campaignMode === "sale"
        ? String(input?.tokenSymbol ?? acceptedAssets[0] ?? "USDC").trim().toUpperCase() || "USDC"
        : null;

    const limitPerWallet =
      campaignMode === "giveaway" || saleType === "limited"
        ? parseRequiredPositiveInteger(
            input?.limitPerWallet,
            campaignMode === "giveaway"
              ? "Enter Claim Limit for the giveaway."
              : "Enter Purchase Limit for the limited sale.",
          )
        : null;

    const stockTotal =
      campaignMode === "giveaway" || saleType === "limited"
        ? parseRequiredPositiveInteger(
            input?.stock,
            campaignMode === "giveaway"
              ? "Enter Stock for the giveaway."
              : "Enter Stock for the limited sale.",
          )
        : null;

    return {
      acceptedAssets,
      campaignMode,
      cashierLabel: `${displayName} cashier`,
      displayName,
      limitPerWallet,
      monthlyVolumeUsd: "$0",
      networkLabel: "Base sandbox",
      productName,
      productUrlPath,
      saleType,
      shopUrl,
      status: "live",
      stockTotal,
      tokenPrice,
      tokenSymbol,
      username,
      wallet,
      worldIdProtection: true,
    };
  }

  function getMerchantProfile() {
    const merchant = db
      .prepare(
        `
          SELECT id, email, name, organization_name AS organizationName, role
          FROM dashboard_merchants
          ORDER BY created_at ASC
          LIMIT 1
        `,
      )
      .get();

    return merchant ?? DEFAULT_MERCHANT;
  }

  function getActiveProductRow(storeId) {
    return (
      db
        .prepare(
          `
            SELECT *
            FROM dashboard_products
            WHERE store_id = ?
            ORDER BY is_active DESC, created_at ASC
            LIMIT 1
          `,
        )
        .get(storeId) ?? null
    );
  }

  function getRelevantEventType(optionType) {
    return optionType === "giveaway" ? "claimed" : "paid";
  }

  function getWalletActionCount(productId, walletAddress, optionType) {
    if (!walletAddress) {
      return 0;
    }

    const eventType = getRelevantEventType(optionType);
    const row = db
      .prepare(
        `
          SELECT COUNT(*) AS count
          FROM dashboard_checkout_events
          WHERE product_id = ? AND wallet_address = ? AND event_type = ?
        `,
      )
      .get(productId, walletAddress, eventType);

    return Number(row?.count ?? 0);
  }

  function getTotalActionCount(productId, optionType) {
    const eventType = getRelevantEventType(optionType);
    const row = db
      .prepare(
        `
          SELECT COUNT(*) AS count
          FROM dashboard_checkout_events
          WHERE product_id = ? AND event_type = ?
        `,
      )
      .get(productId, eventType);

    return Number(row?.count ?? 0);
  }

  function isWalletVerified(walletAddress) {
    if (!walletAddress) {
      return false;
    }

    const row = db
      .prepare("SELECT world_id_nullifier_hash FROM users WHERE address = ?")
      .get(walletAddress);

    return Boolean(row?.world_id_nullifier_hash);
  }

  function mapProductRow(productRow, storeRow, walletAddress) {
    const normalizedWallet = walletAddress ? normalizeWalletAddress(walletAddress) : null;
    const consumedByWallet = getWalletActionCount(
      productRow.id,
      normalizedWallet,
      productRow.option_type,
    );
    const totalConsumed = getTotalActionCount(productRow.id, productRow.option_type);
    const limitPerWallet = productRow.limit_per_wallet ?? null;
    const stockTotal = productRow.stock_total ?? null;

    return {
      id: productRow.id,
      isActive: Boolean(productRow.is_active),
      limitPerWallet,
      name: productRow.name,
      optionType: productRow.option_type,
      productUrl: buildProductUrl(storeRow.shop_url, productRow.product_url_path),
      productUrlPath: productRow.product_url_path,
      remainingLimit:
        limitPerWallet === null ? null : Math.max(limitPerWallet - consumedByWallet, 0),
      saleType: productRow.option_type === "sale" ? productRow.sale_type : null,
      stockRemaining:
        stockTotal === null ? null : Math.max(stockTotal - totalConsumed, 0),
      tokenPrice: productRow.option_type === "sale" ? productRow.token_price : null,
      tokenSymbol: productRow.option_type === "sale" ? productRow.token_symbol : null,
    };
  }

  function mapStoreRow(storeRow, walletAddress) {
    const productRows = db
      .prepare("SELECT * FROM dashboard_products WHERE store_id = ? ORDER BY created_at ASC")
      .all(storeRow.id);
    const products = productRows.map((productRow) =>
      mapProductRow(productRow, storeRow, walletAddress),
    );
    const activeProduct =
      products.find((product) => product.id === storeRow.active_product_id) ?? products[0] ?? null;

    return {
      acceptedAssets: parseAcceptedAssets(storeRow.accepted_assets_json),
      activeProductId: activeProduct?.id ?? null,
      apiKey: storeRow.api_key,
      apiKeyPreview: storeRow.api_key_preview,
      cashierLabel: storeRow.cashier_label,
      id: storeRow.id,
      monthlyVolumeUsd: storeRow.monthly_volume_usd,
      name: storeRow.name,
      networkLabel: storeRow.network_label,
      products,
      saleMode: activeProduct?.optionType ?? storeRow.sale_mode,
      shopUrl: storeRow.shop_url,
      slug: storeRow.slug,
      status: storeRow.status,
      walletAddress: storeRow.wallet_address,
      worldIdProtection: Boolean(storeRow.world_id_protection),
    };
  }

  function getStore(storeId, walletAddress) {
    const storeRow = db.prepare("SELECT * FROM dashboard_stores WHERE id = ?").get(storeId);
    return storeRow ? mapStoreRow(storeRow, walletAddress) : null;
  }

  function getStores(walletAddress, onlyDashboardVisible = true) {
    const storeRows = onlyDashboardVisible
      ? db
          .prepare("SELECT * FROM dashboard_stores WHERE expose_in_dashboard = 1 ORDER BY created_at ASC")
          .all()
      : db.prepare("SELECT * FROM dashboard_stores ORDER BY created_at ASC").all();

    return storeRows.map((storeRow) => mapStoreRow(storeRow, walletAddress));
  }

  function buildCheckoutSession(storeId, walletAddress) {
    const normalizedWallet = walletAddress ? normalizeWalletAddress(walletAddress) : null;
    const storeRow = db.prepare("SELECT * FROM dashboard_stores WHERE id = ?").get(storeId);

    if (!storeRow) {
      throw new Error("Store not found.");
    }

    const productRow = getActiveProductRow(storeId);

    if (!productRow) {
      throw new Error("Active product not found for this store.");
    }

    const product = mapProductRow(productRow, storeRow, normalizedWallet);
    const verified = normalizedWallet ? isWalletVerified(normalizedWallet) : false;
    const walletActionCount = normalizedWallet
      ? getWalletActionCount(productRow.id, normalizedWallet, productRow.option_type)
      : 0;
    const isSale = product.optionType === "sale";

    return {
      amountLabel:
        isSale && product.tokenPrice && product.tokenSymbol
          ? `${product.tokenPrice} ${product.tokenSymbol}`
          : "Claim only",
      chainLabel: `${storeRow.network_label} / ${product.productUrlPath}`,
      claimState:
        product.optionType === "giveaway" && walletActionCount > 0 ? "claimed" : "idle",
      customerLabel: product.name,
      id: `chk_${storeId}_${product.id}`,
      limitPerWallet: product.limitPerWallet,
      optionType: product.optionType,
      paymentState:
        product.optionType === "sale" && walletActionCount > 0 ? "paid" : "idle",
      productId: product.id,
      productName: product.name,
      productUrl: product.productUrl,
      productUrlPath: product.productUrlPath,
      remainingLimit: product.remainingLimit,
      saleType: product.saleType,
      status: !normalizedWallet
        ? "awaiting_wallet"
        : !verified
          ? "requires_world_id"
          : "ready",
      stockRemaining: product.stockRemaining,
      storeId,
      tokenPrice: product.tokenPrice,
      tokenSymbol: product.tokenSymbol,
      verificationState: verified ? "verified" : "pending",
      walletAddress: normalizedWallet,
      walletState: normalizedWallet ? "connected" : "idle",
    };
  }

  function buildMetrics() {
    const storeCount = db
      .prepare("SELECT COUNT(*) AS count FROM dashboard_stores WHERE expose_in_dashboard = 1")
      .get().count;
    const verifiedWallets = db
      .prepare(
        "SELECT COUNT(*) AS count FROM users WHERE world_id_nullifier_hash IS NOT NULL AND world_id_nullifier_hash != ''",
      )
      .get().count;
    const merchantCount = db
      .prepare("SELECT COUNT(*) AS count FROM dashboard_merchants")
      .get().count;

    return [
      {
        accent: "sky",
        helper: "Wallet-connected cashier instances",
        label: "Active cashier nodes",
        value: String(storeCount),
      },
      {
        accent: "emerald",
        helper: "Wallets that passed World ID verification",
        label: "Verified checkouts",
        value: String(verifiedWallets),
      },
      {
        accent: "violet",
        helper: "Average World ID decision time",
        label: "Proof latency",
        value: "1.9s",
      },
      {
        accent: "amber",
        helper: "Merchant dashboard workspaces",
        label: "Merchant workspaces",
        value: String(merchantCount),
      },
    ];
  }

  function getBootstrapData() {
    const stores = getStores(null, true);
    const merchant = getMerchantProfile();
    const fallbackStoreId = stores[0]?.id;
    const activeCheckout = fallbackStoreId ? buildCheckoutSession(fallbackStoreId, null) : null;

    return {
      activeCheckout,
      merchant,
      metrics: buildMetrics(),
      navItems: NAV_ITEMS,
      stores,
    };
  }

  function createStore(input) {
    const normalized = normalizeStoreInput(input);
    const storeId = `store_${randomUUID().replace(/-/g, "").slice(0, 12)}`;
    const productId = `product_${randomUUID().replace(/-/g, "").slice(0, 12)}`;
    const apiKey = createStoreApiKey(normalized.username);

    const transaction = db.transaction(() => {
      db.prepare(
        `
          INSERT INTO dashboard_stores (
            id, merchant_id, name, slug, wallet_address, shop_url, status, sale_mode,
            accepted_assets_json, active_product_id, api_key, api_key_preview, cashier_label,
            monthly_volume_usd, network_label, world_id_protection, expose_in_dashboard, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
        `,
      ).run(
        storeId,
        getMerchantProfile().id,
        normalized.displayName,
        normalized.username,
        normalized.wallet,
        normalized.shopUrl,
        normalized.status,
        normalized.campaignMode,
        JSON.stringify(normalized.acceptedAssets),
        productId,
        apiKey,
        createPreviewApiKey(apiKey),
        normalized.cashierLabel,
        normalized.monthlyVolumeUsd,
        normalized.networkLabel,
        normalized.worldIdProtection ? 1 : 0,
        1,
      );

      db.prepare(
        `
          INSERT INTO dashboard_products (
            id, store_id, name, product_url_path, option_type, sale_type,
            limit_per_wallet, token_price, token_symbol, stock_total, is_active, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, CURRENT_TIMESTAMP)
        `,
      ).run(
        productId,
        storeId,
        normalized.productName,
        normalized.productUrlPath,
        normalized.campaignMode,
        normalized.campaignMode === "sale" ? normalized.saleType : null,
        normalized.limitPerWallet,
        normalized.tokenPrice,
        normalized.tokenSymbol,
        normalized.stockTotal,
      );
    });

    transaction();
    return getStore(storeId, null);
  }

  function updateStore(storeId, input) {
    const existingStore = db.prepare("SELECT * FROM dashboard_stores WHERE id = ?").get(storeId);

    if (!existingStore) {
      throw new Error("Store not found.");
    }

    const existingProduct = getActiveProductRow(storeId);

    if (!existingProduct) {
      throw new Error("Active product not found for this store.");
    }

    const normalized = normalizeStoreInput(input, storeId);

    const transaction = db.transaction(() => {
      db.prepare(
        `
          UPDATE dashboard_stores
          SET
            name = ?,
            slug = ?,
            wallet_address = ?,
            shop_url = ?,
            status = ?,
            sale_mode = ?,
            accepted_assets_json = ?,
            cashier_label = ?,
            network_label = ?,
            world_id_protection = ?,
            updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `,
      ).run(
        normalized.displayName,
        normalized.username,
        normalized.wallet,
        normalized.shopUrl,
        normalized.status,
        normalized.campaignMode,
        JSON.stringify(normalized.acceptedAssets),
        normalized.cashierLabel,
        normalized.networkLabel,
        normalized.worldIdProtection ? 1 : 0,
        storeId,
      );

      db.prepare(
        `
          UPDATE dashboard_products
          SET
            name = ?,
            product_url_path = ?,
            option_type = ?,
            sale_type = ?,
            limit_per_wallet = ?,
            token_price = ?,
            token_symbol = ?,
            stock_total = ?,
            updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `,
      ).run(
        normalized.productName,
        normalized.productUrlPath,
        normalized.campaignMode,
        normalized.campaignMode === "sale" ? normalized.saleType : null,
        normalized.limitPerWallet,
        normalized.tokenPrice,
        normalized.tokenSymbol,
        normalized.stockTotal,
        existingProduct.id,
      );
    });

    transaction();
    return getStore(storeId, null);
  }

  function removeStore(storeId) {
    const transaction = db.transaction(() => {
      db.prepare("DELETE FROM dashboard_checkout_events WHERE store_id = ?").run(storeId);
      db.prepare("DELETE FROM dashboard_products WHERE store_id = ?").run(storeId);
      db.prepare("DELETE FROM dashboard_stores WHERE id = ?").run(storeId);
    });

    transaction();
    return { storeId };
  }

  function requireVerifiedWallet(walletAddress) {
    const normalizedWallet = normalizeWalletAddress(walletAddress);

    if (!normalizedWallet) {
      throw new Error("A connected wallet address is required.");
    }

    if (!isWalletVerified(normalizedWallet)) {
      throw new Error("Verify with World ID before proceeding.");
    }

    return normalizedWallet;
  }

  function getCheckoutSession(storeId, walletAddress) {
    return buildCheckoutSession(storeId, walletAddress ?? null);
  }

  function verifyCheckout(storeId, walletAddress) {
    const normalizedWallet = requireVerifiedWallet(walletAddress);
    return {
      checkout: buildCheckoutSession(storeId, normalizedWallet),
      store: getStore(storeId, normalizedWallet),
    };
  }

  function payCheckout({ amount, storeId, txHash, walletAddress }) {
    const normalizedWallet = requireVerifiedWallet(walletAddress);
    const checkout = buildCheckoutSession(storeId, normalizedWallet);

    if (checkout.optionType !== "sale") {
      throw new Error("This checkout is not configured as a sale.");
    }

    if (checkout.remainingLimit !== null && checkout.remainingLimit <= 0) {
      throw new Error("The purchase limit for this wallet has been reached.");
    }

    if (checkout.stockRemaining !== null && checkout.stockRemaining <= 0) {
      throw new Error("This limited sale is sold out.");
    }

    db.prepare(
      `
        INSERT INTO dashboard_checkout_events (
          store_id, product_id, wallet_address, event_type, tx_hash, amount
        ) VALUES (?, ?, ?, 'paid', ?, ?)
      `,
    ).run(storeId, checkout.productId, normalizedWallet, txHash, amount);

    return {
      checkout: buildCheckoutSession(storeId, normalizedWallet),
      store: getStore(storeId, normalizedWallet),
    };
  }

  function claimCheckout({ storeId, walletAddress }) {
    const normalizedWallet = requireVerifiedWallet(walletAddress);
    const checkout = buildCheckoutSession(storeId, normalizedWallet);

    if (checkout.optionType !== "giveaway") {
      throw new Error("This checkout is not configured as a giveaway.");
    }

    if (checkout.remainingLimit !== null && checkout.remainingLimit <= 0) {
      throw new Error("The claim limit for this wallet has been reached.");
    }

    if (checkout.stockRemaining !== null && checkout.stockRemaining <= 0) {
      throw new Error("This giveaway has no stock remaining.");
    }

    db.prepare(
      `
        INSERT INTO dashboard_checkout_events (
          store_id, product_id, wallet_address, event_type
        ) VALUES (?, ?, ?, 'claimed')
      `,
    ).run(storeId, checkout.productId, normalizedWallet);

    return {
      checkout: buildCheckoutSession(storeId, normalizedWallet),
      store: getStore(storeId, normalizedWallet),
    };
  }

  function getPublicStoreAccess(storeId) {
    const storeRow = db.prepare("SELECT * FROM dashboard_stores WHERE id = ?").get(storeId);

    if (!storeRow) {
      return null;
    }

    const productRow = getActiveProductRow(storeId);

    if (!productRow) {
      return null;
    }

    return {
      apiKey: storeRow.api_key,
      optionType: productRow.option_type,
      productId: productRow.id,
      productName: productRow.name,
      productUrlPath: productRow.product_url_path,
      saleType: productRow.sale_type,
      shopUrl: storeRow.shop_url,
      status: storeRow.status,
      storeId: storeRow.id,
      storeName: storeRow.name,
      tokenPrice: productRow.token_price,
      tokenSymbol: productRow.token_symbol,
      walletAddress: storeRow.wallet_address,
    };
  }

  function validateCallerUrl(storeAccess, callerUrl, requestOrigin) {
    let parsedCallerUrl;
    let parsedShopUrl;

    try {
      parsedCallerUrl = new URL(callerUrl);
      parsedShopUrl = new URL(storeAccess.shopUrl);
    } catch {
      throw new Error("Caller URL validation failed.");
    }

    const sameLoopbackHost =
      isLoopbackHost(parsedCallerUrl.hostname) && isLoopbackHost(parsedShopUrl.hostname);
    const hostnameMatches =
      sameLoopbackHost || parsedCallerUrl.hostname === parsedShopUrl.hostname;

    if (!hostnameMatches) {
      throw new Error("Caller URL host is not registered for this API key.");
    }

    if (requestOrigin && requestOrigin !== "null") {
      let parsedOrigin;
      try {
        parsedOrigin = new URL(requestOrigin);
      } catch {
        throw new Error("Request origin is invalid.");
      }

      const originMatches =
        (sameLoopbackHost && isLoopbackHost(parsedOrigin.hostname)) ||
        parsedOrigin.hostname === parsedShopUrl.hostname;

      if (!originMatches) {
        throw new Error("Request origin does not match the registered shop URL.");
      }
    }

    const expectedPath = normalizeProductUrlPath(storeAccess.productUrlPath);
    const callerPath = normalizeProductUrlPath(parsedCallerUrl.pathname);

    if (expectedPath !== "/" && !callerPath.startsWith(expectedPath)) {
      throw new Error("Caller URL path is not allowed for this product.");
    }

    return {
      callerUrl: parsedCallerUrl.toString(),
      productUrlPath: expectedPath,
      shopUrl: parsedShopUrl.toString(),
      storeId: storeAccess.storeId,
    };
  }

  function getDemoStoreConfig(pageKey) {
    const normalized = String(pageKey ?? "test").toLowerCase();

    const preferredStoreIds =
      normalized === "test"
        ? ["store_sdk_test", "store_sdk_demo", "store_sdk_embed"]
        : normalized === "demo"
          ? ["store_sdk_demo", "store_sdk_test", "store_sdk_embed"]
          : ["store_sdk_embed", "store_sdk_demo", "store_sdk_test"];

    for (const storeId of preferredStoreIds) {
      const config = getPublicStoreAccess(storeId);
      if (config) {
        return config;
      }
    }

    return null;
  }

  return {
    buildProductUrl,
    claimCheckout,
    createStore,
    getBootstrapData,
    getCheckoutSession,
    getDemoStoreConfig,
    getPublicStoreAccess,
    getStore,
    getStores,
    initialize,
    payCheckout,
    removeStore,
    updateStore,
    validateCallerUrl,
    verifyCheckout,
  };
}

module.exports = {
  createDashboardService,
};
