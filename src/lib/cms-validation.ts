/**
 * ============================================================
 * Zod validation schemas for the admin CMS API.
 * ============================================================
 * Create schemas fully specify a new row (with sensible defaults).
 * Update schemas list every field with `.optional()` and WITHOUT
 * defaults — only keys actually present in the request body are
 * written to the database, so partial updates never clobber other
 * fields back to their defaults. (Note: zod v4's `.partial()` does
 * NOT give this guarantee on fields that carry `.default()`.)
 */

import { z } from "zod";

/* ------------------------------------------------------------------ */
/* Shared building blocks                                              */
/* ------------------------------------------------------------------ */

export const publishStatusSchema = z.enum(["draft", "published", "archived"]);

export const sortOrderSchema = z.number().int().min(0).optional();

const nullableString = z.string().nullish();

const stringList = z.array(z.string());

const httpUrl = z
  .string()
  .refine((value) => /^https?:\/\/\S+$/.test(value), "Must be a valid http(s) URL");

/* ------------------------------------------------------------------ */
/* Projects                                                            */
/* ------------------------------------------------------------------ */

export const projectCreateSchema = z.object({
  title: z.string().min(2),
  category: z.string().min(1),
  overview: z.string().min(1),
  problem: nullableString,
  role: nullableString,
  solution: nullableString,
  technologies: stringList.default([]),
  results: nullableString,
  coverImage: nullableString,
  repoUrl: nullableString,
  liveUrl: nullableString,
  featured: z.boolean().default(false),
  status: publishStatusSchema.default("published"),
  sortOrder: sortOrderSchema,
});

export const projectUpdateSchema = z.object({
  title: z.string().min(2).optional(),
  category: z.string().min(1).optional(),
  overview: z.string().min(1).optional(),
  problem: nullableString,
  role: nullableString,
  solution: nullableString,
  technologies: stringList.optional(),
  results: nullableString,
  coverImage: nullableString,
  repoUrl: nullableString,
  liveUrl: nullableString,
  featured: z.boolean().optional(),
  status: publishStatusSchema.optional(),
  sortOrder: sortOrderSchema,
});

/* ------------------------------------------------------------------ */
/* Services                                                            */
/* ------------------------------------------------------------------ */

export const serviceCreateSchema = z.object({
  title: z.string().min(2),
  description: z.string().min(1),
  icon: z.string().min(1).default("Sparkles"),
  features: stringList.default([]),
  status: publishStatusSchema.default("published"),
  sortOrder: sortOrderSchema,
});

export const serviceUpdateSchema = z.object({
  title: z.string().min(2).optional(),
  description: z.string().min(1).optional(),
  icon: z.string().min(1).optional(),
  features: stringList.optional(),
  status: publishStatusSchema.optional(),
  sortOrder: sortOrderSchema,
});

/* ------------------------------------------------------------------ */
/* Volunteering                                                        */
/* ------------------------------------------------------------------ */

export const volunteeringCreateSchema = z.object({
  title: z.string().min(2),
  organization: z.string().min(1),
  role: z.string().default(""),
  category: z.string().min(1).default("Community Development"),
  period: z.string().default(""),
  location: nullableString,
  description: z.string().min(5),
  impact: nullableString,
  images: stringList.default([]),
  postLinks: z.array(httpUrl).default([]),
  status: publishStatusSchema.default("published"),
  sortOrder: sortOrderSchema,
});

export const volunteeringUpdateSchema = z.object({
  title: z.string().min(2).optional(),
  organization: z.string().min(1).optional(),
  role: z.string().optional(),
  category: z.string().min(1).optional(),
  period: z.string().optional(),
  location: nullableString,
  description: z.string().min(5).optional(),
  impact: nullableString,
  images: stringList.optional(),
  postLinks: z.array(httpUrl).optional(),
  status: publishStatusSchema.optional(),
  sortOrder: sortOrderSchema,
});

/* ------------------------------------------------------------------ */
/* Experience                                                          */
/* ------------------------------------------------------------------ */

export const experienceCreateSchema = z.object({
  title: z.string().min(2),
  org: z.string().min(1),
  type: z.string().min(1).default("Employment"),
  period: z.string().default(""),
  points: stringList.default([]),
  status: publishStatusSchema.default("published"),
  sortOrder: sortOrderSchema,
});

export const experienceUpdateSchema = z.object({
  title: z.string().min(2).optional(),
  org: z.string().min(1).optional(),
  type: z.string().min(1).optional(),
  period: z.string().optional(),
  points: stringList.optional(),
  status: publishStatusSchema.optional(),
  sortOrder: sortOrderSchema,
});

/* ------------------------------------------------------------------ */
/* Education                                                           */
/* ------------------------------------------------------------------ */

export const educationCreateSchema = z.object({
  title: z.string().min(2),
  institution: z.string().min(1),
  kind: z.enum(["degree", "certification", "training"]).default("degree"),
  period: nullableString,
  detail: nullableString,
  credentialUrl: nullableString,
  status: publishStatusSchema.default("published"),
  sortOrder: sortOrderSchema,
});

export const educationUpdateSchema = z.object({
  title: z.string().min(2).optional(),
  institution: z.string().min(1).optional(),
  kind: z.enum(["degree", "certification", "training"]).optional(),
  period: nullableString,
  detail: nullableString,
  credentialUrl: nullableString,
  status: publishStatusSchema.optional(),
  sortOrder: sortOrderSchema,
});

/* ------------------------------------------------------------------ */
/* Skills                                                              */
/* ------------------------------------------------------------------ */

export const skillCreateSchema = z.object({
  title: z.string().min(2),
  skills: stringList.default([]),
  status: publishStatusSchema.default("published"),
  sortOrder: sortOrderSchema,
});

export const skillUpdateSchema = z.object({
  title: z.string().min(2).optional(),
  skills: stringList.optional(),
  status: publishStatusSchema.optional(),
  sortOrder: sortOrderSchema,
});

/* ------------------------------------------------------------------ */
/* Testimonials                                                        */
/* ------------------------------------------------------------------ */

export const testimonialCreateSchema = z.object({
  name: z.string().min(1),
  role: z.string().default(""),
  organization: nullableString,
  quote: z.string().min(5),
  source: nullableString,
  status: publishStatusSchema.default("published"),
  sortOrder: sortOrderSchema,
});

export const testimonialUpdateSchema = z.object({
  name: z.string().min(1).optional(),
  role: z.string().optional(),
  organization: nullableString,
  quote: z.string().min(5).optional(),
  source: nullableString,
  status: publishStatusSchema.optional(),
  sortOrder: sortOrderSchema,
});

/* ------------------------------------------------------------------ */
/* Social links                                                        */
/* ------------------------------------------------------------------ */

export const socialCreateSchema = z.object({
  label: z.string().min(1),
  href: httpUrl,
  handle: nullableString,
  verified: z.boolean().default(false),
  status: publishStatusSchema.default("published"),
  sortOrder: sortOrderSchema,
});

export const socialUpdateSchema = z.object({
  label: z.string().min(1).optional(),
  href: httpUrl.optional(),
  handle: nullableString,
  verified: z.boolean().optional(),
  status: publishStatusSchema.optional(),
  sortOrder: sortOrderSchema,
});

/* ------------------------------------------------------------------ */
/* Settings / messages / media                                         */
/* ------------------------------------------------------------------ */

export const settingsPutSchema = z.object({
  settings: z.record(z.string(), z.string()),
});

export const messagePatchSchema = z.object({
  read: z.boolean(),
});

export const MEDIA_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "image/svg+xml",
] as const;

export const mediaPostSchema = z.object({
  filename: z.string().min(1).max(255),
  mimeType: z.enum(MEDIA_MIME_TYPES),
  dataBase64: z.string().min(1),
  alt: z.string().nullish(),
});

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

/** Human-readable summary of the first zod issue, for 400 responses. */
export function firstZodIssue(error: z.ZodError): string {
  const issue = error.issues[0];
  if (!issue) return "Invalid input";
  const path = issue.path.length > 0 ? issue.path.join(".") : "body";
  return `${path}: ${issue.message}`;
}
