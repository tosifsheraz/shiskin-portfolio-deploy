/**
 * One-off content sync (run: bun scripts/sync-content.ts)
 * ------------------------------------------------------------------
 * - Upserts every entry from src/lib/portfolio educationHistory into
 *   the EducationItem table (match by title; updates placeholders).
 * - Upserts the Instagram social link.
 * Existing rows are updated in place — nothing is deleted.
 */

import { PrismaClient } from "@prisma/client";
import { educationHistory, socials } from "../src/lib/portfolio";

const db = new PrismaClient();

async function main(): Promise<void> {
  console.log("[sync] Updating education entries…");

  for (const [index, entry] of educationHistory.entries()) {
    const existing = await db.educationItem.findFirst({
      where: { title: entry.title },
    });

    const data = {
      title: entry.title,
      institution: entry.institution,
      kind: entry.kind,
      period: entry.period,
      detail: entry.detail,
      credentialUrl: entry.credentialUrl ?? null,
      status: "published",
      sortOrder: index,
    };

    if (existing) {
      await db.educationItem.update({ where: { id: existing.id }, data });
      console.log(`[sync] education updated: ${entry.title}`);
    } else {
      await db.educationItem.create({ data });
      console.log(`[sync] education created: ${entry.title}`);
    }
  }

  // Refresh the old placeholder row if it no longer matches any real title
  const placeholder = await db.educationItem.findFirst({
    where: { title: "Higher education — technology & business foundations" },
  });
  if (placeholder) {
    // The real degree entry now exists under its own title — retire the
    // placeholder by archiving it (kept in DB, hidden from the site).
    await db.educationItem.update({
      where: { id: placeholder.id },
      data: { status: "archived" },
    });
    console.log("[sync] placeholder education row archived");
  }

  console.log("[sync] Updating social links…");
  for (const [index, social] of socials.entries()) {
    const existing = await db.socialLink.findFirst({
      where: { label: social.label },
    });

    const data = {
      label: social.label,
      href: social.href,
      handle: social.handle,
      verified: social.verified,
      status: "published",
      sortOrder: index,
    };

    if (existing) {
      await db.socialLink.update({ where: { id: existing.id }, data });
      console.log(`[sync] social updated: ${social.label}`);
    } else {
      await db.socialLink.create({ data });
      console.log(`[sync] social created: ${social.label}`);
    }
  }

  const [eduCount, socialCount] = await Promise.all([
    db.educationItem.count(),
    db.socialLink.count(),
  ]);
  console.log(`[sync] Done — education: ${eduCount}, socials: ${socialCount}`);
}

main()
  .then(async () => {
    await db.$disconnect();
  })
  .catch(async (error) => {
    console.error("[sync] Failed:", error);
    await db.$disconnect();
    process.exit(1);
  });
