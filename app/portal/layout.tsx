import { IosInstallHint } from "../(components)/IosInstallHint";
import { FlagsProvider } from "./flags/FlagsProvider";
import { getFlagValues } from "./flags/flagValues";
import { PortalProviders } from "./PortalProviders";

export default async function PortalLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const flags = await getFlagValues();
  return (
    <FlagsProvider values={flags}>
      <PortalProviders>
        <IosInstallHint />
        {children}
      </PortalProviders>
    </FlagsProvider>
  );
}
