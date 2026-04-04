export interface ClearWalletConnectSessionOptions {
  resetWagmiState?: boolean;
}

export interface ClearWalletConnectSessionData {
  cleared: boolean;
  resetWagmiState: boolean;
}

export interface WalletConnectSessionSnapshot {
  hasCorruptedSessionState: boolean;
  hasSessionEntries: boolean;
  indexedDbKeys: string[];
  keychainTopics: string[];
  localStorageKeys: string[];
  sessionTopics: string[];
  wagmiStorageKeys: string[];
}

export interface SanitizeWalletConnectSessionData {
  cleared: boolean;
  hasCorruptedSessionState: boolean;
  snapshot: WalletConnectSessionSnapshot;
}
