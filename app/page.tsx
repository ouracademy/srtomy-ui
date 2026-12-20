import { LandingPage } from "./landing/LandingPage";
import { getFlagValues } from "./portal/flags/flagValues";
import { siteDescription, siteName, siteUrl } from "./site";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: siteName,
  url: siteUrl,
  description: siteDescription,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  inLanguage: "es",
};

export default async function Home() {
  const flags = await getFlagValues();
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replaceAll("<", String.raw`\u003c`),
        }}
      />
      <LandingPage
        plansAndPayments={flags.release_plans_and_payments ?? false}
      />
    </>
  );
}
