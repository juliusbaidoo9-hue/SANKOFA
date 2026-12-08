/**
 * Development seed: loads starter cards as PUBLISHED so the feed has content.
 * Run with `pnpm --filter @sankofa/web prisma:seed`. Safe to re-run: cards are
 * matched by title + type and only created when missing.
 * Never run against production.
 */
import { PrismaClient, type Prisma } from "@prisma/client";
import { seedCards } from "./seed-content.ts";

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to seed in production.");
  }
  const now = Date.now();
  let created = 0;

  for (const card of seedCards) {
    const existing = await prisma.contentCard.findFirst({
      where: { title: card.title, type: card.type },
      select: { id: true },
    });
    if (existing) continue;

    await prisma.contentCard.create({
      data: {
        type: card.type,
        status: "PUBLISHED",
        title: card.title,
        body: card.body as Prisma.InputJsonValue,
        worlds: card.worlds,
        industries: card.industries ?? [],
        estimatedSeconds: card.estimatedSeconds,
        disclaimer: card.disclaimer ?? null,
        isEvergreen: card.isEvergreen ?? false,
        isFirstWin: card.isFirstWin ?? false,
        publishedAt: new Date(now - card.hoursAgo * 3_600_000),
        questions: {
          create: (card.questions ?? []).map((q, position) => ({ ...q, position })),
        },
      },
    });
    created += 1;
  }

  console.log(`Seeded ${created} new card(s); ${seedCards.length - created} already present.`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
