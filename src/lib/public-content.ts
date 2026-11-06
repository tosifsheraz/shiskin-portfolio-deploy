import type { SiteContent, EducationView } from "@/lib/content-types";
import publishedData from "@/lib/published-content.json";

function normalizeEducationKind(kind: string): EducationView["kind"] {
  if (kind === "certification" || kind === "training") {
    return kind;
  }

  return "degree";
}

export const publicContent: SiteContent = {
  projects: publishedData.projects.map((project) => ({
    ...project,
    featured: Boolean(project.featured),
    coverImage: project.coverImage ?? undefined,
    repoUrl: project.repoUrl ?? undefined,
    liveUrl: project.liveUrl ?? undefined,
  })),

  services: publishedData.services,
  volunteering: [],
  experience: publishedData.experience,

  education: publishedData.education.map((item) => ({
    ...item,
    kind: normalizeEducationKind(item.kind),
    credentialUrl: item.credentialUrl ?? undefined,
  })),

  skills: publishedData.skills,
  testimonials: [],
  socials: publishedData.socials.map((social) => ({
    ...social,
    verified: Boolean(social.verified),
  })),
  settings: {},
};
