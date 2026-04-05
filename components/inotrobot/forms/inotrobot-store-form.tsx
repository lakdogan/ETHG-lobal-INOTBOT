"use client";

import { useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import type { InotrobotStoreInput } from "@/types/inotrobot/simulator";

const defaultStoreInput: InotrobotStoreInput = {
  acceptedAssets: ["USDC", "ETH"],
  campaignMode: "sale",
  displayName: "",
  limitPerWallet: "1",
  productName: "",
  productUrlPath: "/product",
  saleType: "limited",
  shopUrl: "",
  stock: "100",
  tokenPrice: "0.01",
  tokenSymbol: "USDC",
  username: "",
  wallet: "",
};

export function InotrobotStoreForm({
  description,
  initialValue,
  onCancel,
  onSubmit,
  submitLabel,
  title,
}: {
  description: string;
  initialValue?: Partial<InotrobotStoreInput>;
  onCancel: () => void;
  onSubmit: (input: InotrobotStoreInput) => Promise<void> | void;
  submitLabel: string;
  title: string;
}) {
  const [formState, setFormState] = useState<InotrobotStoreInput>({
    ...defaultStoreInput,
    ...initialValue,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setFormState({
      ...defaultStoreInput,
      ...initialValue,
    });
  }, [initialValue]);

  const showSaleType = formState.campaignMode === "sale";
  const showLimitFields =
    formState.campaignMode === "giveaway" || formState.saleType === "limited";
  const normalizedShopUrl = formState.shopUrl.replace(/\/+$/, "");
  const normalizedProductPath = formState.productUrlPath.startsWith("/")
    ? formState.productUrlPath
    : `/${formState.productUrlPath}`;
  const productUrlPreview =
    normalizedShopUrl && normalizedProductPath
      ? `${normalizedShopUrl}${normalizedProductPath}`
      : "https://merchant.example.com/product-path";

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
      <Card className="inotrobot-card rounded-[1.8rem] border border-slate-200/70 bg-white/80 shadow-[0_20px_70px_rgba(15,23,42,0.08)] dark:border-white/10 dark:bg-slate-950/70">
        <CardContent className="space-y-6 p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.26em] text-sky-600 dark:text-cyan-300">
              Store form
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 dark:text-white">
              {title}
            </h2>
            <p className="inotrobot-muted mt-2 text-sm leading-6 text-slate-500 dark:text-slate-300">
              {description}
            </p>
          </div>

          <form
            className="grid gap-4 md:grid-cols-2"
            onSubmit={async (event) => {
              event.preventDefault();
              setIsSubmitting(true);

              try {
                await onSubmit(formState);
              } finally {
                setIsSubmitting(false);
              }
            }}
          >
            <Field
              label="Display Name"
              onChange={(value) =>
                setFormState((current) => ({ ...current, displayName: value }))
              }
              placeholder="BOT flagship"
              value={formState.displayName}
            />
            <Field
              label="Username"
              onChange={(value) =>
                setFormState((current) => ({ ...current, username: value }))
              }
              placeholder="flagship-cashier"
              value={formState.username}
            />
            <Field
              label="Wallet"
              onChange={(value) => setFormState((current) => ({ ...current, wallet: value }))}
              placeholder="0x..."
              value={formState.wallet}
            />
            <Field
              label="Shop URL"
              onChange={(value) =>
                setFormState((current) => ({ ...current, shopUrl: value }))
              }
              placeholder="https://shop.example.com"
              value={formState.shopUrl}
            />
            <Field
              label="Product Name"
              onChange={(value) =>
                setFormState((current) => ({ ...current, productName: value }))
              }
              placeholder="Annual plan"
              value={formState.productName}
            />
            <Field
              label="Product URL extension"
              onChange={(value) =>
                setFormState((current) => ({ ...current, productUrlPath: value }))
              }
              placeholder="/annual-plan"
              value={formState.productUrlPath}
            />

            <div className="space-y-2">
              <Label htmlFor="campaign-mode">Choose Option</Label>
              <Select
                id="campaign-mode"
                onChange={(event) =>
                  setFormState((current) => ({
                    ...current,
                    campaignMode: event.target.value as InotrobotStoreInput["campaignMode"],
                    saleType:
                      event.target.value === "giveaway"
                        ? "limited"
                        : current.saleType,
                    tokenPrice:
                      event.target.value === "giveaway"
                        ? ""
                        : current.tokenPrice || defaultStoreInput.tokenPrice,
                  }))
                }
                value={formState.campaignMode}
              >
                <option value="sale">Sale</option>
                <option value="giveaway">Giveaway</option>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="sale-type">Sale Type</Label>
              <Select
                disabled={!showSaleType}
                id="sale-type"
                onChange={(event) =>
                  setFormState((current) => ({
                    ...current,
                    saleType: event.target.value as InotrobotStoreInput["saleType"],
                    limitPerWallet:
                      event.target.value === "permanent"
                        ? ""
                        : current.limitPerWallet || defaultStoreInput.limitPerWallet,
                    stock:
                      event.target.value === "permanent"
                        ? ""
                        : current.stock || defaultStoreInput.stock,
                  }))
                }
                value={showSaleType ? formState.saleType : "limited"}
              >
                <option value="limited">Limited Sale</option>
                <option value="permanent">Permanent Sale</option>
              </Select>
            </div>

            {formState.campaignMode === "sale" ? (
              <>
                <Field
                  label="Enter Price"
                  onChange={(value) =>
                    setFormState((current) => ({ ...current, tokenPrice: value }))
                  }
                  placeholder="49.00"
                  value={formState.tokenPrice}
                />
                <Field
                  label="Token Symbol"
                  onChange={(value) =>
                    setFormState((current) => ({ ...current, tokenSymbol: value }))
                  }
                  placeholder="USDC"
                  value={formState.tokenSymbol}
                />
              </>
            ) : null}

            {showLimitFields ? (
              <>
                <Field
                  label={
                    formState.campaignMode === "giveaway"
                      ? "Enter Claim Limit"
                      : "Enter Purchase Limit"
                  }
                  onChange={(value) =>
                    setFormState((current) => ({ ...current, limitPerWallet: value }))
                  }
                  placeholder="1"
                  value={formState.limitPerWallet}
                />
                <Field
                  label="Enter Stock"
                  onChange={(value) =>
                    setFormState((current) => ({ ...current, stock: value }))
                  }
                  placeholder="100"
                  value={formState.stock}
                />
              </>
            ) : null}

            <div className="space-y-2 md:col-span-2">
              <Label>Accepted assets</Label>
              <div className="flex flex-wrap gap-2 rounded-[1.35rem] border border-slate-200/80 bg-slate-50/75 p-3 dark:border-white/10 dark:bg-white/5">
                {["USDC", "ETH", "DAI"].map((asset) => {
                  const selected = formState.acceptedAssets.includes(asset);

                  return (
                    <button
                      className={`rounded-full border px-3 py-2 text-xs font-semibold uppercase tracking-[0.2em] transition ${
                        selected
                          ? "border-cyan-400/30 bg-cyan-500/10 text-cyan-700 dark:text-cyan-200"
                          : "border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-slate-950/80 dark:text-slate-300"
                      }`}
                      key={asset}
                      onClick={() =>
                        setFormState((current) => ({
                          ...current,
                          acceptedAssets: current.acceptedAssets.includes(asset)
                            ? current.acceptedAssets.filter((currentAsset) => currentAsset !== asset)
                            : [...current.acceptedAssets, asset],
                        }))
                      }
                      type="button"
                    >
                      {asset}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="md:col-span-2 rounded-[1.4rem] border border-slate-200/70 bg-slate-50/80 p-4 dark:border-white/10 dark:bg-white/5">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-sky-600 dark:text-cyan-300">
                Product URL preview
              </p>
              <p className="mt-2 text-sm font-medium text-slate-900 dark:text-slate-100">
                {productUrlPreview}
              </p>
              <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-300">
                The UML&apos;s `product_url` is handled here as the path extension only. The
                final URL is composed from the main shop URL plus the extension above.
              </p>
            </div>

            <div className="md:col-span-2 flex flex-wrap items-center gap-3">
              <Button className="h-11" disabled={isSubmitting} type="submit">
                {isSubmitting ? "Saving..." : submitLabel}
              </Button>
              <Button
                className="h-11"
                disabled={isSubmitting}
                onClick={onCancel}
                type="button"
                variant="outline"
              >
                Cancel
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="inotrobot-card rounded-[1.8rem] border border-slate-200/70 bg-white/80 shadow-[0_20px_70px_rgba(15,23,42,0.08)] dark:border-white/10 dark:bg-slate-950/70">
        <CardContent className="space-y-4 p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.26em] text-sky-600 dark:text-cyan-300">
              UML validation
            </p>
            <h3 className="mt-2 text-lg font-semibold tracking-tight text-slate-950 dark:text-white">
              Retry input conditions
            </h3>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="warning">Display Name already taken</Badge>
            <Badge variant="warning">Username already taken</Badge>
            <Badge variant="warning">Shopurl already taken</Badge>
          </div>
          <p className="inotrobot-muted text-sm leading-6 text-slate-500 dark:text-slate-300">
            Entering an existing value, or the exact text <span className="font-semibold">already taken</span>,
            will trigger the UML retry path.
          </p>
          <div className="space-y-2 rounded-[1.35rem] border border-slate-200/70 bg-slate-50/80 p-4 dark:border-white/10 dark:bg-white/5">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-sky-600 dark:text-cyan-300">
              Offer logic
            </p>
            <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">
              Sale products unlock a pay action after World ID. Giveaway products unlock
              claim only. Limited modes also enforce stock and per-wallet limits from the
              dashboard backend.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Field({
  label,
  onChange,
  placeholder,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  placeholder: string;
  value: string;
}) {
  const id = label.toLowerCase().replace(/[^a-z0-9]+/g, "-");

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        value={value}
      />
    </div>
  );
}
