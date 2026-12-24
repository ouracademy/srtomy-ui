import { fetchPublicPlans } from "./(api)/publicPlans";
import { LandingPage } from "./landing/LandingPage";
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
  // The prices exist only in srtomy-api (its plan templates).
  const catalog = await fetchPublicPlans();
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replaceAll("<", String.raw`\u003c`),
        }}
      />
      <LandingPage catalog={catalog} />
    </>
  );
}
