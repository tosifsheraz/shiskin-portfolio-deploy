"use client";

/**
 * ============================================================
 * Declarative configuration for the 8 editable collections.
 * Field sets mirror the zod schemas in src/lib/cms-validation.ts
 * exactly (create + update) — keep both in sync.
 * ============================================================
 */

import {
  BriefcaseBusiness,
  CalendarClock,
  FolderKanban,
  Gauge,
  GraduationCap,
  HeartHandshake,
  Quote,
  Share2,
  type LucideIcon,
} from "lucide-react";

import { volunteeringCategories } from "@/lib/portfolio";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type FieldType =
  | "text"
  | "textarea"
  | "number"
  | "boolean"
  | "select"
  | "stringList"
  | "image";

export type FieldDef = {
  name: string;
  label: string;
  type: FieldType;
  placeholder?: string;
  options?: readonly string[];
  required?: boolean;
  help?: string;
  /** Empty value is sent as null (schema allows nullableString). */
  nullable?: boolean;
  /** Validate as http(s) URL when non-empty. */
  url?: boolean;
  /** Textarea height (rows). */
  rows?: number;
  /** stringList only: validate each non-empty row as http(s) URL. */
  urlList?: boolean;
  /** stringList only: offer a per-row image upload button. */
  imageRow?: boolean;
  /** stringList only: placeholder for each row input. */
  rowPlaceholder?: string;
  /** stringList only: label for the "add" button. */
  addLabel?: string;
  /** Full-width form field (default for textareas / lists / images). */
  full?: boolean;
};

export type CollectionKey =
  | "projects"
  | "services"
  | "volunteering"
  | "experience"
  | "education"
  | "skills"
  | "testimonials"
  | "socials";

/** Every navigable destination in the admin dashboard shell. */
export type AdminTab = CollectionKey | "home" | "messages" | "media" | "settings";

export type CollectionConfig = {
  /** API segment, e.g. "projects" → /api/admin/projects */
  key: CollectionKey;
  title: string;
  singular: string;
  icon: LucideIcon;
  /** Field shown as the row heading. */
  primaryField: string;
  /** Extra fields rendered as small meta chips on each row. */
  metaFields: string[];
  description: string;
  fields: FieldDef[];
};

/* ------------------------------------------------------------------ */
/* Shared option lists                                                 */
/* ------------------------------------------------------------------ */

export const EXPERIENCE_TYPES: readonly string[] = [
  "Employment",
  "Entrepreneurship",
  "Freelance",
  "Education",
  "Volunteer",
];

export const EDUCATION_KINDS: readonly string[] = ["degree", "certification", "training"];

/* ------------------------------------------------------------------ */
/* Collection definitions                                              */
/* ------------------------------------------------------------------ */

export const COLLECTIONS: readonly CollectionConfig[] = [
  {
    key: "projects",
    title: "Projects",
    singular: "Project",
    icon: FolderKanban,
    primaryField: "title",
    metaFields: ["category"],
    description: "Case studies shown in the Projects section.",
    fields: [
      { name: "title", label: "Title", type: "text", required: true, placeholder: "Multi-cloud migration for a retail platform" },
      { name: "category", label: "Category", type: "text", required: true, placeholder: "Cloud & DevOps" },
      { name: "overview", label: "Overview", type: "textarea", required: true, rows: 3, placeholder: "One-paragraph summary of the project" },
      { name: "problem", label: "Problem", type: "textarea", nullable: true, rows: 3 },
      { name: "role", label: "Your role", type: "textarea", nullable: true, rows: 2 },
      { name: "solution", label: "Solution", type: "textarea", nullable: true, rows: 3 },
      { name: "results", label: "Results", type: "textarea", nullable: true, rows: 3 },
      { name: "technologies", label: "Technologies", type: "stringList", rowPlaceholder: "e.g. AWS", addLabel: "Add technology" },
      { name: "coverImage", label: "Cover image", type: "image", nullable: true, help: "Shown on the project card. Upload a file or paste an image URL." },
      { name: "repoUrl", label: "Repository URL", type: "text", nullable: true, url: true, placeholder: "https://github.com/…" },
      { name: "liveUrl", label: "Live URL", type: "text", nullable: true, url: true, placeholder: "https://…" },
      { name: "featured", label: "Featured project", type: "boolean", help: "Featured projects are highlighted first on the site." },
    ],
  },
  {
    key: "services",
    title: "Services",
    singular: "Service",
    icon: BriefcaseBusiness,
    primaryField: "title",
    metaFields: [],
    description: "Service offerings rendered with a Lucide icon and feature list.",
    fields: [
      { name: "title", label: "Title", type: "text", required: true, placeholder: "Cloud Architecture" },
      { name: "icon", label: "Icon", type: "text", required: true, help: "Lucide icon name, e.g. CloudCog", placeholder: "CloudCog" },
      { name: "description", label: "Description", type: "textarea", required: true, rows: 3 },
      { name: "features", label: "Features", type: "stringList", rowPlaceholder: "e.g. Cost optimization review", addLabel: "Add feature" },
    ],
  },
  {
    key: "volunteering",
    title: "Volunteering",
    singular: "Volunteering activity",
    icon: HeartHandshake,
    primaryField: "title",
    metaFields: ["category", "organization"],
    description: "Community activities published to the volunteering feed.",
    fields: [
      { name: "title", label: "Title", type: "text", required: true, placeholder: "Cloud fundamentals workshop" },
      { name: "organization", label: "Organization", type: "text", required: true },
      { name: "role", label: "Role", type: "text", placeholder: "Facilitator" },
      { name: "category", label: "Category", type: "select", options: volunteeringCategories, required: true },
      { name: "period", label: "Period", type: "text", placeholder: "2024 — Present" },
      { name: "location", label: "Location", type: "text", nullable: true, placeholder: "Gilgit, Pakistan" },
      { name: "description", label: "Description", type: "textarea", required: true, rows: 3, help: "At least 5 characters." },
      { name: "impact", label: "Impact", type: "textarea", nullable: true, rows: 3, placeholder: "What changed because of this activity?" },
      { name: "images", label: "Photos", type: "stringList", imageRow: true, rowPlaceholder: "https://… or upload", addLabel: "Add photo URL" },
      { name: "postLinks", label: "Post links", type: "stringList", urlList: true, rowPlaceholder: "https://linkedin.com/posts/…", addLabel: "Add link" },
    ],
  },
  {
    key: "experience",
    title: "Experience",
    singular: "Experience entry",
    icon: CalendarClock,
    primaryField: "title",
    metaFields: ["type", "org"],
    description: "Career timeline shown in the Experience section.",
    fields: [
      { name: "title", label: "Title", type: "text", required: true, placeholder: "Founder & CEO" },
      { name: "org", label: "Organization", type: "text", required: true },
      { name: "type", label: "Type", type: "select", options: EXPERIENCE_TYPES, required: true },
      { name: "period", label: "Period", type: "text", placeholder: "2021 — Present" },
      { name: "points", label: "Highlights", type: "stringList", rowPlaceholder: "One achievement per line", addLabel: "Add highlight" },
    ],
  },
  {
    key: "education",
    title: "Education",
    singular: "Education entry",
    icon: GraduationCap,
    primaryField: "title",
    metaFields: ["kind", "institution"],
    description: "Degrees, certifications and training shown on the site.",
    fields: [
      { name: "title", label: "Title", type: "text", required: true, placeholder: "BSc Computer Science" },
      { name: "institution", label: "Institution", type: "text", required: true },
      { name: "kind", label: "Kind", type: "select", options: EDUCATION_KINDS, required: true },
      { name: "period", label: "Period", type: "text", nullable: true, placeholder: "2016 — 2020" },
      { name: "detail", label: "Detail", type: "textarea", nullable: true, rows: 2 },
      { name: "credentialUrl", label: "Credential URL", type: "text", nullable: true, url: true, placeholder: "https://…" },
    ],
  },
  {
    key: "skills",
    title: "Skills",
    singular: "Skill group",
    icon: Gauge,
    primaryField: "title",
    metaFields: [],
    description: "Grouped skill lists (e.g. Cloud Platforms) shown in the Skills section.",
    fields: [
      { name: "title", label: "Group title", type: "text", required: true, placeholder: "Cloud Platforms" },
      { name: "skills", label: "Skills", type: "stringList", rowPlaceholder: "e.g. AWS", addLabel: "Add skill" },
    ],
  },
  {
    key: "testimonials",
    title: "Testimonials",
    singular: "Testimonial",
    icon: Quote,
    primaryField: "name",
    metaFields: ["role"],
    description: "Quotes shown in the Testimonials section.",
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "role", label: "Role", type: "text", placeholder: "CTO" },
      { name: "organization", label: "Organization", type: "text", nullable: true },
      { name: "quote", label: "Quote", type: "textarea", required: true, rows: 4, help: "At least 5 characters." },
      { name: "source", label: "Source", type: "text", nullable: true, placeholder: "LinkedIn recommendation" },
    ],
  },
  {
    key: "socials",
    title: "Social links",
    singular: "Social link",
    icon: Share2,
    primaryField: "label",
    metaFields: ["handle"],
    description: "Profile links shown in the navbar, contact and footer.",
    fields: [
      { name: "label", label: "Label", type: "text", required: true, placeholder: "LinkedIn" },
      { name: "href", label: "URL", type: "text", required: true, url: true, placeholder: "https://linkedin.com/in/…" },
      { name: "handle", label: "Handle", type: "text", nullable: true, placeholder: "@tosif" },
      { name: "verified", label: "Verified badge", type: "boolean", help: "Shows the verified tick next to the link." },
    ],
  },
];

export function getCollectionConfig(key: string): CollectionConfig | undefined {
  return COLLECTIONS.find((collection) => collection.key === key);
}
