import type { Metadata, Viewport } from "next";
import { Geist_Mono, Inter, Sora } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/theme-provider";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://shiskin-portifilio.vercel.app"),
  title: {
    default:
      "Tosif Sheraz (Shiskin) — Entrepreneur · Founder & CEO of Core Elite Experts",
    template: "%s | Tosif Sheraz",
  },
  description:
    "Tosif Sheraz — known as Shiskin — is an entrepreneur and technology leader from Gilgit-Baltistan, Pakistan. As Founder & CEO of Core Elite Experts he builds technology businesses for international clients, teaches digital and freelancing skills as a digital educator, and engineers dependable DevOps & cloud solutions across AWS, Azure, Docker and Kubernetes.",
  keywords: [
    "Tosif Sheraz",
    "Shiskin",
    "Core Elite Experts",
    "Core Elite Experts CEO",
    "technology leader",
    "entrepreneur Pakistan",
    "DevOps engineer",
    "cloud engineer",
    "AWS",
    "Azure",
    "Google Cloud",
    "Docker",
    "Kubernetes",
    "CI/CD",
    "GitOps",
    "freelancer",
    "Fiverr",
    "Upwork",
    "digital educator",
    "freelancing mentor",
    "Gilgit-Baltistan",
  ],
  authors: [{ name: "Tosif Sheraz" }],
  creator: "Tosif Sheraz",
  openGraph: {
    title:
      "Tosif Sheraz (Shiskin) — Entrepreneur · Founder & CEO of Core Elite Experts",
    description:
      "Building companies, developing people, and engineering the technology that keeps them running. Technology leadership · Digital education · DevOps & cloud engineering.",
    siteName: "Tosif Sheraz — Personal Portfolio",
    type: "website",
    locale: "en_US",
    images: [
      {
        url: "/images/tosif-office.webp",
        width: 1166,
        height: 1349,
        alt: "Professional office portrait of Tosif Sheraz in a black suit before a 'Dream, Plan, Achieve' wall",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Tosif Sheraz (Shiskin) — Entrepreneur & Technology Leader",
    description:
      "Founder & CEO of Core Elite Experts. Building companies, developing people, and engineering reliable cloud systems.",
    images: ["/images/tosif-office.webp"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAFBFC" },
    { media: "(prefers-color-scheme: dark)", color: "#0A1428" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${sora.variable} ${geistMono.variable} font-sans antialiased bg-background text-foreground`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem={false}
          disableTransitionOnChange
        >
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
