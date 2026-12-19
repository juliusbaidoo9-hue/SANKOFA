import type { ImageSourcePropType } from "react-native";

import amaMensahAvatar from "../../assets/feed/ama_mensah_avatar.jpg";
import ghanaWarehouse from "../../assets/feed/ghana_entrepreneur_warehouse.jpg";
import savedBakery from "../../assets/feed/saved_story_bakery.jpg";
import savedMarket from "../../assets/feed/saved_story_market.jpg";
import savedMomo from "../../assets/feed/saved_story_momo.jpg";

export type FeedChannel = "Business" | "Finance" | "For You";

export interface VideoStoryItem {
  id: string;
  kind: "video";
  channel: FeedChannel[];
  tag: string;
  duration: string;
  title: string;
  framework: string;
  caption: string;
  image: ImageSourcePropType;
  videoUrl?: string;
  likes: number;
  comments: number;
  saves: number;
  shares: number;
  progress: number;
}

export interface DilemmaOption {
  id: string;
  label: string;
  isBest: boolean;
  explanation: string;
}

export interface CanvasStyle {
  backgroundColor: string;
  textColor: string;
  fontStyle: "sans" | "bold" | "mono" | "serif";
}

export interface DilemmaItem {
  id: string;
  kind: "dilemma";
  channel: FeedChannel[];
  tag: string;
  xpReward: number;
  prompt: string;
  framework: string;
  options: DilemmaOption[];
  canvasStyle?: CanvasStyle;
  likes: number;
  comments: number;
  saves: number;
  shares: number;
}

export interface DailyPulseItem {
  id: string;
  kind: "pulse";
  channel: FeedChannel[];
  tag: string;
  headline: string;
  bullets: string[];
  takeawayTitle: string;
  takeawayBody: string;
  source: string;
  publishedAgo: string;
  canvasStyle?: CanvasStyle;
  likes: number;
  comments: number;
  saves: number;
  shares: number;
}

export type FeedItem = VideoStoryItem | DilemmaItem | DailyPulseItem;

export const INITIAL_FEED_ITEMS: FeedItem[] = [
  {
    id: "story-dangote-sugar",
    kind: "video",
    channel: ["For You", "Business"],
    tag: "STORY · 2 MIN",
    duration: "2:15",
    title: "How Dangote built a sugar empire from scratch",
    framework: "Framework: Vertical Integration",
    caption: '"Instead of importing refined sugar, own the cane, the mill, and the trucks."',
    image: ghanaWarehouse,
    likes: 1420,
    comments: 96,
    saves: 312,
    shares: 84,
    progress: 0.34,
  },
  {
    id: "dilemma-flour-prices",
    kind: "dilemma",
    channel: ["For You", "Business"],
    tag: "WHAT WOULD YOU DO? · +15 XP",
    xpReward: 15,
    prompt:
      "Your top supplier just raised flour prices by 25% overnight. Your margins are razor thin. What's your first move?",
    framework: "Supplier Leverage & Dual-Sourcing",
    options: [
      {
        id: "a",
        label: "Raise your retail bread prices by 25% immediately",
        isBest: false,
        explanation:
          "Passing a sudden 25% hike directly to price-sensitive customers risks losing daily foot traffic to nearby bakeries.",
      },
      {
        id: "b",
        label: "Split the order across two local mills to negotiate",
        isBest: true,
        explanation:
          "Dual-sourcing removes single-supplier lock-in and protects your margin while giving you leverage to lock in 30-day pricing.",
      },
      {
        id: "c",
        label: "Switch to cheaper imported flour and absorb the risk",
        isBest: false,
        explanation:
          "Imported flour exposes you to FX swings and port delays, which can wipe out short-term savings.",
      },
    ],
    likes: 942,
    comments: 128,
    saves: 418,
    shares: 67,
  },
  {
    id: "pulse-bog-rate",
    kind: "pulse",
    channel: ["For You", "Finance"],
    tag: "DAILY PULSE · 1 MIN READ",
    headline: "Cedi holds steady as Bank of Ghana keeps policy rate at 27%",
    bullets: [
      "Commercial loan rates stay between 30% and 34%, keeping short-term inventory borrowing expensive for growing SMEs.",
      "Steadier FX reserves reduce sudden import cost spikes for packaging, cooking oil, and spare parts.",
      "Treasury bill yields near 25% mean supplier trade credit remains cheaper than taking a bank overdraft.",
    ],
    takeawayTitle: "What this means for your business",
    takeawayBody:
      "Lock in 60-day supplier pricing while exchange rates are calm, and fund restocks from cashflow rather than new debt.",
    source: "Bank of Ghana",
    publishedAgo: "2h ago",
    likes: 615,
    comments: 44,
    saves: 289,
    shares: 112,
  },
  {
    id: "story-makola-inventory",
    kind: "video",
    channel: ["For You", "Business"],
    tag: "STORY · 90 SEC",
    duration: "1:32",
    title: "Why Makola's fastest wholesalers never hold slow stock",
    framework: "Framework: Cash Conversion Cycle",
    caption: '"Profit on paper means nothing if your cash is sitting in dusty cartons."',
    image: savedMarket,
    likes: 1180,
    comments: 73,
    saves: 504,
    shares: 139,
    progress: 0.52,
  },
  {
    id: "dilemma-momo-float",
    kind: "dilemma",
    channel: ["For You", "Finance"],
    tag: "WHAT WOULD YOU DO? · +15 XP",
    xpReward: 15,
    prompt:
      "A loyal corporate buyer wants 45-day credit on a GHC 35,000 order, but your rent is due in 20 days. How do you respond?",
    framework: "Working Capital & Cash Timing",
    options: [
      {
        id: "a",
        label: "Accept 45 days so you don't lose the big order",
        isBest: false,
        explanation:
          "A profitable order can still break a business if cash arrives after rent and payroll are due.",
      },
      {
        id: "b",
        label: "Ask for 50% upfront deposit and 50% on delivery",
        isBest: true,
        explanation:
          "Milestone deposits fund your direct costs immediately and protect your rent without turning away a good client.",
      },
      {
        id: "c",
        label: "Decline the order completely until they pay cash",
        isBest: false,
        explanation:
          "Hard refusal leaves money on the table when structured payment terms can satisfy both sides.",
      },
    ],
    likes: 804,
    comments: 91,
    saves: 360,
    shares: 52,
  },
];

export interface SavedGridItem {
  id: string;
  label: string;
  badge: string;
  image?: ImageSourcePropType;
  bgColor?: string;
}

export const MOCK_PROFILE = {
  name: "Ama Mensah",
  level: "Builder",
  handle: "@amamensah",
  industry: "Retail",
  city: "Accra",
  bio: "Growing a retail distribution business in Ghana.",
  worlds: ["Business", "Finance"],
  avatar: amaMensahAvatar,
  stats: {
    xp: 1540,
    streak: 12,
    completed: 38,
  },
  savedItems: [
    { id: "s1", label: "Dangote sugar mill", badge: "▶ 2:15", image: ghanaWarehouse },
    { id: "s2", label: "Bakery cost control", badge: "▶ 1:48", image: savedBakery },
    { id: "s3", label: "Cedi holds steady at 27% policy rate", badge: "PULSE", bgColor: "#14213D" },
    { id: "s4", label: "Makola inventory turn", badge: "▶ 1:32", image: savedMarket },
    { id: "s5", label: "Supplier raised flour prices 25%", badge: "DILEMMA", bgColor: "#1D2C4D" },
    { id: "s6", label: "Mobile money float", badge: "▶ 2:04", image: savedMomo },
  ] satisfies SavedGridItem[],
};

export const INITIAL_RECENT_SEARCHES = [
  "pricing strategy",
  "Bank of Ghana policy rate",
  "Dangote sugar story",
  "cash flow vs profit",
];

export const TRENDING_TOPICS = [
  { id: "t1", title: "How to price during inflation", hot: true, subtitle: "Trending" },
  { id: "t2", title: "Supplier credit vs bank loans", hot: true, subtitle: "Trending" },
  { id: "t3", title: "Porter's Five Forces", hot: false },
  { id: "t4", title: "T-bills explained for SMEs", hot: false },
  { id: "t5", title: "Inventory turnover for retail", hot: false },
  { id: "t6", title: "Managing mobile money float", hot: false },
];

export const SCENARIO_CATEGORIES = [
  "Pricing",
  "Cash Flow",
  "Staff",
  "Suppliers",
  "Growth",
] as const;

export interface FeedComment {
  id: string;
  author: string;
  initials: string;
  badge?: string;
  timeAgo: string;
  text: string;
  likes: number;
  liked?: boolean;
}

export const INITIAL_COMMENTS: Record<string, FeedComment[]> = {
  "story-dangote-sugar": [
    {
      id: "c1",
      author: "Kwame Boateng",
      initials: "KB",
      badge: "Operator",
      timeAgo: "2h",
      text: "Owning distribution trucks in West Africa is half the moat. Transport delays kill small margins faster than raw material costs.",
      likes: 48,
    },
    {
      id: "c2",
      author: "Abena Osei",
      initials: "AO",
      badge: "Verified Expert",
      timeAgo: "1h",
      text: "Even for an SME, vertical integration can start small—like buying directly from farmgate cooperatives instead of two middlemen.",
      likes: 31,
    },
    {
      id: "c3",
      author: "Owner #4821",
      initials: "O4",
      timeAgo: "34m",
      text: "This is literally what saved my poultry feed shop in Kumasi last year.",
      likes: 12,
    },
  ],
  "dilemma-flour-prices": [
    {
      id: "c4",
      author: "Yaw Mensah",
      initials: "YM",
      badge: "Builder",
      timeAgo: "3h",
      text: "Dual-sourcing saved our bakery. Once our main mill saw we split 40% to a second supplier, they froze our price for 60 days.",
      likes: 27,
    },
    {
      id: "c5",
      author: "Efua Darko",
      initials: "ED",
      timeAgo: "52m",
      text: "We also shrank our loaf weight by 5% temporarily while negotiating instead of jumping the shelf price overnight.",
      likes: 19,
    },
  ],
  "pulse-bog-rate": [
    {
      id: "c6",
      author: "Kofi Asante",
      initials: "KA",
      badge: "Finance",
      timeAgo: "1h",
      text: "Spot on. At 32% commercial interest, supplier trade credit is way smarter than touching a bank overdraft for stock.",
      likes: 22,
    },
  ],
};

export function formatCount(count: number): string {
  if (count >= 1000) {
    return `${(count / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  }
  return String(count);
}
