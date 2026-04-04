const WALLETCONNECT_DB_NAME = "WALLET_CONNECT_V2_INDEXED_DB";
const WALLETCONNECT_DB_STORE = "keyvaluestorage";
const WALLETCONNECT_STORAGE_PATTERNS = [
  "wc@",
  "walletconnect",
  "wc_",
  "wallet_connect",
] as const;
const WAGMI_STORAGE_KEYS = ["wagmi.recentConnectorId", "wagmi.store"] as const;

interface StorageEntry {
  key: string;
  value: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isWalletConnectStorageKey(key: string) {
  const normalized = key.toLowerCase();
  return WALLETCONNECT_STORAGE_PATTERNS.some((pattern) =>
    normalized.includes(pattern),
  );
}

function isLikelyTopic(value: string) {
  return /^[a-f0-9]{32,}$/i.test(value);
}

function parseStoredValue(value: unknown) {
  if (typeof value !== "string") {
    return value;
  }

  try {
    return JSON.parse(value) as unknown;
  } catch {
    return value;
  }
}

function extractTopics(value: unknown) {
  const normalized = parseStoredValue(value);

  if (Array.isArray(normalized)) {
    return normalized.flatMap((item) => {
      if (Array.isArray(item) && typeof item[0] === "string") {
        return isLikelyTopic(item[0]) ? [item[0]] : [];
      }

      if (isRecord(item) && typeof item.topic === "string") {
        return isLikelyTopic(item.topic) ? [item.topic] : [];
      }

      return [];
    });
  }

  if (isRecord(normalized)) {
    if (typeof normalized.topic === "string" && isLikelyTopic(normalized.topic)) {
      return [normalized.topic];
    }

    return Object.keys(normalized).filter(isLikelyTopic);
  }

  return [];
}

function requestToPromise<T>(request: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function transactionToPromise(transaction: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

async function hasWalletConnectDatabase() {
  if (typeof window === "undefined" || typeof indexedDB === "undefined") {
    return false;
  }

  const indexedDbFactory = indexedDB as IDBFactory & {
    databases?: () => Promise<Array<{ name?: string }>>;
  };

  if (typeof indexedDbFactory.databases !== "function") {
    return true;
  }

  try {
    const databases = await indexedDbFactory.databases();
    return databases.some((database) => database.name === WALLETCONNECT_DB_NAME);
  } catch {
    return true;
  }
}

async function openWalletConnectDatabase() {
  if (!(await hasWalletConnectDatabase())) {
    return null;
  }

  return new Promise<IDBDatabase | null>((resolve, reject) => {
    const request = indexedDB.open(WALLETCONNECT_DB_NAME);

    request.onupgradeneeded = () => {
      request.transaction?.abort();
      resolve(null);
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function readWalletConnectIndexedDbEntries() {
  if (typeof window === "undefined" || typeof indexedDB === "undefined") {
    return [] as StorageEntry[];
  }

  const database = await openWalletConnectDatabase();

  if (!database) {
    return [];
  }

  try {
    if (!database.objectStoreNames.contains(WALLETCONNECT_DB_STORE)) {
      return [];
    }

    const transaction = database.transaction(WALLETCONNECT_DB_STORE, "readonly");
    const store = transaction.objectStore(WALLETCONNECT_DB_STORE);
    const [keys, values] = await Promise.all([
      requestToPromise(store.getAllKeys()),
      requestToPromise(store.getAll()),
      transactionToPromise(transaction),
    ]);

    return keys.map((key, index) => ({
      key: String(key),
      value: values[index],
    }));
  } finally {
    database.close();
  }
}

function readWalletConnectLocalStorageEntries() {
  if (typeof window === "undefined") {
    return [] as StorageEntry[];
  }

  return Object.keys(window.localStorage)
    .filter(isWalletConnectStorageKey)
    .map((key) => ({
      key,
      value: window.localStorage.getItem(key),
    }));
}

function resetWalletConnectGlobals() {
  if (typeof window === "undefined") {
    return;
  }

  const globalWindow = window as unknown as Record<string, unknown>;

  for (const key of Object.keys(globalWindow)) {
    if (key.startsWith("_walletConnectCore_")) {
      Reflect.deleteProperty(globalWindow, key);
    }
  }
}

async function deleteWalletConnectDatabase() {
  if (typeof window === "undefined" || typeof indexedDB === "undefined") {
    return;
  }

  if (!(await hasWalletConnectDatabase())) {
    return;
  }

  await new Promise<void>((resolve) => {
    const request = indexedDB.deleteDatabase(WALLETCONNECT_DB_NAME);

    request.onsuccess = () => resolve();
    request.onerror = () => resolve();
    request.onblocked = () => resolve();
  });
}

export async function clearWalletConnectStorage(options?: {
  resetWagmiState?: boolean;
}) {
  if (typeof window === "undefined") {
    return;
  }

  const resetWagmiState = options?.resetWagmiState ?? false;

  for (const key of Object.keys(window.localStorage)) {
    if (isWalletConnectStorageKey(key)) {
      window.localStorage.removeItem(key);
    }
  }

  if (resetWagmiState) {
    for (const key of WAGMI_STORAGE_KEYS) {
      window.localStorage.removeItem(key);
    }
  }

  resetWalletConnectGlobals();
  await deleteWalletConnectDatabase();
}

export async function sanitizeWalletConnectStorage() {
  if (typeof window === "undefined") {
    return;
  }

  try {
    const [indexedDbEntries, localStorageEntries] = await Promise.all([
      readWalletConnectIndexedDbEntries(),
      Promise.resolve(readWalletConnectLocalStorageEntries()),
    ]);

    const storageEntries = [...indexedDbEntries, ...localStorageEntries];
    const sessionEntries = storageEntries.filter((entry) =>
      entry.key.includes("//session"),
    );

    if (sessionEntries.length === 0) {
      return;
    }

    const keychainEntries = storageEntries.filter((entry) =>
      entry.key.includes("//keychain"),
    );
    const sessionTopics = new Set(sessionEntries.flatMap((entry) => extractTopics(entry.value)));
    const keychainTopics = new Set(
      keychainEntries.flatMap((entry) => extractTopics(entry.value)),
    );
    const hasCorruptedSessionState =
      keychainEntries.length === 0 ||
      keychainTopics.size === 0 ||
      sessionTopics.size === 0 ||
      [...sessionTopics].some((topic) => !keychainTopics.has(topic));

    if (hasCorruptedSessionState) {
      await clearWalletConnectStorage({ resetWagmiState: true });
    }
  } catch {
    // Ignore storage inspection failures and leave the current session untouched.
  }
}
