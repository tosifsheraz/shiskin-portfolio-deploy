/**
 * ============================================================
 * CMS seed script — run with `bun prisma/seed.ts`
 * ============================================================
 * Seeds the CMS collections from the verified static content in
 * src/lib/portfolio.ts. Guards: a collection is only seeded when
 * its table is EMPTY, so re-running never overwrites or duplicates
 * owner edits. Volunteering & testimonials are intentionally left
 * empty — the owner adds real entries via the admin dashboard.
 */

import { PrismaClient } from "@prisma/client";
import {
  services,
  projects,
  experience,
  educationHistory,
  skillGroups,
  socials,
} from "../src/lib/portfolio";

const db = new PrismaClient();

async function seedIfEmpty(
  name: string,
  isEmpty: () => Promise<boolean>,
  insert: () => Promise<unknown>
): Promise<void> {
  if (!(await isEmpty())) {
    console.log(`[seed] ${name}: rows already exist — skipped`);
    return;
  }
  await insert();
  console.log(`[seed] ${name}: seeded`);
}

async function main(): Promise<void> {
  console.log("[seed] Starting CMS seed…");

  await seedIfEmpty(
    "services",
    () => db.serviceItem.count().then((count) => count === 0),
    () =>
      db.serviceItem.createMany({
        data: services.map((service, index) => ({
          title: service.title,
          description: service.value,
          icon: "Sparkles",
          features: JSON.stringify(service.deliverables),
          status: "published",
          sortOrder: index,
        })),
      })
  );

  await seedIfEmpty(
    "projects",
    () => db.project.count().then((count) => count === 0),
    () =>
      db.project.createMany({
        data: projects.map((project, index) => ({
          title: project.title,
          category: project.category,
          overview: project.summary,
          problem: project.challenge,
          role: project.role,
          solution: project.approach,
          technologies: JSON.stringify(project.stack),
          results: project.outcome,
          featured: false,
          status: "published",
          sortOrder: index,
        })),
      })
  );

  await seedIfEmpty(
    "experience",
    () => db.experienceItem.count().then((count) => count === 0),
    () =>
      db.experienceItem.createMany({
        data: experience.map((entry, index) => ({
          title: entry.title,
          org: entry.org,
          type: entry.type,
          period: entry.period,
          points: JSON.stringify(entry.points),
          status: "published",
          sortOrder: index,
        })),
      })
  );

  await seedIfEmpty(
    "education",
    () => db.educationItem.count().then((count) => count === 0),
    () =>
      db.educationItem.createMany({
        data: educationHistory.map((entry, index) => ({
          title: entry.title,
          institution: entry.institution,
          kind: entry.kind,
          period: entry.period,
          detail: entry.detail,
          credentialUrl: entry.credentialUrl ?? null,
          status: "published",
          sortOrder: index,
        })),
      })
  );

  await seedIfEmpty(
    "skills",
    () => db.skillGroup.count().then((count) => count === 0),
    () =>
      db.skillGroup.createMany({
        data: skillGroups.map((group, index) => ({
          title: group.title,
          skills: JSON.stringify(group.skills),
          status: "published",
          sortOrder: index,
        })),
      })
  );

  await seedIfEmpty(
    "socials",
    () => db.socialLink.count().then((count) => count === 0),
    () =>
      db.socialLink.createMany({
        data: socials.map((social, index) => ({
          label: social.label,
          href: social.href,
          handle: social.handle,
          verified: social.verified,
          status: "published",
          sortOrder: index,
        })),
      })
  );

  // Volunteering & testimonials start empty by design — the owner
  // adds real entries through the admin dashboard (never fabricated).
  console.log(
    "[seed] volunteering & testimonials: left empty by design (add via admin dashboard)"
  );

  const [serviceCount, projectCount, experienceCount, educationCount, skillCount, socialCount] =
    await Promise.all([
      db.serviceItem.count(),
      db.project.count(),
      db.experienceItem.count(),
      db.educationItem.count(),
      db.skillGroup.count(),
      db.socialLink.count(),
    ]);

  console.log(
    `[seed] Summary — services: ${serviceCount}, projects: ${projectCount}, experience: ${experienceCount}, education: ${educationCount}, skills: ${skillCount}, socials: ${socialCount}`
  );
  console.log("[seed] Done.");
}

main()
  .then(async () => {
    await db.$disconnect();
  })
  .catch(async (error) => {
    console.error("[seed] Failed:", error);
    await db.$disconnect();
    process.exit(1);
  });
