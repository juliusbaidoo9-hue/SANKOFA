import type { BusinessStage, Industry, TeamSize, World } from "@sankofa/contracts";

/** Answer options shared by onboarding and Me > Settings. */

export const WORLDS: { value: World; label: string; note: string }[] = [
  { value: "BUSINESS", label: "Business", note: "Run and grow your business" },
  {
    value: "INVESTMENT_BANKING",
    label: "Investment & Banking",
    note: "Money, saving and investing",
  },
];
export const COMING_SOON = ["Medicine", "Engineering", "Law", "Agriculture"];

export const INDUSTRIES: { value: Industry; label: string }[] = [
  { value: "FOOD_HOSPITALITY", label: "Food & hospitality" },
  { value: "RETAIL", label: "Retail" },
  { value: "SERVICES", label: "Services" },
  { value: "MANUFACTURING", label: "Manufacturing" },
  { value: "AGRICULTURE", label: "Agriculture" },
  { value: "TECH", label: "Tech" },
  { value: "OTHER", label: "Other" },
];
export const STAGES: { value: BusinessStage; label: string }[] = [
  { value: "IDEA", label: "I have an idea" },
  { value: "STARTING", label: "Just starting" },
  { value: "RUNNING", label: "Running it" },
  { value: "GROWING", label: "Growing it" },
];
export const TEAM_SIZES: { value: TeamSize; label: string }[] = [
  { value: "SOLO", label: "Just me" },
  { value: "TWO_TO_FIVE", label: "2–5 people" },
  { value: "SIX_TO_TWENTY", label: "6–20 people" },
  { value: "TWENTY_PLUS", label: "More than 20" },
];
export const REMINDER_TIMES = ["07:00", "12:00", "18:00", "20:00", "21:00"];

export function formatTime(hhmm: string): string {
  const [h = 0, m = 0] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}
