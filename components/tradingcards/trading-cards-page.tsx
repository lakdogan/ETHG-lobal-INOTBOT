"use client";

import { motion } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  CircleAlert,
  ImageOff,
  LoaderCircle,
  Minus,
  Package,
  Plus,
  RefreshCcw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { useAccount, useConnect, useDisconnect } from "wagmi";

import { WorldIdCard } from "@/components/world-id/world-id-card";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/components/ui/toaster";
import { tradingCardAssetMap } from "@/lib/tradingcards/assets";
import {
  getPurchasedPacksForHuman,
  purchaseTradingCards,
  readTradingCardsDemoState,
  resetTradingCardsDemoState,
  tradingCardsDemoDefaults,
} from "@/lib/tradingcards/demo-store";
import { cn } from "@/lib/utils/cn";
import {
  fetchJsonWithTimeout,
  RequestTimeoutError,
} from "@/lib/utils/fetch-json-with-timeout";
import { useHydrated } from "@/lib/utils/use-hydrated";
import { isWalletConnectConfigured } from "@/lib/wallet/config";
import { clearWalletConnectStorage } from "@/lib/wallet/walletconnect-storage";
import type { ApiResponse } from "@/types/api";
import type {
  TradingCardsDemoState,
  TradingCardsVerificationResult,
} from "@/types/tradingcards";
import type { VerificationStatus } from "@/types/verification";
import type { WorldVerifyPayload } from "@/types/world";

interface TradingCardsPageProps {
  worldAction: string;
  worldAppId: string;
  worldEnvironment: "staging" | "production";
}

interface PurchaseSuccessState {
  boosterTitle: string;
  quantity: number;
  totalPrice: number;
}

const FAST_EASE = "easeOut" as const;
const SECTION_TRANSITION = { duration: 0.22, ease: FAST_EASE };

export function TradingCardsPage({
  worldAction,
  worldAppId,
  worldEnvironment,
}: TradingCardsPageProps) {
  const { address, connector, isConnected } = useAccount();
  const { connectAsync, connectors, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const { pushToast } = useToast();
  const isHydrated = useHydrated();

  const [demoState, setDemoState] = useState<TradingCardsDemoState>(
    tradingCardsDemoDefaults,
  );
  const [verificationStatus, setVerificationStatus] =
    useState<VerificationStatus>("idle");
  const [verifiedHumanId, setVerifiedHumanId] = useState<string>();
  const [verificationLevel, setVerificationLevel] = useState<string>();
  const [verifiedAt, setVerifiedAt] = useState<string>();
  const [selectedBoosterId, setSelectedBoosterId] = useState<string>(
    tradingCardAssetMap.boosterOptions[0]?.id ?? "blue",
  );
  const [selectedQuantity, setSelectedQuantity] = useState(1);
  const [purchaseInProgress, setPurchaseInProgress] = useState(false);
  const [purchaseSuccess, setPurchaseSuccess] =
    useState<PurchaseSuccessState | null>(null);
  const [pageError, setPageError] = useState<string>();
  const [connectingConnectorId, setConnectingConnectorId] = useState<string>();

  const shopSectionRef = useRef<HTMLDivElement | null>(null);
  const accessSectionRef = useRef<HTMLElement | null>(null);
  const previousWalletAddressRef = useRef<string>();

  const walletAddress = isHydrated ? address : undefined;
  const walletConnected = isHydrated && isConnected;
  const humanVerified = verificationStatus === "verified";
  const purchasedByCurrentUser = getPurchasedPacksForHuman(demoState, verifiedHumanId);
  const remainingPersonalLimit = Math.max(
    0,
    demoState.maxPerHuman - purchasedByCurrentUser,
  );
  const soldOut = demoState.stockRemaining <= 0;
  const blockedByPersonalLimit = humanVerified && remainingPersonalLimit <= 0;
  const selectedBooster =
    tradingCardAssetMap.boosterOptions.find(
      (option) => option.id === selectedBoosterId,
    ) ?? tradingCardAssetMap.boosterOptions[0];
  const effectiveAllowance = humanVerified
    ? remainingPersonalLimit
    : demoState.maxPerHuman;
  const maxSelectableQuantity = Math.min(
    demoState.stockRemaining,
    Math.max(0, effectiveAllowance),
  );
  const nextAction = getNextAction({
    blockedByPersonalLimit,
    humanVerified,
    soldOut,
    walletConnected,
  });
  const purchaseDisabledReason = getPurchaseDisabledReason({
    blockedByPersonalLimit,
    humanVerified,
    purchaseInProgress,
    selectedQuantity,
    soldOut,
    walletConnected,
    maxSelectableQuantity,
  });

  const injectedConnector = connectors.find((item) => item.id === "injected");
  const metaMaskConnector = connectors.find((item) => item.id === "metaMaskSDK");
  const walletConnectConnector = connectors.find(
    (item) => item.id === "walletConnect",
  );

  const fairAccessItems = [
    {
      icon: ShieldCheck,
      label: "Verified humans only",
    },
    {
      icon: Users,
      label: `Limit ${demoState.maxPerHuman} packs per person`,
    },
    {
      icon: Package,
      label: `${demoState.stockRemaining} packs left live`,
    },
    {
      icon: Bot,
      label: "Anti-bot purchase gate",
    },
  ];

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    setDemoState(readTradingCardsDemoState());
  }, [isHydrated]);

  useEffect(() => {
    if (maxSelectableQuantity <= 0) {
      setSelectedQuantity(1);
      return;
    }

    setSelectedQuantity((current) =>
      Math.min(Math.max(current, 1), maxSelectableQuantity),
    );
  }, [maxSelectableQuantity]);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    const normalizedWalletAddress = walletAddress?.toLowerCase();
    const previousWalletAddress = previousWalletAddressRef.current;

    if (!normalizedWalletAddress && previousWalletAddress) {
      resetVerificationState();
      setPurchaseSuccess(null);
      setPageError(undefined);
    } else if (
      normalizedWalletAddress &&
      previousWalletAddress &&
      previousWalletAddress !== normalizedWalletAddress
    ) {
      resetVerificationState();
      setPurchaseSuccess(null);
      setPageError(undefined);
      pushToast("Wallet changed. Verify again to continue shopping.", "success");
    }

    previousWalletAddressRef.current = normalizedWalletAddress;
  }, [isHydrated, pushToast, walletAddress]);

  function scrollToSection(sectionRef: { current: HTMLElement | null }) {
    sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function resetVerificationState() {
    setVerificationStatus("idle");
    setVerifiedHumanId(undefined);
    setVerificationLevel(undefined);
    setVerifiedAt(undefined);
  }

  function handleDisconnect() {
    disconnect();

    if (connector?.id === "walletConnect") {
      void clearWalletConnectStorage();
    }

    resetVerificationState();
    setPurchaseSuccess(null);
    setPageError(undefined);
  }

  async function handleWalletConnect(connectorId: string) {
    if (connectingConnectorId || isPending) {
      return;
    }

    const nextConnector = connectors.find((item) => item.id === connectorId);

    if (!nextConnector) {
      const message =
        connectorId === "walletConnect"
          ? "WalletConnect is unavailable right now."
          : "No compatible browser wallet was found.";
      setPageError(message);
      pushToast(message, "error");
      return;
    }

    setConnectingConnectorId(nextConnector.id);
    setPageError(undefined);

    try {
      await connectAsync({ connector: nextConnector });
      pushToast("Wallet connected. You can now unlock human verification.", "success");
    } catch (error) {
      const message = getWalletConnectionMessage(error, nextConnector.id);
      setPageError(message);
      pushToast(message, "error");
    } finally {
      setConnectingConnectorId(undefined);
    }
  }

  async function handleVerification(payload: WorldVerifyPayload) {
    try {
      setVerificationStatus("verifying");
      setPurchaseSuccess(null);
      setPageError(undefined);

      const { body, response } = await fetchJsonWithTimeout<
        ApiResponse<TradingCardsVerificationResult>
      >("/api/tradingcards/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, walletAddress }),
      });

      if (!response.ok || !body?.data) {
        const message = body?.error?.message ?? "Human verification could not be completed.";
        setVerificationStatus("rejected");
        setPageError(message);
        pushToast(message, "error");
        return;
      }

      setVerificationStatus("verified");
      setVerifiedHumanId(body.data.verification.nullifierHash);
      setVerificationLevel(body.data.verification.verificationLevel);
      setVerifiedAt(body.data.verification.verifiedAt);
      setPageError(undefined);
      pushToast("World ID verified. Purchase access is now unlocked.", "success");
    } catch (error) {
      const message =
        error instanceof RequestTimeoutError
          ? "Verification took too long. Please try again."
          : "Network error while sending the World ID proof.";
      setVerificationStatus("rejected");
      setPageError(message);
      pushToast(message, "error");
    }
  }

  async function handlePurchase() {
    if (purchaseDisabledReason || !verifiedHumanId) {
      if (purchaseDisabledReason) {
        setPageError(purchaseDisabledReason);
      }
      return;
    }

    setPurchaseInProgress(true);
    setPageError(undefined);

    try {
      await new Promise((resolve) => {
        window.setTimeout(resolve, 450);
      });

      const nextState = purchaseTradingCards(demoState, {
        humanId: verifiedHumanId,
        quantity: selectedQuantity,
      });

      setDemoState(nextState);
      setPurchaseSuccess({
        boosterTitle: selectedBooster.title,
        quantity: selectedQuantity,
        totalPrice: Number((selectedQuantity * nextState.pricePerPack).toFixed(2)),
      });
      pushToast(
        `${selectedQuantity} booster pack${selectedQuantity > 1 ? "s" : ""} reserved successfully.`,
        "success",
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "The purchase could not be simulated right now.";
      setPageError(message);
      pushToast(message, "error");
    } finally {
      setPurchaseInProgress(false);
    }
  }

  function handleResetDemo() {
    setDemoState(resetTradingCardsDemoState());
    setPurchaseSuccess(null);
    setPageError(undefined);
    setSelectedQuantity(1);
    pushToast("Trading card demo state reset.", "success");
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-950 pb-16 text-slate-950 xl:h-screen xl:pb-0">
      <div
        className="absolute inset-0 bg-cover bg-center opacity-40"
        style={{ backgroundImage: `url(${tradingCardAssetMap.background[0]})` }}
      />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(96,165,250,0.26),_transparent_26%),radial-gradient(circle_at_top_right,_rgba(217,70,239,0.24),_transparent_24%),radial-gradient(circle_at_bottom,_rgba(251,146,60,0.12),_transparent_20%),linear-gradient(180deg,_rgba(2,6,23,0.55)_0%,_rgba(2,6,23,0.74)_28%,_rgba(2,6,23,0.9)_100%)]" />
      <div className="relative z-10 flex w-full flex-col gap-2.5 px-3 pt-0 sm:px-5 lg:px-6 xl:h-full xl:gap-2 xl:px-8 2xl:px-10">
        <DropHeader
          humanVerified={humanVerified}
          logoSources={tradingCardAssetMap.logo}
          walletAddress={walletAddress}
          walletConnected={walletConnected}
        />

        <section className="grid gap-2.5 xl:min-h-0 xl:flex-1 xl:grid-cols-[minmax(300px,0.78fr)_minmax(500px,1.22fr)_minmax(320px,0.8fr)] 2xl:grid-cols-[minmax(340px,0.85fr)_minmax(620px,1.35fr)_minmax(360px,0.88fr)]">
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="h-full"
            initial={{ opacity: 0, y: 16 }}
            transition={SECTION_TRANSITION}
          >
            <HeroStatement
              onConnectClick={() => scrollToSection(accessSectionRef)}
              onShopClick={() => scrollToSection(shopSectionRef)}
              onVerifyClick={() => scrollToSection(accessSectionRef)}
              selectedBooster={selectedBooster}
            />
          </motion.div>

          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="h-full"
            initial={{ opacity: 0, y: 18 }}
            transition={{ ...SECTION_TRANSITION, delay: 0.05 }}
            ref={shopSectionRef}
          >
            <FeaturedDropPanel
              blockedByPersonalLimit={blockedByPersonalLimit}
              demoState={demoState}
              humanVerified={humanVerified}
              maxSelectableQuantity={maxSelectableQuantity}
              onBoosterChange={setSelectedBoosterId}
              onPurchase={handlePurchase}
              onQuantityChange={setSelectedQuantity}
              purchaseDisabledReason={purchaseDisabledReason}
              purchaseInProgress={purchaseInProgress}
              purchaseSuccess={purchaseSuccess}
              purchasedByCurrentUser={purchasedByCurrentUser}
              selectedBooster={selectedBooster}
              selectedQuantity={selectedQuantity}
              soldOut={soldOut}
            />
          </motion.div>

          <motion.aside
            animate={{ opacity: 1, y: 0 }}
            className="h-full"
            initial={{ opacity: 0, y: 18 }}
            ref={accessSectionRef}
            transition={{ ...SECTION_TRANSITION, delay: 0.08 }}
          >
            <CommandPanel
              blockedByPersonalLimit={blockedByPersonalLimit}
              connectingConnectorId={connectingConnectorId}
              humanVerified={humanVerified}
              injectedConnectorReady={Boolean(injectedConnector)}
              isPending={isPending}
              isWalletConnectConfigured={isWalletConnectConfigured}
              maxPerHuman={demoState.maxPerHuman}
              metaMaskConnectorReady={Boolean(metaMaskConnector)}
              nextAction={nextAction}
              onDisconnect={handleDisconnect}
              onResetDemo={handleResetDemo}
              onVerify={handleVerification}
              onWalletConnect={handleWalletConnect}
              pageError={pageError}
              purchasedByCurrentUser={purchasedByCurrentUser}
              remainingPersonalLimit={remainingPersonalLimit}
              soldOut={soldOut}
              totalStockRemaining={demoState.stockRemaining}
              verificationLevel={verificationLevel}
              verificationStatus={verificationStatus}
              verifiedAt={verifiedAt}
              walletAddress={walletAddress}
              walletConnectConnectorReady={Boolean(walletConnectConnector)}
              walletConnected={walletConnected}
              worldAction={worldAction}
              worldAppId={worldAppId}
              worldEnvironment={worldEnvironment}
            />
          </motion.aside>
        </section>

        <FairAccessRibbon items={fairAccessItems} />

        <section className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.8fr)] 2xl:grid-cols-[minmax(0,1.45fr)_minmax(360px,0.75fr)] xl:hidden">
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            initial={{ opacity: 0, y: 18 }}
            transition={{ ...SECTION_TRANSITION, delay: 0.12 }}
          >
            <VariantShowcase
              onBoosterChange={setSelectedBoosterId}
              selectedBoosterId={selectedBooster.id}
            />
          </motion.div>

          <motion.div
            animate={{ opacity: 1, y: 0 }}
            initial={{ opacity: 0, y: 18 }}
            transition={{ ...SECTION_TRANSITION, delay: 0.16 }}
          >
            <TrustPanel />
          </motion.div>
        </section>
      </div>
    </main>
  );
}

function TopBar({
  humanVerified,
  logoSources,
  walletAddress,
  walletConnected,
}: {
  humanVerified: boolean;
  logoSources: readonly string[];
  walletAddress?: string;
  walletConnected: boolean;
}) {
  return (
    <Card className="border-white/70 bg-white/75 shadow-[0_20px_70px_rgba(15,23,42,0.08)]">
      <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm">
            <SmartAsset
              alt="Trading card shop logo"
              className="h-full w-full"
              imageClassName="h-full w-full object-cover"
              sources={logoSources}
            >
              <div className="flex h-full w-full items-center justify-center bg-[linear-gradient(135deg,_#0f172a,_#2563eb)] text-lg font-semibold text-white">
                HG
              </div>
            </SmartAsset>
          </div>
          <div>
            <p className="text-lg font-semibold text-slate-950">HumanGate Trading Cards</p>
            <p className="text-sm text-slate-600">
              Fair access to limited trading card packs
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <HeaderStatus label={walletConnected ? "Wallet connected" : "Wallet locked"} tone={walletConnected ? "success" : "warning"} />
          <HeaderStatus label={humanVerified ? "Human verified" : "Verification required"} tone={humanVerified ? "success" : "neutral"} />
          {walletAddress ? (
            <div className="rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-medium tracking-[0.18em] text-slate-500">
              {truncateWalletAddress(walletAddress)}
            </div>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

function HeroCopy({
  onConnectClick,
  onShopClick,
  onVerifyClick,
}: {
  onConnectClick: () => void;
  onShopClick: () => void;
  onVerifyClick: () => void;
}) {
  return (
    <div className="space-y-5">
      <Badge className="w-fit border-emerald-200 bg-emerald-50 text-emerald-700" variant="neutral">
        Fair access for real collectors
      </Badge>
      <div className="space-y-4">
        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
          Limited booster packs, protected from bots and bulk scalping.
        </h1>
        <p className="max-w-2xl text-base leading-8 text-slate-600 sm:text-lg">
          HumanGate turns a high-demand collector drop into a fairer purchase flow.
          Connect a wallet, verify that you are human with World ID, and buy only the
          packs your personal access limit allows.
        </p>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Button className="h-12 min-w-[180px]" onClick={onConnectClick}>
          Connect wallet
        </Button>
        <Button className="h-12 min-w-[180px]" onClick={onVerifyClick} variant="outline">
          Verify human
        </Button>
        <Button className="h-12 min-w-[180px]" onClick={onShopClick} variant="outline">
          Shop limited packs
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <HeroStat label="Total drop" value="100 packs" />
        <HeroStat label="Per human" value="5 max" />
        <HeroStat label="Checkout gate" value="Wallet + World ID" />
      </div>
    </div>
  );
}

function HeroVisual({
  selectedBooster,
}: {
  selectedBooster: (typeof tradingCardAssetMap.boosterOptions)[number];
}) {
  return (
    <div className="relative h-full min-h-[320px] overflow-hidden rounded-[2rem] border border-slate-200 bg-[linear-gradient(145deg,_rgba(15,23,42,0.98),_rgba(37,99,235,0.92)_60%,_rgba(249,115,22,0.82))] p-5 shadow-[0_30px_80px_rgba(15,23,42,0.24)]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(255,255,255,0.2),_transparent_35%),radial-gradient(circle_at_bottom_left,_rgba(255,255,255,0.12),_transparent_30%)]" />
      <div className="relative grid h-full gap-4 md:grid-rows-[auto_minmax(0,1fr)]">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-blue-100">
              Premium collector drop
            </p>
            <p className="mt-2 text-2xl font-semibold text-white">
              Keep the packs with the fans
            </p>
          </div>
          <div className="rounded-full border border-white/20 bg-white/10 p-3 text-white">
            <Sparkles className="h-5 w-5" />
          </div>
        </div>

        <div className="grid h-full gap-4 lg:grid-cols-[minmax(0,1.1fr)_220px]">
          <SmartAsset
            alt="Happy collector holding booster packs"
            className="h-full overflow-hidden rounded-[1.6rem] border border-white/15 bg-white/10"
            imageClassName="h-full w-full object-cover"
            sources={tradingCardAssetMap.hero}
          >
            <HeroFallbackVisual />
          </SmartAsset>

          <div className="space-y-3 rounded-[1.6rem] border border-white/15 bg-white/10 p-3 backdrop-blur-sm">
            <SmartAsset
              alt="All booster packs preview"
              className="overflow-hidden rounded-[1.2rem] border border-white/10 bg-white/10"
              imageClassName="h-[170px] w-full object-cover"
              sources={tradingCardAssetMap.lineup}
            >
              <HeroFallbackVisual />
            </SmartAsset>
            <div className="rounded-[1.2rem] border border-white/10 bg-white/10 p-3">
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-blue-100">
                Current spotlight
              </p>
              <p className="mt-2 text-lg font-semibold text-white">
                {selectedBooster.title}
              </p>
              <p className="mt-1 text-sm leading-6 text-blue-100">
                {selectedBooster.subtitle}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function FairnessStripItem({
  icon: Icon,
  label,
}: {
  icon: typeof ShieldCheck;
  label: string;
}) {
  return (
    <Card className="border-white/70 bg-white/78 shadow-[0_18px_50px_rgba(15,23,42,0.06)]">
      <CardContent className="flex items-center gap-3 p-4">
        <div className="rounded-2xl border border-blue-100 bg-blue-50 p-3 text-blue-600">
          <Icon className="h-5 w-5" />
        </div>
        <p className="text-sm font-medium text-slate-700">{label}</p>
      </CardContent>
    </Card>
  );
}

function ShopCard({
  blockedByPersonalLimit,
  demoState,
  humanVerified,
  maxSelectableQuantity,
  onBoosterChange,
  onPurchase,
  onQuantityChange,
  purchaseDisabledReason,
  purchaseInProgress,
  purchaseSuccess,
  purchasedByCurrentUser,
  selectedBooster,
  selectedQuantity,
  soldOut,
  walletConnected,
}: {
  blockedByPersonalLimit: boolean;
  demoState: TradingCardsDemoState;
  humanVerified: boolean;
  maxSelectableQuantity: number;
  onBoosterChange: (value: string) => void;
  onPurchase: () => void;
  onQuantityChange: (value: number) => void;
  purchaseDisabledReason?: string;
  purchaseInProgress: boolean;
  purchaseSuccess: PurchaseSuccessState | null;
  purchasedByCurrentUser: number;
  selectedBooster: (typeof tradingCardAssetMap.boosterOptions)[number];
  selectedQuantity: number;
  soldOut: boolean;
  walletConnected: boolean;
}) {
  const soldProgress = Math.min(
    100,
    Math.max(
      0,
      ((demoState.totalStock - demoState.stockRemaining) / demoState.totalStock) * 100,
    ),
  );

  return (
    <Card className="overflow-hidden border-slate-200/80 bg-white/88">
      <CardContent className="space-y-6 p-6 md:p-8">
        <div className="grid gap-6 lg:grid-cols-[minmax(280px,0.9fr)_minmax(0,1.1fr)]">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="neutral">Limited collector booster pack</Badge>
              <Badge variant={soldOut ? "danger" : "warning"}>
                {soldOut ? "Sold out" : `${demoState.stockRemaining} remaining`}
              </Badge>
            </div>

            <div>
              <h2 className="text-3xl font-semibold tracking-tight text-slate-950">
                Pick a booster, then check out through the human gate.
              </h2>
              <p className="mt-3 text-sm leading-7 text-slate-600">
                Blue, green, orange, and purple each keep their own personality, but
                they all share the same fair-access rules: limited stock, quantity
                controls, and one capped checkout path per verified human.
              </p>
            </div>

            <SmartAsset
              alt={selectedBooster.title}
              className="h-[320px] overflow-hidden rounded-[1.75rem] border border-slate-200 bg-[linear-gradient(160deg,_#0f172a,_#1d4ed8_55%,_#f97316_100%)]"
              imageClassName="h-full w-full object-cover"
              sources={selectedBooster.imageCandidates}
            >
              <BoosterPackFallback />
            </SmartAsset>

            <div className="grid gap-3 sm:grid-cols-2">
              {tradingCardAssetMap.boosterOptions.map((option) => {
                const isSelected = option.id === selectedBooster.id;

                return (
                  <button
                    className={cn(
                      "overflow-hidden rounded-[1.35rem] border bg-white text-left transition",
                      isSelected
                        ? "border-slate-900 shadow-[0_18px_50px_rgba(15,23,42,0.12)]"
                        : "border-slate-200 hover:border-blue-200 hover:shadow-[0_12px_32px_rgba(37,99,235,0.08)]",
                    )}
                    key={option.id}
                    onClick={() => onBoosterChange(option.id)}
                    type="button"
                  >
                    <div
                      className={cn(
                        "h-1.5 w-full bg-gradient-to-r",
                        option.accentClassName,
                      )}
                    />
                    <div className="flex items-center gap-3 p-3">
                      <SmartAsset
                        alt={option.title}
                        className="h-16 w-16 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50"
                        imageClassName="h-full w-full object-cover"
                        sources={option.imageCandidates}
                      >
                        <BoosterPackFallback />
                      </SmartAsset>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-950">
                          {option.title}
                        </p>
                        <p className="mt-1 text-xs leading-5 text-slate-600">
                          {option.subtitle}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-6 rounded-[1.75rem] border border-slate-200 bg-slate-50/80 p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium uppercase tracking-[0.28em] text-slate-500">
                  Price
                </p>
                <p className="mt-2 text-4xl font-semibold tracking-tight text-slate-950">
                  {formatCurrency(demoState.pricePerPack)}
                </p>
                <p className="mt-2 text-sm text-slate-600">
                  {selectedBooster.title}. VAT included. Demo checkout only.
                </p>
              </div>
              <div className="rounded-[1.5rem] border border-blue-100 bg-white px-4 py-3 text-right shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-blue-600">
                  Your cap
                </p>
                <p className="mt-2 text-2xl font-semibold text-slate-950">
                  {purchasedByCurrentUser}/{demoState.maxPerHuman}
                </p>
              </div>
            </div>

            <Separator className="bg-slate-200" />

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm font-medium text-slate-700">Remaining stock</p>
                <p className="text-sm text-slate-500">
                  {demoState.stockRemaining} of {demoState.totalStock}
                </p>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-slate-200">
                <motion.div
                  animate={{ width: `${100 - soldProgress}%` }}
                  className="h-full rounded-full bg-[linear-gradient(90deg,_#2563eb,_#60a5fa)]"
                  initial={false}
                  transition={{ duration: 0.25, ease: FAST_EASE }}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <MetricCard label="Verified limit" value={`${demoState.maxPerHuman} packs`} />
              <MetricCard
                label="Available to buy now"
                value={maxSelectableQuantity > 0 ? `${maxSelectableQuantity} packs` : "Locked"}
              />
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm font-medium text-slate-700">Choose quantity</p>
                <p className="text-sm text-slate-500">
                  {humanVerified
                    ? `You have purchased ${purchasedByCurrentUser} of ${demoState.maxPerHuman}`
                    : `Verify to unlock up to ${demoState.maxPerHuman} packs`}
                </p>
              </div>

              <div className="flex flex-col gap-3 rounded-[1.5rem] border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <QuantityButton
                    disabled={selectedQuantity <= 1 || maxSelectableQuantity <= 0}
                    icon={Minus}
                    onClick={() => onQuantityChange(selectedQuantity - 1)}
                  />
                  <div className="min-w-[88px] rounded-full border border-slate-200 bg-slate-50 px-5 py-3 text-center text-2xl font-semibold text-slate-950">
                    {maxSelectableQuantity > 0 ? selectedQuantity : 0}
                  </div>
                  <QuantityButton
                    disabled={
                      maxSelectableQuantity <= 0 ||
                      selectedQuantity >= maxSelectableQuantity
                    }
                    icon={Plus}
                    onClick={() => onQuantityChange(selectedQuantity + 1)}
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  {Array.from({ length: Math.min(5, Math.max(0, maxSelectableQuantity)) }).map(
                    (_, index) => {
                      const quantity = index + 1;
                      const isSelected = quantity === selectedQuantity;

                      return (
                        <button
                          className={cn(
                            "rounded-full border px-4 py-2 text-sm font-semibold transition",
                            isSelected
                              ? "border-blue-600 bg-blue-600 text-white shadow-md"
                              : "border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:bg-blue-50",
                          )}
                          key={quantity}
                          onClick={() => onQuantityChange(quantity)}
                          type="button"
                        >
                          {quantity}
                        </button>
                      );
                    },
                  )}
                </div>
              </div>

              <div className="rounded-[1.5rem] border border-blue-100 bg-blue-50/70 p-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.28em] text-blue-600">
                      Estimated total
                    </p>
                    <p className="mt-2 text-2xl font-semibold text-slate-950">
                      {formatCurrency(selectedQuantity * demoState.pricePerPack)}
                    </p>
                  </div>
                  <Button
                    className="h-12 min-w-[180px]"
                    disabled={Boolean(purchaseDisabledReason)}
                    onClick={onPurchase}
                  >
                    {purchaseInProgress ? (
                      <>
                        <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : soldOut ? (
                      "Sold out"
                    ) : (
                      <>
                        Buy packs
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>

            {purchaseDisabledReason ? (
              <Alert className="border-amber-200 bg-amber-50/90">
                <p className="text-sm text-amber-800">{purchaseDisabledReason}</p>
              </Alert>
            ) : null}

            {purchaseSuccess ? (
              <motion.div
                animate={{ opacity: 1, y: 0 }}
                initial={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.18, ease: FAST_EASE }}
              >
                <Alert className="border-emerald-200 bg-emerald-50/90">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-600" />
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-emerald-800">
                        Purchase confirmed
                      </p>
                      <p className="text-sm text-emerald-700">
                        You reserved {purchaseSuccess.quantity} {purchaseSuccess.boosterTitle} pack
                        {purchaseSuccess.quantity > 1 ? "s" : ""} for{" "}
                        {formatCurrency(purchaseSuccess.totalPrice)}.
                      </p>
                    </div>
                  </div>
                </Alert>
              </motion.div>
            ) : null}

            {blockedByPersonalLimit ? (
              <Alert className="border-rose-200 bg-rose-50/90">
                <p className="text-sm text-rose-700">
                  Purchase limit reached. This verified human already used the full
                  fair-access allowance.
                </p>
              </Alert>
            ) : null}

            {!walletConnected ? (
              <InlineHint
                icon={Wallet}
                text="Connect a wallet to begin the fair-access checkout."
              />
            ) : null}
            {walletConnected && !humanVerified ? (
              <InlineHint
                icon={ShieldCheck}
                text="Verify with World ID to unlock the purchase button."
              />
            ) : null}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function StatusPanel({
  blockedByPersonalLimit,
  humanVerified,
  nextAction,
  purchasedByCurrentUser,
  remainingPersonalLimit,
  soldOut,
  totalStockRemaining,
  verificationLevel,
  verifiedAt,
  walletAddress,
  walletConnected,
}: {
  blockedByPersonalLimit: boolean;
  humanVerified: boolean;
  nextAction: string;
  purchasedByCurrentUser: number;
  remainingPersonalLimit: number;
  soldOut: boolean;
  totalStockRemaining: number;
  verificationLevel?: string;
  verifiedAt?: string;
  walletAddress?: string;
  walletConnected: boolean;
}) {
  return (
    <Card className="overflow-hidden border-slate-900/10 bg-[linear-gradient(180deg,_rgba(15,23,42,0.98),_rgba(15,23,42,0.92))] text-white shadow-[0_24px_80px_rgba(15,23,42,0.24)]">
      <CardContent className="space-y-5 p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-blue-200">
              Purchase status
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight">
              Live fair-access panel
            </h2>
          </div>
          <div className="rounded-full border border-white/10 bg-white/10 p-3 text-blue-100">
            <ShoppingBag className="h-5 w-5" />
          </div>
        </div>

        <div className="grid gap-3">
          <StatusRow label="Wallet" value={walletConnected ? "Connected" : "Not connected"} />
          <StatusRow
            label="Human verification"
            value={humanVerified ? "Verified" : "Locked"}
          />
          <StatusRow label="Packs purchased" value={`${purchasedByCurrentUser}`} />
          <StatusRow
            label="Remaining personal limit"
            value={blockedByPersonalLimit ? "0 left" : `${remainingPersonalLimit} left`}
          />
          <StatusRow
            label="Remaining stock"
            value={soldOut ? "Sold out" : `${totalStockRemaining} packs`}
          />
          <StatusRow label="Next action" value={nextAction} />
        </div>

        <Separator className="bg-white/10" />

        <div className="space-y-3 rounded-[1.5rem] border border-white/10 bg-white/5 p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-blue-200">
            Verification context
          </p>
          <p className="text-sm leading-7 text-slate-200">
            {humanVerified
              ? "World ID confirmed a unique human, so the per-person pack cap can be enforced."
              : "Human verification is the gate that prevents bots and multi-checkout abuse."}
          </p>
          {verificationLevel ? (
            <p className="text-sm text-slate-300">Level: {verificationLevel}</p>
          ) : null}
          {verifiedAt ? (
            <p className="text-sm text-slate-300">Verified at: {formatTimestamp(verifiedAt)}</p>
          ) : null}
          {walletAddress ? (
            <p className="text-sm text-slate-300">Wallet: {truncateWalletAddress(walletAddress)}</p>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

function AccessPanel({
  connectingConnectorId,
  humanVerified,
  injectedConnectorReady,
  isPending,
  isWalletConnectConfigured,
  metaMaskConnectorReady,
  onDisconnect,
  onVerify,
  onWalletConnect,
  pageError,
  verificationStatus,
  walletAddress,
  walletConnectConnectorReady,
  walletConnected,
  worldAction,
  worldAppId,
  worldEnvironment,
}: {
  connectingConnectorId?: string;
  humanVerified: boolean;
  injectedConnectorReady: boolean;
  isPending: boolean;
  isWalletConnectConfigured: boolean;
  metaMaskConnectorReady: boolean;
  onDisconnect: () => void;
  onVerify: (payload: WorldVerifyPayload) => Promise<void>;
  onWalletConnect: (connectorId: string) => Promise<void>;
  pageError?: string;
  verificationStatus: VerificationStatus;
  walletAddress?: string;
  walletConnectConnectorReady: boolean;
  walletConnected: boolean;
  worldAction: string;
  worldAppId: string;
  worldEnvironment: "staging" | "production";
}) {
  return (
    <Card className="border-slate-200/80 bg-white/88">
      <CardContent className="space-y-6 p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <Badge variant="neutral">Access gate</Badge>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
              Connect first, verify once, then buy within your cap
            </h2>
          </div>
          <div className="rounded-full border border-blue-100 bg-blue-50 p-3 text-blue-600">
            <ShieldCheck className="h-5 w-5" />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <ConnectorTile
            description={
              walletConnected
                ? "Wallet session active for checkout."
                : "Link the wallet you want to use for this purchase session."
            }
            icon={Wallet}
            label="Wallet"
            tone={walletConnected ? "success" : "neutral"}
          />
          <ConnectorTile
            description={
              humanVerified
                ? "Proof-of-humanity complete."
                : "Verification unlocks the checkout button."
            }
            icon={ShieldCheck}
            label="World ID"
            tone={humanVerified ? "success" : "warning"}
          />
        </div>

        {pageError ? (
          <Alert className="border-rose-200 bg-rose-50/90">
            <div className="flex items-start gap-3">
              <CircleAlert className="mt-0.5 h-5 w-5 text-rose-600" />
              <p className="text-sm text-rose-700">{pageError}</p>
            </div>
          </Alert>
        ) : null}

        <div className="space-y-3">
          <p className="text-sm font-medium text-slate-700">Wallet connection</p>
          {walletConnected ? (
            <div className="flex flex-col gap-3 rounded-[1.5rem] border border-emerald-200 bg-emerald-50/80 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-emerald-800">
                  Connected as {truncateWalletAddress(walletAddress)}
                </p>
                <p className="text-sm text-emerald-700">
                  This wallet is now ready for the verified purchase flow.
                </p>
              </div>
              <Button className="h-11 w-full sm:w-auto" onClick={onDisconnect} variant="outline">
                Disconnect
              </Button>
            </div>
          ) : (
            <div className="grid gap-3">
              <ConnectButton
                disabled={!metaMaskConnectorReady || isPending || Boolean(connectingConnectorId)}
                isLoading={connectingConnectorId === "metaMaskSDK"}
                onClick={() => void onWalletConnect("metaMaskSDK")}
                title="Connect MetaMask"
              />
              <ConnectButton
                disabled={!injectedConnectorReady || isPending || Boolean(connectingConnectorId)}
                isLoading={connectingConnectorId === "injected"}
                onClick={() => void onWalletConnect("injected")}
                title="Use browser wallet"
              />
              {isWalletConnectConfigured ? (
                <ConnectButton
                  disabled={
                    !walletConnectConnectorReady ||
                    isPending ||
                    Boolean(connectingConnectorId)
                  }
                  isLoading={connectingConnectorId === "walletConnect"}
                  onClick={() => void onWalletConnect("walletConnect")}
                  title="Use WalletConnect"
                />
              ) : null}
            </div>
          )}
        </div>

        <Separator className="bg-slate-200" />

        <div className="space-y-3">
          <p className="text-sm font-medium text-slate-700">Human verification</p>
          <div className="rounded-[1.75rem] border border-slate-200 bg-slate-50/80 p-4">
            <WorldIdCard
              canVerify={walletConnected}
              embedded
              onVerify={onVerify}
              verificationStatus={verificationStatus}
              worldAction={worldAction}
              worldAppId={worldAppId}
              worldEnvironment={worldEnvironment}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function AntiScalperCard() {
  return (
    <Card className="border-slate-200/80 bg-white/88">
      <CardContent className="space-y-4 p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <Badge variant="warning">Anti-scalper logic</Badge>
            <h3 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
              Why this checkout stays fairer under pressure
            </h3>
          </div>
          <div className="rounded-full border border-amber-200 bg-amber-50 p-3 text-amber-700">
            <Bot className="h-5 w-5" />
          </div>
        </div>
        <div className="grid gap-3">
          <ExplainerRow
            icon={Bot}
            title="Bots buy fast"
            text="Automated buyers and bulk scalpers can empty inventory before real collectors even reach checkout."
          />
          <ExplainerRow
            icon={ShieldCheck}
            title="World ID checks humanity"
            text="The human gate unlocks access only after a proof-of-humanity verification step succeeds."
          />
          <ExplainerRow
            icon={Users}
            title="Each human gets a capped chance"
            text="Once verified, the same person cannot exceed the pack allowance, even across repeat purchases."
          />
        </div>
      </CardContent>
    </Card>
  );
}

function GallerySection() {
  return (
    <div className="space-y-5">
      <Card className="overflow-hidden border-slate-200/80 bg-white/88">
        <div className="grid gap-0 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
          <SmartAsset
            alt="All booster packs"
            className="h-full min-h-[280px] overflow-hidden border-b border-slate-200 lg:border-b-0 lg:border-r"
            imageClassName="h-full w-full object-cover"
            sources={tradingCardAssetMap.lineup}
          >
            <GalleryFallback rarity="Full lineup" title="All booster packs" />
          </SmartAsset>
          <CardContent className="flex flex-col justify-center space-y-4 p-6">
            <Badge variant="neutral">Full drop preview</Badge>
            <h3 className="text-3xl font-semibold tracking-tight text-slate-950">
              Every available booster in one clean storefront view
            </h3>
            <p className="text-sm leading-7 text-slate-600">
              `allboosterpacks` now anchors the gallery so the drop feels like a real
              sale page instead of a generic placeholder. The four individual booster
              variants below mirror the selection inside the purchase card.
            </p>
          </CardContent>
        </div>
      </Card>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {tradingCardAssetMap.boosterOptions.map((option) => (
          <Card className="overflow-hidden border-slate-200/80 bg-white/88" key={option.id}>
            <div className="relative h-[250px] overflow-hidden border-b border-slate-200 bg-slate-100">
              <SmartAsset
                alt={option.title}
                className="h-full w-full"
                imageClassName="h-full w-full object-cover"
                sources={option.imageCandidates}
              >
                <GalleryFallback rarity="Booster" title={option.title} />
              </SmartAsset>
            </div>
            <CardContent className="space-y-3 p-5">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-xl font-semibold text-slate-950">{option.title}</h3>
                <Badge variant="neutral">Variant</Badge>
              </div>
              <p className="text-sm leading-7 text-slate-600">{option.subtitle}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function DropHeader({
  humanVerified,
  logoSources,
  walletAddress,
  walletConnected,
}: {
  humanVerified: boolean;
  logoSources: readonly string[];
  walletAddress?: string;
  walletConnected: boolean;
}) {
  return (
    <div className="sticky top-0 z-20 -mx-3 sm:-mx-5 lg:-mx-6 xl:-mx-8 2xl:-mx-10">
      <Card className="relative rounded-none border-x-0 border-t-0 border-white/10 bg-slate-950/72 shadow-[0_20px_60px_rgba(2,6,23,0.4)] backdrop-blur-2xl xl:rounded-b-[1.9rem]">
        <CardContent className="flex flex-col gap-2 px-3 py-2 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-2.5 lg:px-6 xl:px-8 2xl:px-10">
          <div className="flex items-center gap-2.5">
            <div className="h-11 w-[4.2rem] shrink-0 sm:h-12 sm:w-[4.6rem]">
              <SmartAsset
                alt="Trading card shop logo"
                className="h-full w-full"
                imageClassName="h-full w-full object-contain object-left drop-shadow-[0_12px_24px_rgba(124,58,237,0.28)]"
                sources={logoSources}
              >
                <div className="flex h-full w-full items-center justify-center bg-[linear-gradient(135deg,_#0f172a,_#7c3aed)] text-sm font-semibold text-white">
                  HG
                </div>
              </SmartAsset>
            </div>
            <div className="flex flex-col justify-center leading-tight">
              <p className="text-[0.98rem] font-semibold tracking-[0.02em] text-white sm:text-[1.02rem]">
                HumanGate Trading Cards
              </p>
              <p className="text-[11px] text-slate-300 sm:text-xs">
                Limited drop. Fair access. Verified humans only.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:self-center">
            <GlassStatus
              label={walletConnected ? "Wallet live" : "Wallet needed"}
              tone={walletConnected ? "success" : "warning"}
            />
            <GlassStatus
              label={humanVerified ? "Verified human" : "Verify to unlock"}
              tone={humanVerified ? "success" : "neutral"}
            />
            {walletAddress ? (
              <div className="rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-[11px] font-medium tracking-[0.18em] text-slate-300">
                {truncateWalletAddress(walletAddress)}
              </div>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function HeroStatement({
  onConnectClick,
  onShopClick,
  onVerifyClick,
  selectedBooster,
}: {
  onConnectClick: () => void;
  onShopClick: () => void;
  onVerifyClick: () => void;
  selectedBooster: (typeof tradingCardAssetMap.boosterOptions)[number];
}) {
  return (
    <Card className="h-full border-white/10 bg-slate-950/45 shadow-[0_30px_80px_rgba(2,6,23,0.45)] backdrop-blur-2xl">
      <CardContent className="flex h-full flex-col justify-between gap-4 p-4 lg:p-5">
        <div className="space-y-3.5">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-fuchsia-400/25 bg-fuchsia-400/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.26em] text-fuchsia-100">
            <Sparkles className="h-3.5 w-3.5" />
            Premium limited drop
          </div>
          <div className="space-y-3">
            <h1 className="max-w-xl text-4xl font-semibold leading-[0.95] tracking-tight text-white sm:text-5xl xl:text-[3.35rem] 2xl:text-6xl">
              Real collectors first.
              <span className="mt-2 block text-sky-300">Limited packs. Protected from bots.</span>
            </h1>
            <p className="max-w-lg text-sm leading-[1.35rem] text-slate-300 sm:text-[15px]">
              Connect a wallet, verify once with World ID, and unlock a cleaner,
              fairer shot at the drop. No giant catalog. No scalper-first rush.
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
            <Button className="h-11 min-w-[158px] bg-[linear-gradient(135deg,_#38bdf8,_#7c3aed)] shadow-[0_20px_40px_rgba(124,58,237,0.35)] hover:bg-[linear-gradient(135deg,_#38bdf8,_#7c3aed)]" onClick={onConnectClick}>
              Connect wallet
            </Button>
            <Button className="h-11 min-w-[158px] border-white/15 bg-white/5 text-white hover:border-white/20 hover:bg-white/10" onClick={onVerifyClick} variant="outline">
              Verify human
            </Button>
            <Button className="h-11 min-w-[158px] border-cyan-400/20 bg-cyan-400/10 text-cyan-100 hover:border-cyan-400/30 hover:bg-cyan-400/15" onClick={onShopClick} variant="outline">
              Shop the drop
            </Button>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-3">
            <GlowingStat label="Drop size" value="100 packs" />
            <GlowingStat label="Per human" value="Max 5" />
            <GlowingStat label="Spotlight" value={selectedBooster.title} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function FeaturedDropPanel({
  blockedByPersonalLimit,
  demoState,
  humanVerified,
  maxSelectableQuantity,
  onBoosterChange,
  onPurchase,
  onQuantityChange,
  purchaseDisabledReason,
  purchaseInProgress,
  purchaseSuccess,
  purchasedByCurrentUser,
  selectedBooster,
  selectedQuantity,
  soldOut,
}: {
  blockedByPersonalLimit: boolean;
  demoState: TradingCardsDemoState;
  humanVerified: boolean;
  maxSelectableQuantity: number;
  onBoosterChange: (value: string) => void;
  onPurchase: () => void;
  onQuantityChange: (value: number) => void;
  purchaseDisabledReason?: string;
  purchaseInProgress: boolean;
  purchaseSuccess: PurchaseSuccessState | null;
  purchasedByCurrentUser: number;
  selectedBooster: (typeof tradingCardAssetMap.boosterOptions)[number];
  selectedQuantity: number;
  soldOut: boolean;
}) {
  const soldProgress = Math.min(
    100,
    Math.max(
      0,
      ((demoState.totalStock - demoState.stockRemaining) / demoState.totalStock) * 100,
    ),
  );

  return (
    <Card className="h-full overflow-hidden border-white/10 bg-slate-950/50 shadow-[0_34px_90px_rgba(2,6,23,0.5)] backdrop-blur-2xl">
      <CardContent className="flex h-full flex-col gap-3.5 p-3.5 sm:p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-sky-200">
              Featured drop
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Limited Collector Booster Pack
            </h2>
          </div>
          <div className="rounded-full border border-white/10 bg-white/5 p-3 text-sky-200">
            <ShoppingBag className="h-5 w-5" />
          </div>
        </div>

        <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[radial-gradient(circle_at_top,_rgba(125,211,252,0.16),_transparent_30%),linear-gradient(160deg,_rgba(15,23,42,0.88),_rgba(30,41,59,0.64))] p-3">
          <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-white/5 to-transparent" />
          <div className="relative grid gap-3 lg:grid-cols-[minmax(0,1fr)_180px] lg:items-end">
            <div className="flex items-center justify-center">
              <motion.div
                animate={{ y: [0, -4, 0] }}
                className="w-full max-w-[300px] xl:max-w-[320px]"
                transition={{ duration: 4.6, ease: "easeInOut", repeat: Infinity }}
              >
                <SmartAsset
                  alt={selectedBooster.title}
                  className="overflow-hidden rounded-[1.75rem] border border-white/10 bg-white/5 shadow-[0_30px_80px_rgba(0,0,0,0.35)]"
                  imageClassName="h-[280px] w-full object-contain p-4 xl:h-[320px]"
                  sources={selectedBooster.imageCandidates}
                >
                  <BoosterPackFallback />
                </SmartAsset>
              </motion.div>
            </div>

            <div className="space-y-3">
              <SmartAsset
                alt="All booster packs preview"
                className="overflow-hidden rounded-[1.4rem] border border-white/10 bg-white/5"
                imageClassName="h-[96px] w-full object-cover xl:h-[108px]"
                sources={tradingCardAssetMap.lineup}
              >
                <GalleryFallback rarity="Lineup" title="All boosters" />
              </SmartAsset>
              <div className="rounded-[1.4rem] border border-white/10 bg-white/5 p-3">
                <p className="text-xs font-semibold uppercase tracking-[0.26em] text-slate-400">
                  Selected variant
                </p>
                <p className="mt-2 text-xl font-semibold text-white">
                  {selectedBooster.title}
                </p>
                <p className="mt-1 text-sm leading-6 text-slate-300">
                  {selectedBooster.subtitle}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-3">
          <DropMetric label="Price" value={formatCurrency(demoState.pricePerPack)} />
          <DropMetric label="Live stock" value={`${demoState.stockRemaining} left`} />
          <DropMetric label="Cap" value={`${purchasedByCurrentUser}/${demoState.maxPerHuman}`} />
        </div>

        <div className="space-y-2.5 rounded-[1.75rem] border border-white/10 bg-white/5 p-3">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm font-medium text-slate-200">Variant select</p>
            <p className="text-sm text-slate-400">One special drop, four visual styles</p>
          </div>
          <div className="grid gap-2 xl:grid-cols-4">
            {tradingCardAssetMap.boosterOptions.map((option) => {
              const isSelected = option.id === selectedBooster.id;

              return (
                <button
                  className={cn(
                    "group overflow-hidden rounded-[1.25rem] border bg-slate-950/50 text-left transition",
                    isSelected
                      ? "border-sky-300/60 shadow-[0_20px_40px_rgba(56,189,248,0.16)]"
                      : "border-white/10 hover:border-white/20 hover:bg-white/10",
                  )}
                  key={option.id}
                  onClick={() => onBoosterChange(option.id)}
                  type="button"
                >
                  <div className={cn("h-1.5 w-full bg-gradient-to-r", option.accentClassName)} />
                  <div className="flex items-center gap-2.5 p-2.5 xl:flex-col xl:items-start xl:gap-2">
                    <SmartAsset
                      alt={option.title}
                      className="h-14 w-14 overflow-hidden rounded-2xl border border-white/10 bg-white/5 xl:h-10 xl:w-10"
                      imageClassName="h-full w-full object-contain p-1"
                      sources={option.imageCandidates}
                    >
                      <BoosterPackFallback />
                    </SmartAsset>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white">{option.title}</p>
                      <p className="mt-1 text-xs leading-5 text-slate-400 xl:hidden">{option.subtitle}</p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2.5 rounded-[1.75rem] border border-white/10 bg-[linear-gradient(180deg,_rgba(15,23,42,0.86),_rgba(15,23,42,0.58))] p-3">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm font-medium text-slate-200">Live stock</p>
            <p className="text-sm text-slate-400">
              {demoState.stockRemaining} of {demoState.totalStock}
            </p>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
            <motion.div
              animate={{ width: `${100 - soldProgress}%` }}
              className="h-full rounded-full bg-[linear-gradient(90deg,_#38bdf8,_#8b5cf6)]"
              initial={false}
              transition={{ duration: 0.25, ease: FAST_EASE }}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-[auto_1fr] lg:items-end">
            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-200">Quantity</p>
              <div className="flex items-center gap-2">
                <QuantityButton
                  disabled={selectedQuantity <= 1 || maxSelectableQuantity <= 0}
                  icon={Minus}
                  onClick={() => onQuantityChange(selectedQuantity - 1)}
                />
                <div className="min-w-[82px] rounded-full border border-white/10 bg-white/5 px-4 py-3 text-center text-2xl font-semibold text-white">
                  {maxSelectableQuantity > 0 ? selectedQuantity : 0}
                </div>
                <QuantityButton
                  disabled={maxSelectableQuantity <= 0 || selectedQuantity >= maxSelectableQuantity}
                  icon={Plus}
                  onClick={() => onQuantityChange(selectedQuantity + 1)}
                />
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-400">
                    Checkout total
                  </p>
                  <p className="mt-2 text-3xl font-semibold tracking-tight text-white">
                    {formatCurrency(selectedQuantity * demoState.pricePerPack)}
                  </p>
                </div>
                <div className="text-right text-sm text-slate-400">
                  {humanVerified
                    ? `You have ${Math.max(0, demoState.maxPerHuman - purchasedByCurrentUser)} packs left in your cap`
                    : "Verify once to unlock purchase"}
                </div>
              </div>

              <Button
                className="h-12 w-full bg-[linear-gradient(135deg,_#38bdf8,_#7c3aed)] shadow-[0_24px_50px_rgba(124,58,237,0.32)] hover:bg-[linear-gradient(135deg,_#38bdf8,_#7c3aed)]"
                disabled={Boolean(purchaseDisabledReason)}
                onClick={onPurchase}
              >
                {purchaseInProgress ? (
                  <>
                    <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                    Processing purchase
                  </>
                ) : soldOut ? (
                  "Sold out"
                ) : (
                  <>
                    Buy now
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        {purchaseSuccess ? (
          <Alert className="border-emerald-400/20 bg-emerald-400/10">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-300" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-emerald-200">Purchase confirmed</p>
                <p className="text-sm text-emerald-100">
                  {purchaseSuccess.quantity} {purchaseSuccess.boosterTitle} pack
                  {purchaseSuccess.quantity > 1 ? "s" : ""} reserved for{" "}
                  {formatCurrency(purchaseSuccess.totalPrice)}.
                </p>
              </div>
            </div>
          </Alert>
        ) : null}

        {purchaseDisabledReason ? (
          <Alert className="border-amber-400/20 bg-amber-400/10">
            <p className="text-sm text-amber-100">{purchaseDisabledReason}</p>
          </Alert>
        ) : null}

        {blockedByPersonalLimit ? (
          <Alert className="border-rose-400/20 bg-rose-400/10">
            <p className="text-sm text-rose-100">
              Purchase limit reached for this verified human.
            </p>
          </Alert>
        ) : null}
      </CardContent>
    </Card>
  );
}

function CommandPanel({
  blockedByPersonalLimit,
  connectingConnectorId,
  humanVerified,
  injectedConnectorReady,
  isPending,
  isWalletConnectConfigured,
  maxPerHuman,
  metaMaskConnectorReady,
  nextAction,
  onDisconnect,
  onResetDemo,
  onVerify,
  onWalletConnect,
  pageError,
  purchasedByCurrentUser,
  remainingPersonalLimit,
  soldOut,
  totalStockRemaining,
  verificationLevel,
  verificationStatus,
  verifiedAt,
  walletAddress,
  walletConnectConnectorReady,
  walletConnected,
  worldAction,
  worldAppId,
  worldEnvironment,
}: {
  blockedByPersonalLimit: boolean;
  connectingConnectorId?: string;
  humanVerified: boolean;
  injectedConnectorReady: boolean;
  isPending: boolean;
  isWalletConnectConfigured: boolean;
  maxPerHuman: number;
  metaMaskConnectorReady: boolean;
  nextAction: string;
  onDisconnect: () => void;
  onResetDemo: () => void;
  onVerify: (payload: WorldVerifyPayload) => Promise<void>;
  onWalletConnect: (connectorId: string) => Promise<void>;
  pageError?: string;
  purchasedByCurrentUser: number;
  remainingPersonalLimit: number;
  soldOut: boolean;
  totalStockRemaining: number;
  verificationLevel?: string;
  verificationStatus: VerificationStatus;
  verifiedAt?: string;
  walletAddress?: string;
  walletConnectConnectorReady: boolean;
  walletConnected: boolean;
  worldAction: string;
  worldAppId: string;
  worldEnvironment: "staging" | "production";
}) {
  return (
    <Card className="h-full border-white/10 bg-slate-950/52 shadow-[0_34px_90px_rgba(2,6,23,0.48)] backdrop-blur-2xl">
      <CardContent className="flex h-full flex-col gap-2.5 p-3.5 sm:p-3.5">
        <div className="space-y-2 rounded-[1.7rem] border border-white/10 bg-white/5 p-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-sky-200">
                Mission control
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">
                Access and live status
              </h2>
            </div>
            <div className="rounded-full border border-white/10 bg-white/5 p-3 text-sky-200">
              <ShieldCheck className="h-5 w-5" />
            </div>
          </div>

          <div className="grid gap-1.5">
            <CommandRow label="Wallet" value={walletConnected ? "Connected" : "Connect first"} />
            <CommandRow label="World ID" value={humanVerified ? "Verified" : "Locked"} />
            <CommandRow label="Bought" value={`${purchasedByCurrentUser}/${maxPerHuman}`} />
            <CommandRow
              label="Remaining cap"
              value={blockedByPersonalLimit ? "0 left" : `${remainingPersonalLimit} left`}
            />
            <CommandRow
              label="Stock"
              value={soldOut ? "Sold out" : `${totalStockRemaining} packs`}
            />
            <CommandRow label="Next" value={nextAction} />
          </div>
        </div>

        <div className="space-y-2 rounded-[1.7rem] border border-white/10 bg-white/5 p-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-white">Wallet access</p>
            {walletConnected && walletAddress ? (
              <p className="text-xs tracking-[0.18em] text-slate-400">
                {truncateWalletAddress(walletAddress)}
              </p>
            ) : null}
          </div>

          {walletConnected ? (
            <div className="rounded-[1.35rem] border border-sky-400/20 bg-[linear-gradient(135deg,_rgba(56,189,248,0.12),_rgba(124,58,237,0.14))] p-3 xl:flex xl:items-center xl:justify-between xl:gap-3">
              <div>
                <p className="text-sm font-semibold text-sky-100">Wallet session active</p>
                <p className="mt-1 text-sm text-slate-200 xl:hidden">
                  This wallet is ready for the limited-drop checkout.
                </p>
              </div>
              <Button className="mt-3 h-10 w-full border-white/10 bg-white/10 text-white hover:bg-white/15 xl:mt-0 xl:w-auto xl:px-4 xl:text-xs" onClick={onDisconnect} variant="outline">
                Disconnect wallet
              </Button>
            </div>
          ) : (
            <div className="grid gap-2.5">
              <CommandConnectButton
                disabled={!metaMaskConnectorReady || isPending || Boolean(connectingConnectorId)}
                isLoading={connectingConnectorId === "metaMaskSDK"}
                onClick={() => void onWalletConnect("metaMaskSDK")}
                title="Connect MetaMask"
              />
              <CommandConnectButton
                disabled={!injectedConnectorReady || isPending || Boolean(connectingConnectorId)}
                isLoading={connectingConnectorId === "injected"}
                onClick={() => void onWalletConnect("injected")}
                title="Use browser wallet"
              />
              {isWalletConnectConfigured ? (
                <CommandConnectButton
                  disabled={!walletConnectConnectorReady || isPending || Boolean(connectingConnectorId)}
                  isLoading={connectingConnectorId === "walletConnect"}
                  onClick={() => void onWalletConnect("walletConnect")}
                  title="Use WalletConnect"
                />
              ) : null}
            </div>
          )}
        </div>

        <div className="rounded-[1.7rem] border border-white/10 bg-[linear-gradient(180deg,_rgba(15,23,42,0.68),_rgba(15,23,42,0.52))] p-2">
          <div className="rounded-[1.45rem] border border-white/10 bg-slate-950/35 p-3">
            <WorldIdCard
              canVerify={walletConnected}
              compact
              embedded
              embeddedTone="dark"
              onVerify={onVerify}
              verificationStatus={verificationStatus}
              worldAction={worldAction}
              worldAppId={worldAppId}
              worldEnvironment={worldEnvironment}
            />
          </div>
        </div>

        {pageError ? (
          <Alert className="border-rose-400/20 bg-rose-400/10">
            <div className="flex items-start gap-3">
              <CircleAlert className="mt-0.5 h-5 w-5 text-rose-200" />
              <p className="text-sm text-rose-100">{pageError}</p>
            </div>
          </Alert>
        ) : null}

        <div className="grid gap-2 sm:grid-cols-2 xl:hidden">
          <SoftInfo label="Verification level" value={verificationLevel ?? "Awaiting proof"} />
          <SoftInfo label="Verified at" value={verifiedAt ? formatTimestamp(verifiedAt) : "Not yet"} />
        </div>

        <Button className="mt-auto h-10 w-full border-white/10 bg-white/8 text-white hover:bg-white/12 xl:h-9 xl:text-xs" onClick={onResetDemo} variant="outline">
          <RefreshCcw className="mr-2 h-4 w-4" />
          Reset demo state
        </Button>
      </CardContent>
    </Card>
  );
}

function FairAccessRibbon({
  items,
}: {
  items: Array<{ icon: typeof ShieldCheck; label: string }>;
}) {
  return (
    <motion.section
      animate={{ opacity: 1, y: 0 }}
      className="grid gap-2 sm:grid-cols-2 xl:hidden"
      initial={{ opacity: 0, y: 12 }}
      transition={{ ...SECTION_TRANSITION, delay: 0.12 }}
    >
      {items.map((item) => (
        <div
          className="flex items-center gap-3 rounded-[1.4rem] border border-white/10 bg-slate-950/45 px-4 py-3 backdrop-blur-2xl"
          key={item.label}
        >
          <div className="rounded-2xl border border-white/10 bg-white/5 p-2.5 text-sky-200">
            <item.icon className="h-4 w-4" />
          </div>
          <p className="text-sm font-medium text-slate-200">{item.label}</p>
        </div>
      ))}
    </motion.section>
  );
}

function VariantShowcase({
  onBoosterChange,
  selectedBoosterId,
}: {
  onBoosterChange: (value: string) => void;
  selectedBoosterId: string;
}) {
  return (
    <Card className="border-white/10 bg-slate-950/50 shadow-[0_30px_80px_rgba(2,6,23,0.42)] backdrop-blur-2xl">
      <CardContent className="space-y-4 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-sky-200">
              Mini collector gallery
            </p>
            <h3 className="mt-2 text-2xl font-semibold tracking-tight text-white">
              Four boosters. One protected drop.
            </h3>
          </div>
          <div className="rounded-full border border-white/10 bg-white/5 p-3 text-sky-200">
            <Package className="h-5 w-5" />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {tradingCardAssetMap.boosterOptions.map((option) => {
            const isSelected = option.id === selectedBoosterId;

            return (
              <button
                className={cn(
                  "group overflow-hidden rounded-[1.5rem] border bg-white/5 text-left backdrop-blur-xl transition",
                  isSelected
                    ? "border-sky-300/55 shadow-[0_26px_60px_rgba(56,189,248,0.14)]"
                    : "border-white/10 hover:border-white/20 hover:bg-white/8",
                )}
                key={option.id}
                onClick={() => onBoosterChange(option.id)}
                type="button"
              >
                <div className={cn("h-1.5 w-full bg-gradient-to-r", option.accentClassName)} />
                <SmartAsset
                  alt={option.title}
                  className="border-b border-white/10 bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.08),_transparent_35%)]"
                  imageClassName="h-[210px] w-full object-contain p-5 transition duration-300 group-hover:scale-[1.03]"
                  sources={option.imageCandidates}
                >
                  <BoosterPackFallback />
                </SmartAsset>
                <div className="space-y-2 p-4">
                  <p className="text-lg font-semibold text-white">{option.title}</p>
                  <p className="text-sm leading-6 text-slate-400">{option.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

function TrustPanel() {
  return (
    <Card className="h-full border-white/10 bg-slate-950/50 shadow-[0_30px_80px_rgba(2,6,23,0.42)] backdrop-blur-2xl">
      <CardContent className="flex h-full flex-col gap-4 p-5 sm:p-6">
        <SmartAsset
          alt="All booster packs"
          className="overflow-hidden rounded-[1.7rem] border border-white/10 bg-white/5"
          imageClassName="h-[210px] w-full object-cover"
          sources={tradingCardAssetMap.lineup}
        >
          <GalleryFallback rarity="Lineup" title="All boosters" />
        </SmartAsset>

        <div className="space-y-3">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-fuchsia-400/20 bg-fuchsia-400/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.24em] text-fuchsia-100">
            <Bot className="h-3.5 w-3.5" />
            Fair access
          </div>
          <h3 className="text-2xl font-semibold tracking-tight text-white">
            Bots ruin limited drops. This flow keeps the chance human.
          </h3>
          <p className="text-sm leading-7 text-slate-300">
            World ID gates the purchase button, the cap stays per verified human,
            and live stock remains visible the whole time. Short, clear, demo-ready.
          </p>
        </div>

        <div className="grid gap-2">
          <SoftInfo label="Verified humans only" value="Required before checkout" />
          <SoftInfo label="Live stock" value="Always visible during the drop" />
          <SoftInfo label="Personal limit" value="Max 5 packs per verified human" />
        </div>
      </CardContent>
    </Card>
  );
}

function GlassStatus({
  label,
  tone,
}: {
  label: string;
  tone: "neutral" | "success" | "warning";
}) {
  return (
    <div
      className={cn(
        "rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em]",
        tone === "success"
          ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-100"
          : tone === "warning"
            ? "border-amber-400/20 bg-amber-400/10 text-amber-100"
            : "border-sky-400/20 bg-sky-400/10 text-sky-100",
      )}
    >
      {label}
    </div>
  );
}

function GlowingStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[1.45rem] border border-white/10 bg-white/5 p-4 backdrop-blur-xl">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">
        {label}
      </p>
      <p className="mt-2 text-lg font-semibold text-white">{value}</p>
    </div>
  );
}

function DropMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[1.45rem] border border-white/10 bg-white/5 p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">
        {label}
      </p>
      <p className="mt-2 text-xl font-semibold text-white">{value}</p>
    </div>
  );
}

function CommandRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-[1.2rem] border border-white/10 bg-slate-950/40 px-4 py-3">
      <p className="text-sm text-slate-400">{label}</p>
      <p className="text-sm font-semibold text-white">{value}</p>
    </div>
  );
}

function CommandConnectButton({
  disabled,
  isLoading,
  onClick,
  title,
}: {
  disabled: boolean;
  isLoading: boolean;
  onClick: () => void;
  title: string;
}) {
  return (
    <button
      className="flex items-center justify-between rounded-[1.2rem] border border-white/10 bg-slate-950/45 px-4 py-3 text-left transition hover:border-white/20 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
      disabled={disabled}
      onClick={onClick}
      type="button"
    >
      <div className="flex items-center gap-3">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-3 text-sky-200">
          <Wallet className="h-4 w-4" />
        </div>
        <div>
          <p className="text-sm font-semibold text-white">{title}</p>
          <p className="text-xs text-slate-400">Open a purchase-ready wallet session</p>
        </div>
      </div>
      {isLoading ? (
        <LoaderCircle className="h-4 w-4 animate-spin text-sky-200" />
      ) : (
        <ArrowRight className="h-4 w-4 text-slate-500" />
      )}
    </button>
  );
}

function SoftInfo({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[1.2rem] border border-white/10 bg-white/5 p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">
        {label}
      </p>
      <p className="mt-2 text-sm leading-6 text-white">{value}</p>
    </div>
  );
}

function HeroStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[1.5rem] border border-slate-200 bg-slate-50/80 p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
        {label}
      </p>
      <p className="mt-2 text-lg font-semibold text-slate-950">{value}</p>
    </div>
  );
}

function HeaderStatus({
  label,
  tone,
}: {
  label: string;
  tone: "neutral" | "success" | "warning";
}) {
  return (
    <div
      className={cn(
        "rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em]",
        tone === "success"
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : tone === "warning"
            ? "border-amber-200 bg-amber-50 text-amber-700"
            : "border-blue-200 bg-blue-50 text-blue-700",
      )}
    >
      {label}
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[1.5rem] border border-slate-200 bg-white p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
        {label}
      </p>
      <p className="mt-2 text-xl font-semibold text-slate-950">{value}</p>
    </div>
  );
}

function ConnectorTile({
  description,
  icon: Icon,
  label,
  tone,
}: {
  description: string;
  icon: typeof Wallet;
  label: string;
  tone: "neutral" | "success" | "warning";
}) {
  return (
    <div
      className={cn(
        "rounded-[1.5rem] border p-4",
        tone === "success"
          ? "border-emerald-200 bg-emerald-50/80"
          : tone === "warning"
            ? "border-amber-200 bg-amber-50/80"
            : "border-slate-200 bg-slate-50/80",
      )}
    >
      <div className="flex items-center gap-3">
        <div className="rounded-2xl border border-white/80 bg-white p-3 shadow-sm">
          <Icon className="h-5 w-5 text-slate-700" />
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-950">{label}</p>
          <p className="text-sm text-slate-600">{description}</p>
        </div>
      </div>
    </div>
  );
}

function ConnectButton({
  disabled,
  isLoading,
  onClick,
  title,
}: {
  disabled: boolean;
  isLoading: boolean;
  onClick: () => void;
  title: string;
}) {
  return (
    <button
      className="flex items-center justify-between rounded-[1.4rem] border border-slate-200 bg-white px-4 py-4 text-left shadow-sm transition hover:border-blue-200 hover:bg-blue-50/70 disabled:cursor-not-allowed disabled:opacity-60"
      disabled={disabled}
      onClick={onClick}
      type="button"
    >
      <div className="flex items-center gap-3">
        <div className="rounded-2xl border border-blue-100 bg-blue-50 p-3 text-blue-600">
          <Wallet className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-950">{title}</p>
          <p className="text-sm text-slate-600">Open a wallet session for checkout.</p>
        </div>
      </div>
      {isLoading ? (
        <LoaderCircle className="h-5 w-5 animate-spin text-blue-600" />
      ) : (
        <ArrowRight className="h-5 w-5 text-slate-400" />
      )}
    </button>
  );
}

function QuantityButton({
  disabled,
  icon: Icon,
  onClick,
}: {
  disabled: boolean;
  icon: typeof Plus;
  onClick: () => void;
}) {
  return (
    <button
      className="rounded-full border border-slate-200 bg-white p-3 text-slate-700 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40"
      disabled={disabled}
      onClick={onClick}
      type="button"
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}

function StatusRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-[1.25rem] border border-white/10 bg-white/5 px-4 py-3">
      <p className="text-sm text-slate-300">{label}</p>
      <p className="text-sm font-semibold text-white">{value}</p>
    </div>
  );
}

function ExplainerRow({
  icon: Icon,
  text,
  title,
}: {
  icon: typeof ShieldCheck;
  text: string;
  title: string;
}) {
  return (
    <div className="rounded-[1.4rem] border border-slate-200 bg-slate-50/80 p-4">
      <div className="flex items-start gap-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-3 text-slate-700 shadow-sm">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-950">{title}</p>
          <p className="mt-1 text-sm leading-7 text-slate-600">{text}</p>
        </div>
      </div>
    </div>
  );
}

function InlineHint({
  icon: Icon,
  text,
}: {
  icon: typeof Wallet;
  text: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-[1.4rem] border border-slate-200 bg-white p-4">
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-slate-600">
        <Icon className="h-5 w-5" />
      </div>
      <p className="text-sm text-slate-600">{text}</p>
    </div>
  );
}

function SmartAsset({
  alt,
  children,
  className,
  imageClassName,
  sources,
}: {
  alt: string;
  children: ReactNode;
  className?: string;
  imageClassName?: string;
  sources: readonly string[];
}) {
  const sourceKey = sources.join("|");
  const [sourceIndex, setSourceIndex] = useState(0);

  useEffect(() => {
    setSourceIndex(0);
  }, [sourceKey]);

  const source = sources[sourceIndex];

  if (!source) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div className={className}>
      <img
        alt={alt}
        className={cn("h-full w-full", imageClassName)}
        decoding="async"
        loading="lazy"
        onError={() => setSourceIndex((current) => current + 1)}
        src={source}
      />
    </div>
  );
}

function HeroFallbackVisual() {
  return (
    <div className="relative flex h-full min-h-[220px] items-end overflow-hidden bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.16),_transparent_42%),linear-gradient(135deg,_rgba(15,23,42,0.9),_rgba(37,99,235,0.55),_rgba(249,115,22,0.55))] p-6">
      <div className="absolute left-6 top-6 rounded-full border border-white/20 bg-white/10 p-3 text-white">
        <ImageOff className="h-5 w-5" />
      </div>
      <div className="relative z-10 max-w-sm rounded-[1.5rem] border border-white/15 bg-white/10 p-5 backdrop-blur-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-blue-100">
          Asset placeholder
        </p>
        <p className="mt-3 text-2xl font-semibold text-white">
          Drop a real collector photo into `tradingcardassets` to replace this hero.
        </p>
      </div>
    </div>
  );
}

function BoosterPackFallback() {
  return (
    <div className="relative flex h-full flex-col justify-between overflow-hidden p-6 text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.18),_transparent_34%),radial-gradient(circle_at_bottom_left,_rgba(255,255,255,0.08),_transparent_25%)]" />
      <div className="relative z-10 flex items-center justify-between">
        <Badge className="border-white/20 bg-white/10 text-white" variant="neutral">
          Demo pack art
        </Badge>
        <div className="rounded-full border border-white/20 bg-white/10 p-3">
          <ShoppingBag className="h-5 w-5" />
        </div>
      </div>
      <div className="relative z-10 space-y-3">
        <p className="text-sm font-semibold uppercase tracking-[0.28em] text-blue-100">
          Limited collector release
        </p>
        <p className="text-4xl font-semibold tracking-tight">Booster pack</p>
        <p className="max-w-xs text-sm leading-7 text-blue-100">
          Replace this placeholder with your own pack artwork from `public/tradingcardassets`.
        </p>
      </div>
    </div>
  );
}

function GalleryFallback({ rarity, title }: { rarity: string; title: string }) {
  return (
    <div className="flex h-full flex-col justify-between bg-[linear-gradient(160deg,_#0f172a,_#1d4ed8_62%,_#f8fafc_100%)] p-5 text-white">
      <div className="flex items-center justify-between gap-4">
        <Badge className="border-white/15 bg-white/10 text-white" variant="neutral">
          {rarity}
        </Badge>
        <div className="rounded-full border border-white/20 bg-white/10 p-3">
          <Sparkles className="h-4 w-4" />
        </div>
      </div>
      <div>
        <p className="text-sm uppercase tracking-[0.28em] text-blue-100">Placeholder art</p>
        <p className="mt-3 text-3xl font-semibold">{title}</p>
      </div>
    </div>
  );
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
  }).format(value);
}

function formatTimestamp(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("de-DE", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function truncateWalletAddress(value?: string) {
  if (!value) {
    return "Not connected";
  }

  if (value.length <= 12) {
    return value;
  }

  return `${value.slice(0, 6)}...${value.slice(-4)}`;
}

function getNextAction(input: {
  blockedByPersonalLimit: boolean;
  humanVerified: boolean;
  soldOut: boolean;
  walletConnected: boolean;
}) {
  if (input.soldOut) {
    return "Wait for the next drop";
  }

  if (!input.walletConnected) {
    return "Connect wallet";
  }

  if (!input.humanVerified) {
    return "Verify human";
  }

  if (input.blockedByPersonalLimit) {
    return "Personal cap reached";
  }

  return "Buy packs";
}

function getPurchaseDisabledReason(input: {
  blockedByPersonalLimit: boolean;
  humanVerified: boolean;
  maxSelectableQuantity: number;
  purchaseInProgress: boolean;
  selectedQuantity: number;
  soldOut: boolean;
  walletConnected: boolean;
}) {
  if (input.purchaseInProgress) {
    return "A purchase is already in progress.";
  }

  if (input.soldOut) {
    return "This limited drop is sold out.";
  }

  if (!input.walletConnected) {
    return "Connect a wallet before buying packs.";
  }

  if (!input.humanVerified) {
    return "Verify with World ID to unlock the purchase flow.";
  }

  if (input.blockedByPersonalLimit) {
    return "Purchase limit reached for this verified human.";
  }

  if (input.maxSelectableQuantity <= 0) {
    return "No packs are available for this account right now.";
  }

  if (input.selectedQuantity < 1 || input.selectedQuantity > input.maxSelectableQuantity) {
    return "Choose a valid quantity inside the fair-access range.";
  }

  return undefined;
}

function getWalletConnectionMessage(error: unknown, connectorId: string) {
  if (error instanceof Error) {
    const normalizedMessage = error.message.toLowerCase();

    if (normalizedMessage.includes("user rejected")) {
      return "Wallet connection was cancelled.";
    }

    if (normalizedMessage.includes("no wallet")) {
      return connectorId === "walletConnect"
        ? "WalletConnect could not find a wallet session."
        : "No compatible wallet extension was detected.";
    }

    return error.message;
  }

  return "Wallet connection failed. Please try again.";
}
