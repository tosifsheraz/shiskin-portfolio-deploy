"use client";

import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import {
  Award,
  BookOpen,
  Check,
  Cloud,
  CloudCog,
  Code2,
  Compass,
  Container,
  Cpu,
  Database,
  GitBranch,
  Globe,
  GraduationCap,
  Handshake,
  LifeBuoy,
  Rocket,
  ServerCog,
  ShieldCheck,
  Sparkles,
  Workflow,
  Wrench,
} from "lucide-react";
import { SectionHeading } from "@/components/portfolio/section-heading";
import type { ServiceView } from "@/lib/content-types";

const EASE: [number, number, number, number] = [0.21, 0.47, 0.32, 0.98];

/**
 * Maps the CMS `icon` string to a lucide icon. Covers both the icon
 * names used by the original static services and common lucide names;
 * anything unknown falls back to Sparkles.
 */
const serviceIcons: Record<string, LucideIcon> = {
  // Static service ids (legacy fallbacks)
  "cloud-infrastructure": Cloud,
  containers: Container,
  "cicd-gitops": Workflow,
  "devops-troubleshooting": Wrench,
  "web-software": Globe,
  consulting: Compass,
  training: GraduationCap,
  // Lucide icon names (kebab-case, as stored in the CMS)
  award: Award,
  "book-open": BookOpen,
  check: Check,
  cloud: Cloud,
  "cloud-cog": CloudCog,
  code: Code2,
  "code-2": Code2,
  compass: Compass,
  container: Container,
  cpu: Cpu,
  database: Database,
  "git-branch": GitBranch,
  globe: Globe,
  "graduation-cap": GraduationCap,
  handshake: Handshake,
  "life-buoy": LifeBuoy,
  rocket: Rocket,
  "server-cog": ServerCog,
  server: ServerCog,
  "shield-check": ShieldCheck,
  sparkles: Sparkles,
  workflow: Workflow,
  wrench: Wrench,
};

export function Services({ services }: { services: ServiceView[] }) {
  return (
    <section id="services" className="py-20 md:py-28" aria-label="Services offered">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Services"
          title="What I can do for you"
          description="Problem-first engagement types. Every service starts from the challenge you are facing — and ends with a deliverable you can rely on in production."
        />

        <div className="grid gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3">
          {services.map((service, i) => {
            const Icon = serviceIcons[service.icon] ?? Sparkles;
            return (
              <motion.article
                key={service.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.55, delay: 0.06 * (i % 3), ease: EASE }}
                className="card-sheen flex flex-col rounded-2xl border border-border bg-card p-6 transition-colors hover:border-primary/40"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>

                <h3 className="mt-4 font-display text-base font-semibold leading-snug text-foreground">
                  {service.title}
                </h3>

                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {service.description}
                </p>

                {service.features.length > 0 && (
                  <ul className="mb-2 mt-4 space-y-1.5">
                    {service.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground"
                      >
                        <Check
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary"
                          aria-hidden="true"
                        />
                        {feature}
                      </li>
                    ))}
                  </ul>
                )}
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
