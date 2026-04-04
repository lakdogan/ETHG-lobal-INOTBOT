// Place optional assets under `public/tradingcardassets`.
// Update these candidate file names if your real files use different names.
export const tradingCardAssetMap = {
  background: ["/tradingcardassets/background.png"],
  hero: [
    "/tradingcardassets/happychild.png",
    "/tradingcardassets/background.png",
    "/tradingcardassets/allboosterpacks.png",
    "/tradingcardassets/happy-child-booster-packs.jpg",
    "/tradingcardassets/happy-child-booster-packs.jpeg",
    "/tradingcardassets/happy-child-booster-packs.png",
    "/tradingcardassets/hero-child.jpg",
  ],
  logo: [
    "/tradingcardassets/logo.png",
    "/tradingcardassets/webshop-logo.png",
    "/tradingcardassets/shop-logo.png",
    "/tradingcardassets/logo.svg",
  ],
  lineup: [
    "/tradingcardassets/allboosterpacks.png",
    "/tradingcardassets/background.png",
  ],
  boosterOptions: [
    {
      accentClassName: "from-sky-500 to-blue-700",
      id: "blue",
      imageCandidates: ["/tradingcardassets/bluebooster.png"],
      subtitle: "Clean pull odds and cold-toned foil energy",
      title: "Blue booster",
    },
    {
      accentClassName: "from-emerald-400 to-green-700",
      id: "green",
      imageCandidates: ["/tradingcardassets/greenbooster.png"],
      subtitle: "Fresh collector look with chase-card momentum",
      title: "Green booster",
    },
    {
      accentClassName: "from-orange-400 to-amber-600",
      id: "orange",
      imageCandidates: ["/tradingcardassets/orangebooster.png"],
      subtitle: "Warm drop-night styling for the headline release",
      title: "Orange booster",
    },
    {
      accentClassName: "from-violet-500 to-fuchsia-700",
      id: "purple",
      imageCandidates: ["/tradingcardassets/purplebooster.png"],
      subtitle: "Premium late-drop variant with bold shelf presence",
      title: "Purple booster",
    },
  ],
  gallery: [
    {
      imageCandidates: [
        "/tradingcardassets/allboosterpacks.png",
        "/tradingcardassets/background.png",
      ],
      rarity: "Full lineup",
      title: "All booster packs",
    },
    {
      imageCandidates: [
        "/tradingcardassets/greenbooster.png",
        "/tradingcardassets/background.png",
      ],
      rarity: "Emerald chase pack",
      title: "Green collector series",
    },
    {
      imageCandidates: [
        "/tradingcardassets/orangebooster.png",
        "/tradingcardassets/purplebooster.png",
      ],
      rarity: "Drop night variant",
      title: "Orange collector series",
    },
  ],
} as const;
