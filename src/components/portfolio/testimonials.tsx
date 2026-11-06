"use client";

import { motion } from "framer-motion";
import { Quote } from "lucide-react";
import { SectionHeading } from "@/components/portfolio/section-heading";
import type { TestimonialView } from "@/lib/content-types";

const EASE: [number, number, number, number] = [0.21, 0.47, 0.32, 0.98];

export function Testimonials({ testimonials }: { testimonials: TestimonialView[] }) {
  return (
    <section id="testimonials" className="py-20 md:py-28" aria-label="Testimonials">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Testimonials"
          title="Kind words from people I've worked with"
          description="Feedback shared by clients, collaborators and community members."
        />

        <div className="grid gap-4 md:grid-cols-2 md:gap-6 lg:grid-cols-3">
          {testimonials.map((testimonial, i) => (
            <motion.figure
              key={testimonial.id}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.55, delay: 0.06 * (i % 3), ease: EASE }}
              className="card-sheen flex flex-col rounded-2xl border border-border bg-card p-6 transition-colors hover:border-primary/40"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Quote className="h-5 w-5" aria-hidden="true" />
              </span>

              <blockquote className="mt-4 flex-1">
                <p className="text-sm leading-relaxed text-foreground/90">
                  &ldquo;{testimonial.quote}&rdquo;
                </p>
              </blockquote>

              <figcaption className="mt-5 border-t border-border/60 pt-4">
                <p className="font-display text-sm font-semibold text-foreground">
                  {testimonial.name}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {testimonial.role}
                  {testimonial.organization ? ` @ ${testimonial.organization}` : ""}
                </p>
                {testimonial.source ? (
                  <span className="mt-3 inline-flex rounded-full border border-border px-2.5 py-0.5 text-[11px] text-muted-foreground">
                    {testimonial.source}
                  </span>
                ) : null}
              </figcaption>
            </motion.figure>
          ))}
        </div>
      </div>
    </section>
  );
}
