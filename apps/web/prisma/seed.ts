import { ContentStatus, ContentType, PrismaClient, UserRole } from "@prisma/client";
import { getApp, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

const prisma = new PrismaClient();

const SUPER_ADMIN_EMAIL = process.env.SEED_SUPER_ADMIN_EMAIL ?? "admin@sankofa.app";
const SUPER_ADMIN_PASSWORD = process.env.SEED_SUPER_ADMIN_PASSWORD ?? "SankofaAdmin2026!";

async function ensureFirebaseUser(email: string, password: string, displayName: string): Promise<string> {
  const projectId = process.env.FIREBASE_PROJECT_ID ?? "sankofa-local";
  const app = getApps().length > 0 ? getApp() : initializeApp({ projectId });
  const auth = getAuth(app);

  try {
    const existing = await auth.getUserByEmail(email);
    return existing.uid;
  } catch {
    const created = await auth.createUser({
      email,
      password,
      displayName,
      emailVerified: true,
    });
    return created.uid;
  }
}

async function upsertSeedUser(params: {
  email: string;
  password: string;
  firstName: string;
  city: string;
  role: UserRole;
}): Promise<string> {
  const firebaseUid = await ensureFirebaseUser(params.email, params.password, params.firstName);

  const existing = await prisma.authIdentity.findFirst({
    where: {
      OR: [{ firebaseUid }, { email: params.email }],
    },
  });

  if (existing) {
    await prisma.authIdentity.update({
      where: { id: existing.id },
      data: { firebaseUid },
    });
    await prisma.user.update({
      where: { id: existing.userId },
      data: { role: params.role, isActive: true },
    });
    return existing.userId;
  }

  const user = await prisma.user.create({
    data: {
      role: params.role,
      isActive: true,
      authIdentities: {
        create: {
          firebaseUid,
          provider: "password",
          email: params.email,
        },
      },
      profile: {
        create: {
          firstName: params.firstName,
          country: "Ghana",
          city: params.city,
          dailyGoalMinutes: 10,
        },
      },
    },
  });

  return user.id;
}

async function main() {
  const adminId = await upsertSeedUser({
    email: SUPER_ADMIN_EMAIL,
    password: SUPER_ADMIN_PASSWORD,
    firstName: "Super Admin",
    city: "Accra",
    role: UserRole.ADMIN,
  });

  const editorId = await upsertSeedUser({
    email: "editor@sankofa.app",
    password: SUPER_ADMIN_PASSWORD,
    firstName: "Abena Osei",
    city: "Kumasi",
    role: UserRole.EDITOR,
  });

  const kwameId = await upsertSeedUser({
    email: "kwame@sankofa.app",
    password: SUPER_ADMIN_PASSWORD,
    firstName: "Kwame Boateng",
    city: "Accra",
    role: UserRole.VERIFIED_EXPERT,
  });

  const yawId = await upsertSeedUser({
    email: "yaw@sankofa.app",
    password: SUPER_ADMIN_PASSWORD,
    firstName: "Yaw Mensah",
    city: "Takoradi",
    role: UserRole.LEARNER,
  });

  const existingContentCount = await prisma.contentItem.count();
  if (existingContentCount === 0) {
    await prisma.contentItem.createMany({
      data: [
        {
          authorId: adminId,
          isSystemPost: true,
          type: ContentType.VIDEO_STORY,
          channel: "Business",
          status: ContentStatus.PUBLISHED,
          title: "Why Kantamanto Traders Price for Cash Velocity",
          body: "Fast inventory turnover often beats high shelf margins when working capital is tight.",
          hashtags: ["#Pricing", "#CashFlow"],
          publishedAt: new Date(Date.now() - 2 * 3600 * 1000),
          viewsCount: 4820,
          likesCount: 312,
          commentsCount: 28,
          savesCount: 94,
        },
        {
          authorId: adminId,
          isSystemPost: true,
          type: ContentType.DILEMMA,
          channel: "Finance",
          status: ContentStatus.PUBLISHED,
          title: "Your main supplier demands 100% cash upfront right before peak week. What do you do first?",
          hashtags: ["#Suppliers", "#CashFlow"],
          quizOptions: [
            { id: "a", label: "Negotiate a 50% deposit with balance due after peak sales", isBest: true },
            { id: "b", label: "Take a 32% commercial overdraft to pay immediately", isBest: false },
            { id: "c", label: "Cut order volume in half and risk stockouts", isBest: false },
          ],
          publishedAt: new Date(Date.now() - 5 * 3600 * 1000),
          viewsCount: 3190,
          likesCount: 245,
          commentsCount: 41,
          savesCount: 82,
        },
        {
          authorId: editorId,
          isSystemPost: true,
          type: ContentType.DAILY_PULSE,
          channel: "Finance",
          status: ContentStatus.IN_REVIEW,
          title: "Ghana's 2026 SME Working Capital Playbook",
          body: "Separate business MoMo wallets from personal spending and track 14-day cash runway every Friday.",
          hashtags: ["#CashFlow", "#SME"],
          viewsCount: 0,
        },
        {
          authorId: kwameId,
          isSystemPost: false,
          type: ContentType.DILEMMA,
          channel: "For You",
          status: ContentStatus.IN_REVIEW,
          title: "Fuel jumped 15% this week—should I add a transparent delivery fee or raise menu prices?",
          hashtags: ["#Pricing", "#Delivery", "#Margins"],
          viewsCount: 0,
        },
        {
          authorId: yawId,
          isSystemPost: false,
          type: ContentType.DAILY_PULSE,
          channel: "For You",
          status: ContentStatus.IN_REVIEW,
          title: "Never fund slow-moving stock with an overdraft—negotiate 30-day supplier credit on top SKUs first.",
          hashtags: ["#CashFlow", "#Suppliers"],
          viewsCount: 0,
        },
      ],
    });
  }

  console.log("Seeded Sankofa PostgreSQL users & content items cleanly.");
}

main()
  .catch((err) => {
    console.error("Failed to seed database:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
