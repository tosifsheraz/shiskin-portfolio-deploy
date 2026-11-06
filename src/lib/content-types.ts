/**
 * ============================================================
 * Shared content view types — canonical contract between
 * the CMS (database), the public site, and the admin dashboard.
 * ============================================================
 * Collections marked "CMS-managed" are stored in SQLite and
 * editable from the admin dashboard (#/admin). Static defaults
 * live in src/lib/portfolio.ts and are used as fallbacks.
 */

export type PublishStatus = "draft" | "published" | "archived";

export type SocialLinkView = {
  label: string;
  href: string;
  handle?: string;
  verified?: boolean;
};

export type ServiceView = {
  id: string;
  title: string;
  description: string;
  icon: string; // lucide icon name
  features: string[];
};

export type ProjectView = {
  id: string;
  title: string;
  category: string;
  overview: string;
  problem?: string;
  role?: string;
  solution?: string;
  technologies: string[];
  results?: string;
  coverImage?: string;
  repoUrl?: string;
  liveUrl?: string;
  featured: boolean;
};

export type VolunteeringView = {
  id: string;
  title: string;
  organization: string;
  role: string;
  category: string;
  period: string;
  location?: string;
  description: string;
  impact?: string;
  images: string[];
  postLinks: string[];
};

export type ExperienceView = {
  id: string;
  title: string;
  org: string;
  type: string;
  period: string;
  points: string[];
};

export type EducationView = {
  id: string;
  title: string;
  institution: string;
  kind: "degree" | "certification" | "training";
  period?: string;
  detail?: string;
  credentialUrl?: string;
};

export type SkillGroupView = {
  id: string;
  title: string;
  skills: string[];
};

export type TestimonialView = {
  id: string;
  name: string;
  role: string;
  organization?: string;
  quote: string;
  source?: string;
};

export type SiteSettingsView = {
  metaTitle?: string;
  metaDescription?: string;
  heroHeadline?: string;
  announcement?: string;
  contactEmail?: string;
};

export type SiteContent = {
  services: ServiceView[];
  projects: ProjectView[];
  volunteering: VolunteeringView[];
  experience: ExperienceView[];
  education: EducationView[];
  skills: SkillGroupView[];
  testimonials: TestimonialView[];
  socials: SocialLinkView[];
  settings: SiteSettingsView;
};
