import { Nav } from "@/components/site/Nav";
import { Footer } from "@/components/site/Footer";
import { RequestAccessForm } from "@/components/site/RequestAccessForm";
import { Hero } from "@/components/landing/Hero";
import {
  SourceStrip,
  ProblemSection,
  HowItWorks,
  BriefPreview,
  FeatureGrid,
  DemoPreview,
  CtaSection,
} from "@/components/landing/LandingSections";

export default function Home() {
  return (
    <div className="min-h-screen">
      <Nav />
      <main>
        <Hero />
        <SourceStrip />
        <ProblemSection />
        <HowItWorks />
        <BriefPreview />
        <FeatureGrid />
        <DemoPreview />
        <CtaSection>
          <div className="mx-auto mt-10 max-w-md">
            <p className="mono-label mb-2">Or request access for your own data</p>
            <RequestAccessForm />
          </div>
        </CtaSection>
      </main>
      <Footer />
    </div>
  );
}
