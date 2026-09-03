export const CATEGORIES = [
  "All",
  "FX & Charts",
  "Crypto & Web3",
  "DeFi & Alpha",
  "Finance & Wealth",
  "Motivation & Mindset"
];

export const DEVICE_TYPES = [
  "All",
  "iPhone/Android",
  "iPad/Tablet",
  "Mac/PC",
  "Complete Ecosystem Bundle"
];

export const ASSET_TYPES = [
  "All",
  "Wallpapers",
  "Themes"
];

export const PRODUCTS = [
  {
    id: "jtg-fx-bull-suite",
    title: "Bull Market FX Trader Suite",
    tagline: "High-frequency candlestick aesthetics & dark terminal minimalism for forex traders.",
    category: "FX & Charts",
    productType: "Theme",
    deviceType: "Complete Ecosystem Bundle",
    priceNGN: 4500,
    priceUSD: 5.80,
    originalPriceNGN: 7000,
    rating: 4.9,
    reviewsCount: 142,
    downloads: 1280,
    isFeatured: true,
    isBundle: true,
    badgeText: "Best Seller",
    itemCount: "24 Wallpapers + 64 Custom Icons + 8 Lockscreen Widgets",
    includedAssets: [
      "12 Ultra-HD 4K Mobile Wallpapers (OLED Dark & Emerald Green)",
      "12 Ultra-HD 8K Desktop & Ultrawide Wallpapers (3840x2160 & 5120x1440)",
      "64 Custom Hand-crafted FX Currency & Trading App Icons",
      "8 Custom iOS/Android Lock Screen & Home Screen Widgets",
      "MetaTrader 4/5 & TradingView Accent Color Match Palette",
      "Complete Step-by-Step Setup Video & PDF Guide"
    ],
    deviceBadge: "Mobile + Desktop + Tablet",
    previews: [
      {
        url: "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=1200&q=80",
        type: "iPhone Mockup",
        title: "Forex Candlestick Mobile Setup"
      },
      {
        url: "https://images.unsplash.com/photo-1642543492481-44e81e3914a7?auto=format&fit=crop&w=1200&q=80",
        type: "MacBook Mockup",
        title: "TradingView 4K Desktop Layout"
      },
      {
        url: "https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&w=1200&q=80",
        type: "iPad Mockup",
        title: "iPad Pro Order Book Display"
      }
    ],
    downloadSize: "142 MB (ZIP Bundle)",
    fileFormat: "PNG, SVG, iOS Shortcut File (.shortcut), Wallpapers (4K/8K)",
    downloadUrl: "https://jtgthemes.com/downloads/bundles/jtg-fx-bull-suite-v2.zip"
  },
  {
    id: "jtg-crypto-cyber-satoshi",
    title: "Satoshi Cyber Crypto Bundle",
    tagline: "Futuristic Web3 cyber grid themes with neon ledger accents for crypto degens.",
    category: "Crypto & Web3",
    productType: "Theme",
    deviceType: "iPhone/Android",
    priceNGN: 3200,
    priceUSD: 4.10,
    originalPriceNGN: 4800,
    rating: 4.85,
    reviewsCount: 98,
    downloads: 940,
    isFeatured: true,
    isBundle: false,
    badgeText: "Featured",
    itemCount: "16 Wallpapers + 48 Icons + 4 Lock Widgets",
    includedAssets: [
      "10 Cyberpunk BTC/ETH OLED Mobile Wallpapers",
      "6 Abstract Ledger Matrix Lock Screens",
      "48 Custom Crypto Wallet & Exchange App Icons (TrustWallet, Binance, Metamask, Phantom)",
      "4 Custom iOS/Android Price Tracker Widgets",
      "Dark Mode Cyber Theme Configuration Guide"
    ],
    deviceBadge: "iPhone / Android",
    previews: [
      {
        url: "https://images.unsplash.com/photo-1639762681485-074b7f938ba0?auto=format&fit=crop&w=1200&q=80",
        type: "iPhone Mockup",
        title: "Satoshi Cyber Home Screen"
      },
      {
        url: "https://images.unsplash.com/photo-1621416894569-0f39ed31d247?auto=format&fit=crop&w=1200&q=80",
        type: "Android Mockup",
        title: "Neon Crypto Lock Screen"
      }
    ],
    downloadSize: "88 MB (ZIP Bundle)",
    fileFormat: "PNG, SVG, Android Icon Pack (.apk link + standalone)",
    downloadUrl: "https://jtgthemes.com/downloads/bundles/jtg-crypto-satoshi-v1.zip"
  },
  {
    id: "jtg-defi-alpha-terminal",
    title: "DeFi Alpha Terminal Wallpapers",
    tagline: "Bloomberg Terminal inspired dark minimalism with emerald yields & liquidity indicators.",
    category: "DeFi & Alpha",
    productType: "Wallpaper",
    deviceType: "Mac/PC",
    priceNGN: 3800,
    priceUSD: 4.90,
    originalPriceNGN: 5500,
    rating: 4.92,
    reviewsCount: 115,
    downloads: 810,
    isFeatured: false,
    isBundle: false,
    badgeText: "Popular Wallpaper",
    itemCount: "14 Wallpapers + 32 Terminal Folders",
    includedAssets: [
      "8 Ultrawide 5120x1440 Dual-Monitor Wallpapers",
      "6 Single 4K Monitor Bloomberg-Style Wallpapers",
      "32 Custom Desktop System & Folder Icons (macOS & Windows)",
      "Terminal Prompt Color Presets (iTerm2, Windows Terminal, Warp)",
      "Quick Install Script for macOS & Windows"
    ],
    deviceBadge: "Mac / PC",
    previews: [
      {
        url: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80",
        type: "MacBook Mockup",
        title: "DeFi Alpha Desktop Monitor Layout"
      },
      {
        url: "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1200&q=80",
        type: "Dual Monitor Mockup",
        title: "Ultrawide Terminal Setup"
      }
    ],
    downloadSize: "110 MB (ZIP Bundle)",
    fileFormat: "PNG, ICNS, ICO, Terminal Themes",
    downloadUrl: "https://jtgthemes.com/downloads/bundles/jtg-defi-alpha-v1.zip"
  },
  {
    id: "jtg-finance-wealth-exec",
    title: "Wall Street Wealth Executive",
    tagline: "Matte obsidian, brushed gold accents & executive wealth aesthetics for high earners.",
    category: "Finance & Wealth",
    productType: "Theme",
    deviceType: "Complete Ecosystem Bundle",
    priceNGN: 5500,
    priceUSD: 7.10,
    originalPriceNGN: 8000,
    rating: 4.97,
    reviewsCount: 210,
    downloads: 1650,
    isFeatured: true,
    isBundle: true,
    badgeText: "Executive Bundle",
    itemCount: "30 Wallpapers + 80 Luxury Icons + 12 Custom Widgets",
    includedAssets: [
      "15 Matte Black & Brushed Amber Gold Mobile Wallpapers",
      "15 Ultrawide & 4K Desktop Luxury Executive Wallpapers",
      "80 Handcrafted Premium Banking, Investment & Productivity Icons",
      "12 Custom Calendar & Wealth Tracker Lock Screen Widgets",
      "Matching Apple Watch / WearOS Watch Faces",
      "VIP Private Telegram Setup Support Access"
    ],
    deviceBadge: "All Devices (Complete Suite)",
    previews: [
      {
        url: "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1200&q=80",
        type: "iPhone Mockup",
        title: "Executive Obsidian Mobile Home Screen"
      },
      {
        url: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80",
        type: "MacBook Mockup",
        title: "Gold Accent Desktop Workspace"
      },
      {
        url: "https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=1200&q=80",
        type: "iPad Mockup",
        title: "iPad Executive Planner Display"
      }
    ],
    downloadSize: "195 MB (ZIP Bundle)",
    fileFormat: "PNG, SVG, iOS Shortcut, macOS Dynamic Wallpapers (.heic)",
    downloadUrl: "https://jtgthemes.com/downloads/bundles/jtg-wealth-executive-v3.zip"
  },
  {
    id: "jtg-mindset-hustle-matrix",
    title: "Mindset & Hustle Matrix Wallpapers",
    tagline: "Disciplined obsidian quotes, focus grids & minimalist habit tracking wallpapers.",
    category: "Motivation & Mindset",
    productType: "Wallpaper",
    deviceType: "iPhone/Android",
    priceNGN: 2500,
    priceUSD: 3.20,
    originalPriceNGN: 3800,
    rating: 4.78,
    reviewsCount: 76,
    downloads: 720,
    isFeatured: false,
    isBundle: false,
    badgeText: "Wallpaper Pack",
    itemCount: "18 Wallpapers + 40 Minimalist Icons",
    includedAssets: [
      "12 OLED Deep Slate Motivational Quote Mobile Wallpapers",
      "6 Focus Grid Minimalist Lock Screen Wallpapers",
      "40 Stealth Black App Icons",
      "iOS Shortcuts Configuration Presets",
      "Focus Mode Wallpaper Automation Setup Guide"
    ],
    deviceBadge: "iPhone / Android / iPad",
    previews: [
      {
        url: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80",
        type: "iPhone Mockup",
        title: "Focus Matrix OLED Screen"
      },
      {
        url: "https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1200&q=80",
        type: "iPad Mockup",
        title: "Minimalist Focus Mode iPad"
      }
    ],
    downloadSize: "65 MB (ZIP Bundle)",
    fileFormat: "PNG, SVG, iOS Shortcuts",
    downloadUrl: "https://jtgthemes.com/downloads/bundles/jtg-mindset-matrix-v1.zip"
  },
  {
    id: "jtg-oled-candlestick-wallpapers",
    title: "OLED Candlestick 8K Wallpapers",
    tagline: "Pure ultra-dark OLED trading floor candlestick chart wallpapers in 4K & 8K.",
    category: "FX & Charts",
    productType: "Wallpaper",
    deviceType: "Mac/PC",
    priceNGN: 2200,
    priceUSD: 2.80,
    originalPriceNGN: 3500,
    rating: 4.94,
    reviewsCount: 88,
    downloads: 1120,
    isFeatured: true,
    isBundle: false,
    badgeText: "8K Wallpaper",
    itemCount: "16 8K & 4K OLED Candlestick Wallpapers",
    includedAssets: [
      "8 8K Ultra-Wide Desktop Wallpapers (7680x4320 & 5120x1440)",
      "8 4K Vertical OLED Mobile Wallpapers for iPhone & Android",
      "High-contrast institutional order block colorways",
      "Instant 1-Click ZIP Delivery"
    ],
    deviceBadge: "Mobile + Desktop",
    previews: [
      {
        url: "https://images.unsplash.com/photo-1642543492481-44e81e3914a7?auto=format&fit=crop&w=1200&q=80",
        type: "MacBook Mockup",
        title: "8K Candlestick Chart Display"
      },
      {
        url: "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=1200&q=80",
        type: "iPhone Mockup",
        title: "OLED Candlestick Mobile Wallpaper"
      }
    ],
    downloadSize: "75 MB (ZIP Bundle)",
    fileFormat: "PNG (8K & 4K UHD)",
    downloadUrl: "https://jtgthemes.com/downloads/bundles/jtg-oled-candlestick-8k.zip"
  },
  {
    id: "jtg-ultimate-trader-ecosystem",
    title: "Ultimate Trader Ecosystem Bundle",
    tagline: "The master collection: All signature suites combined into one ultimate multi-device setup.",
    category: "FX & Charts",
    productType: "Theme",
    deviceType: "Complete Ecosystem Bundle",
    priceNGN: 9800,
    priceUSD: 12.60,
    originalPriceNGN: 18000,
    rating: 5.0,
    reviewsCount: 340,
    downloads: 2450,
    isFeatured: true,
    isBundle: true,
    badgeText: "Mega Bundle (Save 60%)",
    itemCount: "100+ Wallpapers + 250+ Icons + 25 Widgets + All Presets",
    includedAssets: [
      "Includes ALL products: Bull FX, Satoshi Cyber, DeFi Alpha, Wealth Executive & Mindset Matrix",
      "100+ Ultra HD Wallpapers for iPhone, Android, iPad, Mac & Windows (4K & 8K)",
      "250+ Custom Handcrafted App Icons & Folder Icons",
      "25 Custom Lock Screen & Home Screen Interactive Widgets",
      "Lifetime Free Access to Future Theme Updates & Addons",
      "1-on-1 Discord VIP Concierge Setup Assistance"
    ],
    deviceBadge: "All Devices (Master Pass)",
    previews: [
      {
        url: "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=1200&q=80",
        type: "Ecosystem View",
        title: "FX & Candlestick Suite"
      },
      {
        url: "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1200&q=80",
        type: "Ecosystem View",
        title: "Obsidian Wealth Suite"
      },
      {
        url: "https://images.unsplash.com/photo-1639762681485-074b7f938ba0?auto=format&fit=crop&w=1200&q=80",
        type: "Ecosystem View",
        title: "Satoshi Cyber Suite"
      }
    ],
    downloadSize: "680 MB (Master ZIP Package)",
    fileFormat: "PNG, SVG, ICNS, ICO, iOS Shortcuts, HEIC Dynamic",
    downloadUrl: "https://jtgthemes.com/downloads/bundles/jtg-ultimate-trader-master.zip"
  }
];
