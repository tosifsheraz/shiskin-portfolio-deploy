"use client";

import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import {
  ArrowUpRight,
  Award,
  BadgeCheck,
  BookOpen,
  Bot,
  Building2,
  GraduationCap,
  HeartHandshake,
  Linkedin,
  Map,
  Mountain,
  Rocket,
  Users,
} from "lucide-react";
import { SectionHeading } from "@/components/portfolio/section-heading";
import { education as educationContent } from "@/lib/portfolio";
import type { EducationView } from "@/lib/content-types";

const EASE: [number, number, number, number] = [0.21, 0.47, 0.32, 0.98];

const focusIcons = [Rocket, Linkedin, Bot, Map];
const communityIcons = [Users, Mountain, Building2, HeartHandshake];

const kindMeta: Record<EducationView["kind"], { icon: LucideIcon; label: string }> = {
  degree: { icon: GraduationCap, label: "Degree" },
  certification: { icon: BadgeCheck, label: "Certification" },
  training: { icon: BookOpen, label: "Training" },
};

/** Renders `text` with the first occurrence of `word` in accent gradient. */
function AccentWord({ text, word }: { text: string; word: string }) {
  const index = text.indexOf(word);
  if (index === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, index)}
      <span className="text-gradient-accent">{word}</span>
      {text.slice(index + word.length)}
    </>
  );
}

export function Education({ education }: { education: EducationView[] }) {
  const degrees = education.filter((entry) => entry.kind === "degree");
  const credentials = education.filter((entry) => entry.kind !== "degree");

  return (
    <section
      id="education"
      className="border-y border-border/60 bg-muted/30 py-20 md:py-28"
      aria-label="Education, certifications and digital education"
    >
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={educationContent.eyebrow}
          title={educationContent.title}
          description={educationContent.intro}
        />

        {/* --------------------------- Focus areas --------------------------- */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {educationContent.focusAreas.map((area, i) => {
            const Icon = focusIcons[i % focusIcons.length];
            return (
              <motion.div
                key={area.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.55, delay: 0.06 * i, ease: EASE }}
                className="rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary/40"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-sm font-semibold leading-snug text-foreground">
                  {area.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {area.body}
                </p>
              </motion.div>
            );
          })}
        </div>

        {/* ------------------------- Community panel ------------------------- */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.55, delay: 0.1, ease: EASE }}
          className="card-sheen relative mt-14 overflow-hidden rounded-3xl border border-border bg-card p-8 md:p-10"
        >
          <div
            className="pointer-events-none absolute -left-20 -top-20 h-56 w-56 rounded-full bg-primary/10 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative">
            <span className="inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
              <span className="h-px w-8 bg-primary/60" aria-hidden="true" />
              {educationContent.community.eyebrow}
            </span>
            <h3 className="mt-4 max-w-2xl font-display text-2xl font-semibold leading-tight tracking-tight text-foreground md:text-3xl">
              <AccentWord text={educationContent.community.title} word="ecosystem" />
            </h3>

            <div className="mt-8 grid gap-6 sm:grid-cols-2 md:gap-8">
              {educationContent.community.points.map((point, i) => {
                const Icon = communityIcons[i % communityIcons.length];
                return (
                  <div key={point.title} className="flex items-start gap-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h4 className="font-display text-sm font-semibold text-foreground">
                        {point.title}
                      </h4>
                      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                        {point.body}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.div>

        {/* ------------------- Education & Certifications ------------------- */}
        {education.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.55, delay: 0.08, ease: EASE }}
            className="mt-14"
          >
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h3 className="font-display text-xl font-semibold tracking-tight text-foreground md:text-2xl">
                  Education &amp; Certifications
                </h3>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  Verified degrees, certifications, and professional training.
                </p>
              </div>
              <span className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
                {education.length} entries
              </span>
            </div>

            {/* Degree — featured card */}
            {degrees.map((entry) => (
              <article
                key={entry.id}
                className="card-sheen relative mt-5 overflow-hidden rounded-2xl border border-primary/25 bg-card p-6 md:p-8"
              >
                <div
                  className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-primary/10 blur-3xl"
                  aria-hidden="true"
                />
                <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <GraduationCap className="h-7 w-7" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-primary px-3 py-0.5 text-[11px] font-semibold text-primary-foreground">
                        Degree in progress
                      </span>
                      {entry.period ? (
                        <span className="rounded-full border border-border px-2.5 py-0.5 text-[11px] text-muted-foreground">
                          {entry.period}
                        </span>
                      ) : null}
                    </div>
                    <h4 className="mt-3 font-display text-lg font-semibold leading-snug text-foreground md:text-xl">
                      {entry.title}
                    </h4>
                    <p className="mt-1 text-sm font-medium text-foreground/85">
                      {entry.institution}
                    </p>
                    {entry.detail ? (
                      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                        {entry.detail}
                      </p>
                    ) : null}
                    {entry.credentialUrl ? (
                      <a
                        href={entry.credentialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-3.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                      >
                        <Award className="h-3.5 w-3.5" aria-hidden="true" />
                        View credential
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    ) : null}
                  </div>
                </div>
              </article>
            ))}

            {/* Certifications & training — grid */}
            {credentials.length > 0 && (
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {credentials.map((entry, i) => {
                  const meta = kindMeta[entry.kind] ?? kindMeta.certification;
                  const KindIcon = meta.icon;
                  return (
                    <motion.article
                      key={entry.id}
                      initial={{ opacity: 0, y: 24 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, margin: "-60px" }}
                      transition={{ duration: 0.55, delay: 0.05 * (i % 3), ease: EASE }}
                      className="flex flex-col rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary/40"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                          <KindIcon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-medium text-secondary-foreground">
                          {meta.label}
                        </span>
                      </div>
                      <h4 className="mt-3.5 font-display text-sm font-semibold leading-snug text-foreground">
                        {entry.title}
                      </h4>
                      <p className="mt-0.5 text-xs font-medium text-foreground/70">
                        {entry.institution}
                      </p>
                      {entry.period ? (
                        <p className="mt-2 text-xs text-muted-foreground">{entry.period}</p>
                      ) : null}
                      {entry.detail ? (
                        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                          {entry.detail}
                        </p>
                      ) : null}
                      {entry.credentialUrl ? (
                        <div className="mt-auto pt-4">
                          <a
                            href={entry.credentialUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                          >
                            <Award className="h-3.5 w-3.5" aria-hidden="true" />
                            View credential
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        </div>
                      ) : null}
                    </motion.article>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}
      </div>
    </section>
  );
}
