import type { Metadata } from 'next';
import { Navbar } from '@/components/navbar';
import { Hero } from '@/components/hero';
import { HowItWorks } from '@/components/how-it-works';
import { UseCasesBento } from '@/components/use-cases-bento';
import { FeaturesGrid } from '@/components/features-grid';
import { Pricing } from '@/components/pricing';
import { FAQ } from '@/components/faq';
import { CtaBanner } from '@/components/cta-banner';
import { Footer } from '@/components/footer';
import { SITE_SEO, getHomeJsonLd } from '@/lib/seo';

export const metadata: Metadata = {
  title: {
    absolute: SITE_SEO.title,
  },
  description: SITE_SEO.description,
  alternates: {
    canonical: SITE_SEO.url,
  },
};

export default function Home() {
  const jsonLd = getHomeJsonLd();

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground antialiased selection:bg-zinc-950 selection:text-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Navbar />
      <div className="w-full max-w-[1200px] mx-auto bg-grid-pattern relative border-x border-black/[0.04]">
        <main className="flex-1">
          <Hero />
          <HowItWorks />
          <UseCasesBento />
          <FeaturesGrid />
          <Pricing />
          <FAQ />
          <CtaBanner />
        </main>
      </div>
      <Footer />
    </div>
  );
}
