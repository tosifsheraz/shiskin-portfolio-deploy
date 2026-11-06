"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Building2,
  CalendarDays,
  HeartHandshake,
  MapPin,
  Mountain,
  Sparkles,
  Users,
} from "lucide-react";
import { SectionHeading } from "@/components/portfolio/section-heading";
import { CmsImage } from "@/components/portfolio/cms-image";
import {
  education,
  volunteeringCategories,
  volunteeringSection,
} from "@/lib/portfolio";
import type { VolunteeringView } from "@/lib/content-types";

const EASE: [number, number, number, number] = [0.21, 0.47, 0.32, 0.98];

const highlightIcons = [Users, Mountain, Building2, HeartHandshake];

function hostOf(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export function Volunteering({ volunteering }: { volunteering: VolunteeringView[] }) {
  const isEmpty = volunteering.length === 0;

  // Categories present in the data, ordered by the canonical taxonomy.
  const presentCategories = useMemo(() => {
    const order = new Map<string, number>(
      volunteeringCategories.map((c, i): [string, number] => [c, i])
    );
    return Array.from(new Set(volunteering.map((v) => v.category))).sort(
      (a, b) =>
        (order.get(a) ?? volunteeringCategories.length) -
        (order.get(b) ?? volunteeringCategories.length)
    );
  }, [volunteering]);

  const [active, setActive] = useState<string>("All");
  const filtered =
    active === "All" ? volunteering : volunteering.filter((v) => v.category === active);

  const chipClass = (isActive: boolean) =>
    isActive
      ? "rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground transition-colors"
      : "rounded-full border border-border bg-card px-4 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground";

  return (
    <section
      id="community"
      className="border-y border-border/60 bg-muted/30 py-20 md:py-28"
      aria-label="Volunteering and community impact"
    >
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={volunteeringSection.eyebrow}
          title={volunteeringSection.title}
          description={volunteeringSection.intro}
        />

        {isEmpty ? (
          /* ------------------------ Empty state ------------------------ */
          <div>
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label="Activity categories — taxonomy preview"
            >
              {volunteeringCategories.map((category) => (
                <button
                  key={category}
                  type="button"
                  disabled
                  aria-disabled="true"
                  className="cursor-not-allowed rounded-full border border-dashed border-border px-4 py-1.5 text-xs font-medium text-muted-foreground/60"
                >
                  {category}
                </button>
              ))}
            </div>

            <motion.h3
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.55, delay: 0.06, ease: EASE }}
              className="mt-12 text-xs font-semibold uppercase tracking-[0.18em] text-foreground/70"
            >
              Impact highlights
            </motion.h3>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {education.community.points.map((point, i) => {
                const Icon = highlightIcons[i % highlightIcons.length];
                return (
                  <motion.div
                    key={point.title}
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-60px" }}
                    transition={{ duration: 0.55, delay: 0.06 * i, ease: EASE }}
                    className="card-sheen rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary/40"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h4 className="mt-4 font-display text-sm font-semibold text-foreground">
                      {point.title}
                    </h4>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                      {point.body}
                    </p>
                  </motion.div>
                );
              })}
            </div>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.55, delay: 0.1, ease: EASE }}
              className="mt-8 flex items-start gap-3 rounded-2xl border border-dashed border-border bg-card/60 p-5"
            >
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <p className="text-sm leading-relaxed text-muted-foreground">
                {volunteeringSection.emptyNote}
              </p>
            </motion.div>
          </div>
        ) : (
          /* ----------------------- Populated feed ----------------------- */
          <>
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.55, ease: EASE }}
              className="flex flex-wrap gap-2"
              role="group"
              aria-label="Filter activities by category"
            >
              {["All", ...presentCategories].map((category) => {
                const isActive = category === active;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setActive(category)}
                    aria-pressed={isActive}
                    className={chipClass(isActive)}
                  >
                    {category}
                  </button>
                );
              })}
            </motion.div>

            <motion.ol
              layout
              className="relative mt-10 max-w-3xl space-y-10 border-l-2 border-primary/40 pl-6"
            >
              <AnimatePresence mode="popLayout">
                {filtered.map((item, i) => (
                  <motion.li
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    transition={{ duration: 0.4, delay: 0.05 * (i % 3), ease: EASE }}
                    className="relative"
                  >
                    {/* Timeline dot — centered on the gold accent line */}
                    <span
                      className="absolute -left-[33px] top-1 h-4 w-4 rounded-full border-2 border-primary bg-background"
                      aria-hidden="true"
                    />

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">
                        {item.category}
                      </span>
                      <span className="rounded-full border border-border px-2.5 py-0.5 text-[11px] text-muted-foreground">
                        {item.period}
                      </span>
                    </div>

                    <h3 className="mt-3 font-display text-base font-semibold leading-snug text-foreground">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-sm font-medium text-foreground/90">
                      {item.organization} · {item.role}
                    </p>
                    {item.location ? (
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                        <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                        {item.location}
                      </p>
                    ) : null}

                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                      {item.description}
                    </p>

                    {item.impact ? (
                      <div className="mt-4 rounded-r-xl border-l-2 border-primary bg-primary/5 px-4 py-3">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
                          Impact
                        </p>
                        <p className="mt-1 text-sm leading-relaxed text-foreground/85">
                          {item.impact}
                        </p>
                      </div>
                    ) : null}

                    {item.images.length > 0 && (
                      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {item.images.slice(0, 6).map((img, imgIndex) => (
                          <div
                            key={`${item.id}-${imgIndex}`}
                            className="relative aspect-[4/3] overflow-hidden rounded-lg border border-border/60"
                          >
                            <CmsImage
                              src={img}
                              alt={`${item.title} — activity photo ${imgIndex + 1}`}
                              sizes="(max-width: 640px) 45vw, 220px"
                              className="object-cover"
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    {item.postLinks.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {item.postLinks.map((link, linkIndex) => (
                          <a
                            key={`${item.id}-${linkIndex}`}
                            href={link}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Related post — ${hostOf(link)}`}
                            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                          >
                            Related post
                            <ArrowUpRight
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          </a>
                        ))}
                      </div>
                    )}
                  </motion.li>
                ))}
              </AnimatePresence>
            </motion.ol>
          </>
        )}
      </div>
    </section>
  );
}
