import { Navbar } from "@/components/portfolio/navbar";
import { Hero } from "@/components/portfolio/hero";
import { About } from "@/components/portfolio/about";
import { Company } from "@/components/portfolio/company";
import { Services } from "@/components/portfolio/services";
import { Projects } from "@/components/portfolio/projects";
import { Testimonials } from "@/components/portfolio/testimonials";
import { Freelancing } from "@/components/portfolio/freelancing";
import { Volunteering } from "@/components/portfolio/volunteering";
import { Education } from "@/components/portfolio/education";
import { Skills } from "@/components/portfolio/skills";
import { Experience } from "@/components/portfolio/experience";
import { Contact } from "@/components/portfolio/contact";
import { Footer } from "@/components/portfolio/footer";
import { publicContent } from "@/lib/public-content";
import { profile } from "@/lib/portfolio";

export default function Home() {
  const content = publicContent;

  const personJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.name,
    jobTitle: "Entrepreneur | Founder & CEO · Technology Leader",
    description: profile.intro,
    url: "https://coreeliteexperts.com/",
    image: profile.portrait,
    address: {
      "@type": "PostalAddress",
      addressRegion: "Gilgit-Baltistan",
      addressCountry: "PK",
    },
    knowsLanguage: profile.languages,
    knowsAbout: [
      "Entrepreneurship",
      "DevOps",
      "Cloud Computing",
      "AWS",
      "Azure",
      "Google Cloud Platform",
      "Docker",
      "Kubernetes",
      "CI/CD",
      "GitOps",
      "Digital Education",
      "Freelancing Mentorship",
    ],
    worksFor: {
      "@type": "Organization",
      name: "Core Elite Experts Pvt Ltd",
      url: "https://coreeliteexperts.com/",
    },
    alumniOf: {
      "@type": "CollegeOrUniversity",
      name: "Virtual University of Pakistan",
    },
    sameAs: content.socials.map((s) => s.href),
  };

  return (
    <div className="flex min-h-screen flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
      />
      <Navbar />
      <main className="flex-1">
        <Hero socials={content.socials} headline={content.settings.heroHeadline} />
        <About />
        <Company />
        <Services services={content.services} />
        <Projects projects={content.projects} />
        {content.testimonials.length > 0 && (
          <Testimonials testimonials={content.testimonials} />
        )}
        <Freelancing />
        <Volunteering volunteering={content.volunteering} />
        <Education education={content.education} />
        <Skills skills={content.skills} />
        <Experience experience={content.experience} />
        <Contact socials={content.socials} />
      </main>
      <Footer socials={content.socials} />
    </div>
  );
}
