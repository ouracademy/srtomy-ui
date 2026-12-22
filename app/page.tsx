import { fetchPublicPlans } from "./(api)/publicPlans";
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
  const plansAndPayments = flags.release_plans_and_payments ?? false;
  // The prices exist only in srtomy-api; they are read only when shown.
  const catalog = plansAndPayments ? await fetchPublicPlans() : undefined;
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replaceAll("<", String.raw`\u003c`),
        }}
      />
      <LandingPage plansAndPayments={plansAndPayments} catalog={catalog} />
    </>
  );
}
