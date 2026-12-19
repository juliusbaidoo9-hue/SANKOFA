export interface TrackLesson {
  id: string;
  title: string;
  duration: string;
  framework: string;
  summary: string;
  actionStep: string;
  completed: boolean;
}

export interface LearnTrack {
  id: string;
  title: string;
  subtitle: string;
  disclaimer?: string;
  lessons: TrackLesson[];
}

export const INITIAL_LEARN_TRACKS: LearnTrack[] = [
  {
    id: "strategy",
    title: "Strategy",
    subtitle: "SWOT, Porter's Five Forces, competitive advantage",
    lessons: [
      {
        id: "st-1",
        title: "What makes customers pick you twice",
        duration: "2 min",
        framework: "Competitive Advantage",
        summary:
          "Competing on lowest price alone traps SMEs in a race to the bottom. Real advantage comes from speed, reliability, location, or supplier access competitors cannot copy overnight.",
        actionStep: "Write down one reason your best 5 customers buy from you instead of a cheaper rival.",
        completed: true,
      },
      {
        id: "st-2",
        title: "Porter's Five Forces for a local shop",
        duration: "2 min",
        framework: "Porter's Five Forces",
        summary:
          "Before entering a busy market, check five pressures: rival shops, supplier power, buyer power, cheaper substitutes, and how easily someone can open next door.",
        actionStep: "Identify which single force squeezes your profit most this month.",
        completed: true,
      },
      {
        id: "st-3",
        title: "Finding uncontested demand (Blue Ocean)",
        duration: "2 min",
        framework: "Blue Ocean Strategy",
        summary:
          "Instead of fighting 20 identical stalls on the same street, bundle convenience—like pre-cut ingredients, WhatsApp pre-orders, or evening delivery for busy office workers.",
        actionStep: "List one frustration customers accept as 'normal' in your industry that you can remove.",
        completed: false,
      },
      {
        id: "st-4",
        title: "When to say no to a new product line",
        duration: "2 min",
        framework: "Strategic Focus",
        summary:
          "Every extra product splits your cash, shelf space, and staff attention. Focus on the 20% of items generating 80% of reliable profit first.",
        actionStep: "Spot your 2 slowest-moving items and pause restocking them for 30 days.",
        completed: false,
      },
    ],
  },
  {
    id: "finance",
    title: "Finance & Investment",
    subtitle: "Cash flow, profit vs cash, pricing, T-bills",
    disclaimer: "Educational content, not financial advice.",
    lessons: [
      {
        id: "fn-1",
        title: "Why profitable businesses still run out of cash",
        duration: "2 min",
        framework: "Profit vs Cash Flow",
        summary:
          "Selling on 45-day credit looks great in your notebook, but if rent and suppliers are due in 14 days, you have a cash gap—not a profit problem.",
        actionStep: "Track cash-in and cash-out every Friday on one simple sheet.",
        completed: true,
      },
      {
        id: "fn-2",
        title: "Pricing for inflation without losing regulars",
        duration: "2 min",
        framework: "Contribution Margin",
        summary:
          "When input costs rise, review unit margin immediately. Pair small transparent price adjustments with value bundles so regulars still feel treated fairly.",
        actionStep: "Recalculate the exact unit cost of your #1 seller using today's supplier prices.",
        completed: false,
      },
      {
        id: "fn-3",
        title: "How 91-day & 182-day T-bills work",
        duration: "2 min",
        framework: "Treasury Bills",
        summary:
          "Treasury bills are short-term government securities sold at a discount. Businesses often park idle reserve cash in short maturities rather than leaving it unearning.",
        actionStep: "Compare your bank's current reserve interest against published Bank of Ghana T-bill rates.",
        completed: false,
      },
    ],
  },
  {
    id: "marketing",
    title: "Marketing",
    subtitle: "4Ps, positioning, WhatsApp retention, service",
    lessons: [
      {
        id: "mk-1",
        title: "Turning one-time buyers into WhatsApp regulars",
        duration: "2 min",
        framework: "Customer Retention",
        summary:
          "Acquiring a new customer costs far more than keeping an existing one. A simple weekly stock alert on WhatsApp Broadcast keeps you top of mind without ad spend.",
        actionStep: "Ask 10 happy buyers this week if they want your weekly restock update.",
        completed: false,
      },
      {
        id: "mk-2",
        title: "The 4Ps in plain language",
        duration: "2 min",
        framework: "Marketing Mix (4Ps)",
        summary:
          "Product, Price, Place, and Promotion must match each other. Premium packaging fails if the pickup experience feels chaotic.",
        actionStep: "Audit one weak link across your 4Ps and fix it this week.",
        completed: false,
      },
    ],
  },
  {
    id: "operations",
    title: "Operations",
    subtitle: "Inventory, cost control, repeatable processes",
    lessons: [
      {
        id: "op-1",
        title: "Simple reorder points so you never stock out",
        duration: "2 min",
        framework: "Inventory Reorder Point",
        summary:
          "Calculate how many units you sell per day times supplier delivery days, plus a small safety buffer. When stock hits that number, reorder automatically.",
        actionStep: "Set a written reorder number for your top 3 fast-moving items.",
        completed: false,
      },
    ],
  },
];

export interface SimulatorChoice {
  id: string;
  label: string;
  cashDelta: number;
  customersDelta: number;
  moraleDelta: number;
  outcome: string;
  framework: string;
}

export interface SimulatorTurn {
  month: number;
  title: string;
  situation: string;
  choices: SimulatorChoice[];
}

export const CHOP_BAR_SIMULATOR_TURNS: SimulatorTurn[] = [
  {
    month: 1,
    title: "Launching your Osu Chop Bar",
    situation:
      "You have GHC 15,000 saved. A prime roadside stall wants GHC 9,000 upfront for 6 months' rent, while a clean side-street spot costs GHC 4,000 upfront.",
    choices: [
      {
        id: "prime",
        label: "Pay GHC 9,000 for the prime roadside stall",
        cashDelta: -9000,
        customersDelta: 25,
        moraleDelta: 5,
        outcome:
          "Walk-in traffic is strong, but your cash buffer dropped fast—any equipment repair could squeeze you.",
        framework: "Fixed Cost Risk & Cash Runway",
      },
      {
        id: "side",
        label: "Take the GHC 4,000 side-street spot + office delivery",
        cashDelta: -4000,
        customersDelta: 15,
        moraleDelta: 10,
        outcome:
          "Smart lean start! You kept GHC 11,000 in working capital and won steady weekday lunch orders from nearby offices.",
        framework: "Lean Startup & Capital Preservation",
      },
      {
        id: "loan",
        label: "Take a GHC 10,000 bank loan at 32% to renovate big",
        cashDelta: -2000,
        customersDelta: 18,
        moraleDelta: -5,
        outcome:
          "The shop looks flashy, but monthly interest repayments eat into your lunch margins from Day 1.",
        framework: "Debt Service Coverage",
      },
    ],
  },
  {
    month: 2,
    title: "Cooking oil & charcoal spike 20%",
    situation:
      "Market prices jump overnight. Your daily lunch plate currently sells at GHC 45 with a GHC 12 margin. How do you respond?",
    choices: [
      {
        id: "bulk",
        label: "Pool a bulk order with two nearby kitchens for 12% off",
        cashDelta: 2400,
        customersDelta: 10,
        moraleDelta: 8,
        outcome:
          "Cooperative bulk buying protected your margin without shocking loyal office customers.",
        framework: "Economies of Scale (Purchasing)",
      },
      {
        id: "shrink",
        label: "Cut meat portions quietly to keep price at GHC 45",
        cashDelta: 600,
        customersDelta: -18,
        moraleDelta: -10,
        outcome:
          "Regulars noticed immediately and started walking to a competitor down the street.",
        framework: "Brand Trust & Perceived Value",
      },
      {
        id: "menu",
        label: "Introduce a GHC 55 combo with fresh sobolo + keep base plate",
        cashDelta: 3100,
        customersDelta: 14,
        moraleDelta: 10,
        outcome:
          "High-margin drink combos lifted average order value while keeping budget buyers happy.",
        framework: "Price Tiering & Product Mix",
      },
    ],
  },
];

export interface GuessBusinessRound {
  id: string;
  clues: string[];
  options: string[];
  answer: string;
  takeaway: string;
}

export const GUESS_BUSINESS_ROUNDS: GuessBusinessRound[] = [
  {
    id: "g1",
    clues: [
      "Started in 1977 in Kano with a small commodity trading loan from an uncle.",
      "Switched from importing goods to owning refineries, cement plants, and its own truck fleet.",
      "Now operates Africa's largest cement and sugar manufacturing empire.",
    ],
    options: ["Dangote Group", "Bakhresa Group", "Olam Agri"],
    answer: "Dangote Group",
    takeaway: "Import substitution + vertical integration turned a trading firm into an industrial giant.",
  },
  {
    id: "g2",
    clues: [
      "Founded in Ghana in 1989 in a garage in Nungua with a single flagship drink.",
      "Used scientific R&D with CSRPM (Mampong) to standardize traditional herbal recipes.",
      "Became one of West Africa's largest beverage exporters with Alomo Bitters.",
    ],
    options: ["Kasapreko", "Guinness Ghana", "Blue Skies"],
    answer: "Kasapreko",
    takeaway: "Standardizing local heritage products with modern quality control unlocks export scale.",
  },
];

export interface LeaderboardEntry {
  rank: number;
  name: string;
  city: string;
  xp: number;
  isYou?: boolean;
}

export const WEEKLY_LEADERBOARD: LeaderboardEntry[] = [
  { rank: 1, name: "Kwame B.", city: "Accra", xp: 640 },
  { rank: 2, name: "Abena O.", city: "Kumasi", xp: 590 },
  { rank: 3, name: "Ama Mensah (You)", city: "Accra", xp: 515, isYou: true },
  { rank: 4, name: "Yaw M.", city: "Takoradi", xp: 470 },
  { rank: 5, name: "Efua D.", city: "Accra", xp: 430 },
];
