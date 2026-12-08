/**
 * Starter cards for local development and the first staging build.
 * All wording is original. Stories use fictional, clearly illustrative people.
 * Replace or extend through the Admin CMS once it ships; do not treat these as
 * editorially approved launch content.
 */

export type SeedCardType =
  "DAILY_PULSE" | "SKILL_BITE" | "FRAMEWORK" | "QUIZ" | "DILEMMA" | "STORY_TRAILER";

export interface SeedQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface SeedCard {
  key: string;
  type: SeedCardType;
  title: string;
  body: Record<string, unknown>;
  worlds: ("BUSINESS" | "INVESTMENT_BANKING")[];
  industries?: (
    "FOOD_HOSPITALITY" | "RETAIL" | "SERVICES" | "MANUFACTURING" | "AGRICULTURE" | "TECH" | "OTHER"
  )[];
  estimatedSeconds: number;
  disclaimer?: string;
  isEvergreen?: boolean;
  isFirstWin?: boolean;
  /** Hours before "now" the card was published, so ordering is stable. */
  hoursAgo: number;
  questions?: SeedQuestion[];
}

const FINANCE_DISCLAIMER =
  "For education only. This is not financial advice. Check current rates and terms with a licensed institution before you invest.";

export const seedCards: SeedCard[] = [
  {
    key: "first-win-chop-bar",
    type: "STORY_TRAILER",
    title: "The chop bar that was busy but broke",
    body: {
      hook: "Every bench was full. So why was there never money left on Friday?",
      text: "Esi (a fictional owner) ran a chop bar near a busy lorry station. Customers loved her waakye, and the queue never stopped. But she mixed the day's sales with household money in one purse. When she finally wrote down what each plate really cost her, she found her best-selling dish was making almost nothing.",
    },
    worlds: ["BUSINESS"],
    estimatedSeconds: 30,
    isFirstWin: true,
    isEvergreen: true,
    hoursAgo: 1,
    questions: [
      {
        prompt: "What was Esi's first real problem?",
        options: [
          "She did not have enough customers",
          "She could not see what each plate cost her",
          "Her prices were too high",
        ],
        correctIndex: 1,
        explanation:
          "Busy is not the same as profitable. Until she knew her cost per plate, she could not tell which dishes made money.",
      },
    ],
  },
  {
    key: "skill-separate-money",
    type: "SKILL_BITE",
    title: "Pay yourself a salary",
    body: {
      slides: [
        {
          heading: "One purse, two lives",
          text: "When business money and home money live together, you cannot tell if the business is growing or just feeding the house.",
        },
        {
          heading: "Give the business its own account",
          text: "A separate mobile money wallet or bank account is enough to start. Every sale goes in. Every business cost comes out of it.",
        },
        {
          heading: "Pay yourself on purpose",
          text: "Pick a fixed amount you take home each week. It is your salary. Anything left stays in the business.",
        },
        {
          heading: "Now you can see the truth",
          text: "After a month, the business balance tells you if you are really making money.",
        },
      ],
      tryThisToday:
        "Open a second mobile money wallet for the business and move today's sales into it.",
    },
    worlds: ["BUSINESS"],
    estimatedSeconds: 90,
    isEvergreen: true,
    hoursAgo: 2,
  },
  {
    key: "quiz-gross-margin",
    type: "QUIZ",
    title: "Quick check: margin",
    body: {
      intro: "You sell a bag of rice for GH₵ 120. It cost you GH₵ 90 to buy and bring to the shop.",
    },
    worlds: ["BUSINESS"],
    estimatedSeconds: 30,
    hoursAgo: 3,
    questions: [
      {
        prompt: "What is your gross margin on one bag?",
        options: ["GH₵ 30 (25%)", "GH₵ 30 (33%)", "GH₵ 90 (75%)", "GH₵ 120 (100%)"],
        correctIndex: 0,
        explanation:
          "Gross profit is 120 − 90 = GH₵ 30. Margin is profit divided by the selling price: 30 ÷ 120 = 25%. Dividing by cost (33%) gives markup, not margin.",
      },
    ],
  },
  {
    key: "framework-cash-cycle",
    type: "FRAMEWORK",
    title: "The cash cycle",
    body: {
      name: "Buy → Sell → Collect",
      steps: [
        { label: "Buy", text: "Cash leaves when you pay suppliers for stock or materials." },
        { label: "Sell", text: "A sale happens, but on credit the cash has not arrived yet." },
        { label: "Collect", text: "Cash only comes back when the customer actually pays." },
        {
          label: "Shorten it",
          text: "Every day you cut between Buy and Collect frees cash to grow.",
        },
      ],
      example:
        "A tailor who takes a 50% deposit before buying fabric shortens her cash cycle and never funds a customer's order from her own pocket.",
    },
    worlds: ["BUSINESS"],
    estimatedSeconds: 60,
    isEvergreen: true,
    hoursAgo: 4,
  },
  {
    key: "dilemma-credit-customer",
    type: "DILEMMA",
    title: "What would you do? A regular wants credit",
    body: {
      scenario:
        "A loyal customer who buys every week asks to take GH₵ 800 of goods on credit and pay 'next month'. Last time, they paid three weeks late.",
      choices: [
        {
          text: "Say yes. They are loyal.",
          reveal:
            "Loyalty matters, but you are now lending money with no terms. If they pay late again, your own suppliers wait.",
        },
        {
          text: "Offer part now, part on delivery of the next order",
          reveal:
            "Good balance. You keep the customer and limit how much of your cash is tied up at any time.",
        },
        {
          text: "Refuse all credit",
          reveal:
            "Safe for cash, but you may lose a good customer to a competitor who offers simple terms.",
        },
      ],
      frameworkTakeaway:
        "Credit is a loan from your cash cycle. Set a limit, a date, and a deposit before you say yes.",
    },
    worlds: ["BUSINESS"],
    industries: ["RETAIL", "FOOD_HOSPITALITY", "MANUFACTURING", "AGRICULTURE", "OTHER"],
    estimatedSeconds: 60,
    hoursAgo: 5,
  },
  {
    key: "pulse-record-keeping",
    type: "DAILY_PULSE",
    title: "Daily Pulse",
    body: {
      headline: "Your phone already keeps half your books",
      text: "Every mobile money payment leaves a dated record. Exporting or screenshotting your statement each week gives you a free sales log you can hand to a lender or accountant.",
      whyItMatters:
        "Lenders want proof of steady income. Clean records make that conversation much easier.",
    },
    worlds: ["BUSINESS"],
    estimatedSeconds: 30,
    hoursAgo: 6,
  },
  {
    key: "skill-pricing",
    type: "SKILL_BITE",
    title: "Price for profit, not for fear",
    body: {
      slides: [
        {
          heading: "Start from cost",
          text: "Add up everything one unit costs: materials, transport, packaging, and a share of rent and power.",
        },
        {
          heading: "Add your margin",
          text: "Decide what you need to earn on each unit to cover your salary and grow.",
        },
        {
          heading: "Check the market",
          text: "Look at what customers pay elsewhere. If you are much cheaper, you may be leaving money on the table.",
        },
        {
          heading: "Sell the difference",
          text: "If you charge more, give a reason: speed, quality, delivery, or trust.",
        },
      ],
      tryThisToday: "Work out the full cost of your best-selling product on paper.",
    },
    worlds: ["BUSINESS"],
    estimatedSeconds: 90,
    hoursAgo: 7,
  },
  {
    key: "quiz-cash-vs-profit",
    type: "QUIZ",
    title: "Quick check: cash or profit?",
    body: {},
    worlds: ["BUSINESS"],
    estimatedSeconds: 30,
    isEvergreen: true,
    hoursAgo: 8,
    questions: [
      {
        prompt: "A business can be profitable and still run out of cash. Why?",
        options: [
          "Because profit is calculated wrongly",
          "Because customers owe it money it has not collected yet",
          "It cannot happen",
        ],
        correctIndex: 1,
        explanation:
          "Profit counts sales when they happen. Cash only arrives when customers pay. Too much credit can starve a profitable business of cash.",
      },
    ],
  },
  {
    key: "framework-tbills",
    type: "FRAMEWORK",
    title: "How a treasury bill works",
    body: {
      name: "Lend → Wait → Collect",
      steps: [
        {
          label: "Lend",
          text: "You lend money to the government for a fixed period, such as 91 or 182 days.",
        },
        { label: "Discount", text: "You usually pay less than the face value up front." },
        {
          label: "Collect",
          text: "At maturity you receive the full face value. The difference is your return.",
        },
      ],
      example:
        "Businesses sometimes park cash they will need in a few months in short-term bills instead of leaving it idle.",
    },
    worlds: ["INVESTMENT_BANKING"],
    estimatedSeconds: 60,
    disclaimer: FINANCE_DISCLAIMER,
    isEvergreen: true,
    hoursAgo: 9,
  },
  {
    key: "quiz-interest",
    type: "QUIZ",
    title: "Quick check: interest",
    body: {},
    worlds: ["INVESTMENT_BANKING"],
    estimatedSeconds: 30,
    disclaimer: FINANCE_DISCLAIMER,
    hoursAgo: 10,
    questions: [
      {
        prompt: "Which usually carries more risk for the same expected return?",
        options: ["A government treasury bill", "A loan to a friend's new business"],
        correctIndex: 1,
        explanation:
          "A new business can fail and has no track record, so the chance of not being repaid is higher than with a government bill.",
      },
    ],
  },
  {
    key: "dilemma-supplier",
    type: "DILEMMA",
    title: "What would you do? Your supplier raises prices",
    body: {
      scenario:
        "Your main supplier raises prices by 15%. A new supplier is cheaper, but you have never worked with them.",
      choices: [
        {
          text: "Switch everything to the new supplier",
          reveal: "You save money but bet the whole business on someone you have not tested.",
        },
        {
          text: "Test the new supplier with a small order",
          reveal:
            "Smart. You learn their quality and reliability while keeping your main supply steady.",
        },
        {
          text: "Accept the increase and raise your own prices",
          reveal:
            "Sometimes right, but check your customers will accept it, and ask the old supplier for better terms first.",
        },
      ],
      frameworkTakeaway: "Never depend on a single supplier. Test, then shift volume gradually.",
    },
    worlds: ["BUSINESS"],
    estimatedSeconds: 60,
    isEvergreen: true,
    hoursAgo: 11,
  },
  {
    key: "skill-repeat-customers",
    type: "SKILL_BITE",
    title: "Keep the customers you have",
    body: {
      slides: [
        {
          heading: "Old customers are cheaper",
          text: "Winning a new customer takes time and money. Someone who already trusts you buys faster.",
        },
        {
          heading: "Remember them",
          text: "Save numbers on WhatsApp with a note: what they bought and when.",
        },
        {
          heading: "Reach out first",
          text: "A short message when new stock arrives brings people back without any ad spend.",
        },
      ],
      tryThisToday: "Message five past customers about something new you have.",
    },
    worlds: ["BUSINESS"],
    industries: ["RETAIL", "SERVICES", "FOOD_HOSPITALITY"],
    estimatedSeconds: 75,
    hoursAgo: 12,
  },
];
