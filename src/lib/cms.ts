/**
 * ============================================================
 * CMS content service + admin collection registry.
 * ============================================================
 * - getSiteContent(): the single source the public site reads.
 *   Loads published rows from SQLite and maps them to the view
 *   types in content-types.ts. If a collection has no rows yet,
 *   the verified static content from portfolio.ts is used as a
 *   fallback so the site is never empty. If the database itself
 *   is unreachable, the full static content is returned — the
 *   site must never crash because of the DB.
 * - Collection registry: maps admin API collection slugs to
 *   Prisma delegates, zod schemas and row serializers.
 */

import { db } from "@/lib/db";
import {
  projects,
  services,
  experience,
  educationHistory,
  skillGroups,
  socials,
} from "@/lib/portfolio";
import type {
  SiteContent,
  SocialLinkView,
  ServiceView,
  ProjectView,
  VolunteeringView,
  ExperienceView,
  EducationView,
  SkillGroupView,
  TestimonialView,
  SiteSettingsView,
} from "@/lib/content-types";
import {
  projectCreateSchema,
  projectUpdateSchema,
  serviceCreateSchema,
  serviceUpdateSchema,
  volunteeringCreateSchema,
  volunteeringUpdateSchema,
  experienceCreateSchema,
  experienceUpdateSchema,
  educationCreateSchema,
  educationUpdateSchema,
  skillCreateSchema,
  skillUpdateSchema,
  testimonialCreateSchema,
  testimonialUpdateSchema,
  socialCreateSchema,
  socialUpdateSchema,
} from "@/lib/cms-validation";
import type { ZodType } from "zod";
import type {
  Project as ProjectRow,
  ServiceItem as ServiceItemRow,
  VolunteeringActivity as VolunteeringRow,
  ExperienceItem as ExperienceRow,
  EducationItem as EducationRow,
  SkillGroup as SkillGroupRow,
  Testimonial as TestimonialRow,
  SocialLink as SocialLinkRow,
  SiteSetting as SiteSettingRow,
} from "@prisma/client";

/* ================================================================== */
/* Shared helpers                                                      */
/* ================================================================== */

/**
 * Safely parse a JSON-encoded string[] column.
 * Invalid JSON, non-arrays and non-string entries all degrade to [].
 */
function parseJsonArray(value: unknown): string[] {
  if (typeof value !== "string" || value.length === 0) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((entry): entry is string => typeof entry === "string");
  } catch {
    return [];
  }
}

/** Extract the Prisma error code (e.g. "P2025") from an unknown error. */
export function prismaErrorCode(error: unknown): string | null {
  if (typeof error === "object" && error !== null && "code" in error) {
    const code: unknown = (error as { code?: unknown }).code;
    if (typeof code === "string") return code;
  }
  return null;
}

/* ================================================================== */
/* Static fallbacks (verified content from portfolio.ts)               */
/* ================================================================== */

const DEFAULT_SERVICE_ICON = "Sparkles";

function staticServices(): ServiceView[] {
  // portfolio.ts services model { problem, value, deliverables } —
  // `value` is the customer-facing description, deliverables map to features.
  return services.map((service, index) => ({
    id: `static-${index}`,
    title: service.title,
    description: service.value,
    icon: DEFAULT_SERVICE_ICON,
    features: [...service.deliverables],
  }));
}

function staticProjects(): ProjectView[] {
  return projects.map((project, index) => ({
    id: `static-${index}`,
    title: project.title,
    category: project.category,
    overview: project.summary,
    problem: project.challenge,
    role: project.role,
    solution: project.approach,
    technologies: [...project.stack],
    results: project.outcome,
    featured: false,
  }));
}

function staticExperience(): ExperienceView[] {
  return experience.map((entry, index) => ({
    id: `static-${index}`,
    title: entry.title,
    org: entry.org,
    type: entry.type,
    period: entry.period,
    points: [...entry.points],
  }));
}

function staticEducation(): EducationView[] {
  return educationHistory.map((entry, index) => ({
    id: `static-${index}`,
    title: entry.title,
    institution: entry.institution,
    kind: entry.kind,
    period: entry.period,
    detail: entry.detail,
    credentialUrl: entry.credentialUrl ?? undefined,
  }));
}

function staticSkillGroups(): SkillGroupView[] {
  return skillGroups.map((group, index) => ({
    id: `static-${index}`,
    title: group.title,
    skills: [...group.skills],
  }));
}

function staticSocials(): SocialLinkView[] {
  return socials.map((social) => ({
    label: social.label,
    href: social.href,
    handle: social.handle,
    verified: social.verified,
  }));
}

function staticSiteContent(): SiteContent {
  // volunteering & testimonials have no static fallback —
  // the owner adds real entries via the dashboard.
  return {
    services: staticServices(),
    projects: staticProjects(),
    volunteering: [],
    experience: staticExperience(),
    education: staticEducation(),
    skills: staticSkillGroups(),
    testimonials: [],
    socials: staticSocials(),
    settings: {},
  };
}

/* ================================================================== */
/* Settings                                                            */
/* ================================================================== */

export const SETTINGS_ALLOWLIST = [
  "metaTitle",
  "metaDescription",
  "heroHeadline",
  "announcement",
  "contactEmail",
] as const;

export type SettingsKey = (typeof SETTINGS_ALLOWLIST)[number];

function settingRowsToView(rows: SiteSettingRow[]): SiteSettingsView {
  const view: SiteSettingsView = {};
  for (const key of SETTINGS_ALLOWLIST) {
    const row = rows.find((entry) => entry.key === key);
    if (row) view[key] = row.value;
  }
  return view;
}

/* ================================================================== */
/* DB row → view-type mappers                                          */
/* ================================================================== */

function normalizeEducationKind(value: string): EducationView["kind"] {
  return value === "certification" || value === "training" ? value : "degree";
}

function serviceRowToView(row: ServiceItemRow): ServiceView {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    icon: row.icon,
    features: parseJsonArray(row.features),
  };
}

function projectRowToView(row: ProjectRow): ProjectView {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    overview: row.overview,
    problem: row.problem ?? undefined,
    role: row.role ?? undefined,
    solution: row.solution ?? undefined,
    technologies: parseJsonArray(row.technologies),
    results: row.results ?? undefined,
    coverImage: row.coverImage ?? undefined,
    repoUrl: row.repoUrl ?? undefined,
    liveUrl: row.liveUrl ?? undefined,
    featured: row.featured,
  };
}

function volunteeringRowToView(row: VolunteeringRow): VolunteeringView {
  return {
    id: row.id,
    title: row.title,
    organization: row.organization,
    role: row.role,
    category: row.category,
    period: row.period,
    location: row.location ?? undefined,
    description: row.description,
    impact: row.impact ?? undefined,
    images: parseJsonArray(row.images),
    postLinks: parseJsonArray(row.postLinks),
  };
}

function experienceRowToView(row: ExperienceRow): ExperienceView {
  return {
    id: row.id,
    title: row.title,
    org: row.org,
    type: row.type,
    period: row.period,
    points: parseJsonArray(row.points),
  };
}

function educationRowToView(row: EducationRow): EducationView {
  return {
    id: row.id,
    title: row.title,
    institution: row.institution,
    kind: normalizeEducationKind(row.kind),
    period: row.period ?? undefined,
    detail: row.detail ?? undefined,
    credentialUrl: row.credentialUrl ?? undefined,
  };
}

function skillRowToView(row: SkillGroupRow): SkillGroupView {
  return {
    id: row.id,
    title: row.title,
    skills: parseJsonArray(row.skills),
  };
}

function testimonialRowToView(row: TestimonialRow): TestimonialView {
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    organization: row.organization ?? undefined,
    quote: row.quote,
    source: row.source ?? undefined,
  };
}

function socialRowToView(row: SocialLinkRow): SocialLinkView {
  return {
    label: row.label,
    href: row.href,
    handle: row.handle ?? undefined,
    verified: row.verified,
  };
}

/* ================================================================== */
/* getSiteContent — the public-site read model                         */
/* ================================================================== */

export async function getSiteContent(): Promise<SiteContent> {
  try {
    const [
      projectRows,
      serviceRows,
      volunteeringRows,
      experienceRows,
      educationRows,
      skillRows,
      testimonialRows,
      socialRows,
      settingRows,
    ] = await Promise.all([
      db.project.findMany({ where: { status: "published" }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
      db.serviceItem.findMany({ where: { status: "published" }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
      db.volunteeringActivity.findMany({ where: { status: "published" }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
      db.experienceItem.findMany({ where: { status: "published" }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
      db.educationItem.findMany({ where: { status: "published" }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
      db.skillGroup.findMany({ where: { status: "published" }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
      db.testimonial.findMany({ where: { status: "published" }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
      db.socialLink.findMany({ where: { status: "published" }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
      db.siteSetting.findMany(),
    ]);

    return {
      // MERGE RULE: DB rows win when a collection has ≥1 row,
      // otherwise fall back to the verified static defaults.
      services: serviceRows.length > 0 ? serviceRows.map(serviceRowToView) : staticServices(),
      projects: projectRows.length > 0 ? projectRows.map(projectRowToView) : staticProjects(),
      volunteering: volunteeringRows.map(volunteeringRowToView),
      experience: experienceRows.length > 0 ? experienceRows.map(experienceRowToView) : staticExperience(),
      education: educationRows.length > 0 ? educationRows.map(educationRowToView) : staticEducation(),
      skills: skillRows.length > 0 ? skillRows.map(skillRowToView) : staticSkillGroups(),
      testimonials: testimonialRows.map(testimonialRowToView),
      socials: socialRows.length > 0 ? socialRows.map(socialRowToView) : staticSocials(),
      settings: settingRowsToView(settingRows),
    };
  } catch (error) {
    console.error("[cms] Database read failed — serving static fallback content.", error);
    return staticSiteContent();
  }
}

/* ================================================================== */
/* Admin collection registry                                           */
/* ================================================================== */

export type Row = Record<string, unknown>;

/**
 * Structural view of a Prisma model delegate, shared by all content
 * collections. The concrete delegates are structurally compatible at
 * runtime; the narrowing keeps the admin API fully typed without
 * per-model duplication.
 */
export interface CollectionDelegate {
  findMany(args?: {
    where?: Record<string, unknown>;
    orderBy?: Array<Record<string, "asc" | "desc">>;
  }): Promise<Row[]>;
  findUnique(args: { where: { id: string } }): Promise<Row | null>;
  findFirst(args?: { orderBy?: Array<Record<string, "asc" | "desc">> }): Promise<Row | null>;
  create(args: { data: Record<string, unknown> }): Promise<Row>;
  update(args: { where: { id: string }; data: Record<string, unknown> }): Promise<Row>;
  delete(args: { where: { id: string } }): Promise<Row>;
}

export type CollectionSlug =
  | "projects"
  | "services"
  | "volunteering"
  | "experience"
  | "education"
  | "skills"
  | "testimonials"
  | "socials";

export type FieldKind = "string" | "stringNullable" | "bool" | "int" | "stringList";

export interface CollectionConfig {
  delegate: CollectionDelegate;
  create: ZodType;
  update: ZodType;
  /** Writable fields and how they must be transformed for SQLite. */
  fields: Record<string, FieldKind>;
  /** DB row → ready-to-edit object (JSON list fields parsed). */
  serialize: (row: Row) => Row;
}

/**
 * Convert a parsed (zod-validated) payload into a Prisma `data` object.
 * Undefined keys are skipped (so `.partial()` updates only write what
 * was sent); string-list fields are JSON-encoded; values are type-checked
 * one last time as defence in depth.
 */
function toDbData(fields: Record<string, FieldKind>, parsed: unknown): Record<string, unknown> {
  const source: Row = (typeof parsed === "object" && parsed !== null ? parsed : {}) as Row;
  const data: Record<string, unknown> = {};
  for (const [field, kind] of Object.entries(fields)) {
    const value = source[field];
    if (value === undefined) continue;
    switch (kind) {
      case "string":
        if (typeof value === "string") data[field] = value;
        break;
      case "stringNullable":
        if (value === null || typeof value === "string") data[field] = value;
        break;
      case "bool":
        if (typeof value === "boolean") data[field] = value;
        break;
      case "int":
        if (typeof value === "number" && Number.isInteger(value)) data[field] = value;
        break;
      case "stringList":
        if (Array.isArray(value)) data[field] = JSON.stringify(value);
        break;
    }
  }
  return data;
}

/* ---- row accessors (defensive, rows come back as Record<string, unknown>) ---- */

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asNullableString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function asInt(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function asBool(value: unknown, fallback = false): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function asIsoDate(value: unknown): string {
  return value instanceof Date ? value.toISOString() : "";
}

function baseItem(row: Row): Row {
  return {
    id: asString(row.id),
    status: asString(row.status, "published"),
    sortOrder: asInt(row.sortOrder),
    createdAt: asIsoDate(row.createdAt),
    updatedAt: asIsoDate(row.updatedAt),
  };
}

/* ---- serializers (admin UI receives ready-to-edit objects) ---- */

function serializeProject(row: Row): Row {
  return {
    ...baseItem(row),
    title: asString(row.title),
    category: asString(row.category),
    overview: asString(row.overview),
    problem: asNullableString(row.problem),
    role: asNullableString(row.role),
    solution: asNullableString(row.solution),
    technologies: parseJsonArray(row.technologies),
    results: asNullableString(row.results),
    coverImage: asNullableString(row.coverImage),
    repoUrl: asNullableString(row.repoUrl),
    liveUrl: asNullableString(row.liveUrl),
    featured: asBool(row.featured),
  };
}

function serializeService(row: Row): Row {
  return {
    ...baseItem(row),
    title: asString(row.title),
    description: asString(row.description),
    icon: asString(row.icon, "Sparkles"),
    features: parseJsonArray(row.features),
  };
}

function serializeVolunteering(row: Row): Row {
  return {
    ...baseItem(row),
    title: asString(row.title),
    organization: asString(row.organization),
    role: asString(row.role),
    category: asString(row.category),
    period: asString(row.period),
    location: asNullableString(row.location),
    description: asString(row.description),
    impact: asNullableString(row.impact),
    images: parseJsonArray(row.images),
    postLinks: parseJsonArray(row.postLinks),
  };
}

function serializeExperience(row: Row): Row {
  return {
    ...baseItem(row),
    title: asString(row.title),
    org: asString(row.org),
    type: asString(row.type),
    period: asString(row.period),
    points: parseJsonArray(row.points),
  };
}

function serializeEducation(row: Row): Row {
  return {
    ...baseItem(row),
    title: asString(row.title),
    institution: asString(row.institution),
    kind: asString(row.kind, "degree"),
    period: asNullableString(row.period),
    detail: asNullableString(row.detail),
    credentialUrl: asNullableString(row.credentialUrl),
  };
}

function serializeSkill(row: Row): Row {
  return {
    ...baseItem(row),
    title: asString(row.title),
    skills: parseJsonArray(row.skills),
  };
}

function serializeTestimonial(row: Row): Row {
  return {
    ...baseItem(row),
    name: asString(row.name),
    role: asString(row.role),
    organization: asNullableString(row.organization),
    quote: asString(row.quote),
    source: asNullableString(row.source),
  };
}

function serializeSocial(row: Row): Row {
  return {
    ...baseItem(row),
    label: asString(row.label),
    href: asString(row.href),
    handle: asNullableString(row.handle),
    verified: asBool(row.verified),
  };
}

/* ---- per-collection field specs ---- */

const projectFields: Record<string, FieldKind> = {
  title: "string",
  category: "string",
  overview: "string",
  problem: "stringNullable",
  role: "stringNullable",
  solution: "stringNullable",
  technologies: "stringList",
  results: "stringNullable",
  coverImage: "stringNullable",
  repoUrl: "stringNullable",
  liveUrl: "stringNullable",
  featured: "bool",
  status: "string",
  sortOrder: "int",
};

const serviceFields: Record<string, FieldKind> = {
  title: "string",
  description: "string",
  icon: "string",
  features: "stringList",
  status: "string",
  sortOrder: "int",
};

const volunteeringFields: Record<string, FieldKind> = {
  title: "string",
  organization: "string",
  role: "string",
  category: "string",
  period: "string",
  location: "stringNullable",
  description: "string",
  impact: "stringNullable",
  images: "stringList",
  postLinks: "stringList",
  status: "string",
  sortOrder: "int",
};

const experienceFields: Record<string, FieldKind> = {
  title: "string",
  org: "string",
  type: "string",
  period: "string",
  points: "stringList",
  status: "string",
  sortOrder: "int",
};

const educationFields: Record<string, FieldKind> = {
  title: "string",
  institution: "string",
  kind: "string",
  period: "stringNullable",
  detail: "stringNullable",
  credentialUrl: "stringNullable",
  status: "string",
  sortOrder: "int",
};

const skillFields: Record<string, FieldKind> = {
  title: "string",
  skills: "stringList",
  status: "string",
  sortOrder: "int",
};

const testimonialFields: Record<string, FieldKind> = {
  name: "string",
  role: "string",
  organization: "stringNullable",
  quote: "string",
  source: "stringNullable",
  status: "string",
  sortOrder: "int",
};

const socialFields: Record<string, FieldKind> = {
  label: "string",
  href: "string",
  handle: "stringNullable",
  verified: "bool",
  status: "string",
  sortOrder: "int",
};

/* ---- the registry ---- */

const collectionRegistry: Record<CollectionSlug, CollectionConfig> = {
  projects: {
    delegate: db.project as unknown as CollectionDelegate,
    create: projectCreateSchema,
    update: projectUpdateSchema,
    fields: projectFields,
    serialize: serializeProject,
  },
  services: {
    delegate: db.serviceItem as unknown as CollectionDelegate,
    create: serviceCreateSchema,
    update: serviceUpdateSchema,
    fields: serviceFields,
    serialize: serializeService,
  },
  volunteering: {
    delegate: db.volunteeringActivity as unknown as CollectionDelegate,
    create: volunteeringCreateSchema,
    update: volunteeringUpdateSchema,
    fields: volunteeringFields,
    serialize: serializeVolunteering,
  },
  experience: {
    delegate: db.experienceItem as unknown as CollectionDelegate,
    create: experienceCreateSchema,
    update: experienceUpdateSchema,
    fields: experienceFields,
    serialize: serializeExperience,
  },
  education: {
    delegate: db.educationItem as unknown as CollectionDelegate,
    create: educationCreateSchema,
    update: educationUpdateSchema,
    fields: educationFields,
    serialize: serializeEducation,
  },
  skills: {
    delegate: db.skillGroup as unknown as CollectionDelegate,
    create: skillCreateSchema,
    update: skillUpdateSchema,
    fields: skillFields,
    serialize: serializeSkill,
  },
  testimonials: {
    delegate: db.testimonial as unknown as CollectionDelegate,
    create: testimonialCreateSchema,
    update: testimonialUpdateSchema,
    fields: testimonialFields,
    serialize: serializeTestimonial,
  },
  socials: {
    delegate: db.socialLink as unknown as CollectionDelegate,
    create: socialCreateSchema,
    update: socialUpdateSchema,
    fields: socialFields,
    serialize: serializeSocial,
  },
};

export function getCollectionConfig(slug: string): CollectionConfig | null {
  if (!Object.hasOwn(collectionRegistry, slug)) return null;
  return collectionRegistry[slug as CollectionSlug];
}

export { toDbData };
