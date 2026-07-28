import { SiteFooter } from "@/components/site/footer";
import { SiteNav } from "@/components/site/nav";
import { Hero } from "@/components/sections/hero";
import { Specimen } from "@/components/sections/specimen";
import { HowItWorks } from "@/components/sections/how-it-works";
import { Trust } from "@/components/sections/trust";
import { Engineering } from "@/components/sections/engineering";

export default function HomePage() {
  return (
    <>
      <SiteNav />
      <main>
        <Hero />
        <Specimen />
        <HowItWorks />
        <Trust />
        <Engineering />
      </main>
      <SiteFooter />
    </>
  );
}
