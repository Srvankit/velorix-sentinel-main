import { createFileRoute } from "@tanstack/react-router";

import {
  About,
  AiFeatures,
  CtaBanner,
  Faq,
  Features,
  Footer,
  Hero,
  Navbar,
  Pricing,
  Screenshots,
  Stats,
  Workflow,
} from "@/components/landing";

import { APP_DESCRIPTION, APP_NAME, APP_TAGLINE } from "@/utils/constants";

const TITLE = `${APP_NAME} — ${APP_TAGLINE}`;
const DESCRIPTION = APP_DESCRIPTION;

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: "/" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
  component: LandingPage,
});

function LandingPage() {
  return (
    <div className="min-h-dvh bg-background">
      <Navbar />
      <main>
        <Hero />
        <Features />
        <Workflow />
        <AiFeatures />
        <Screenshots />
        <Stats />
        <About />
        <Pricing />
        <Faq />
        <CtaBanner />
      </main>
      <Footer />
    </div>
  );
}
