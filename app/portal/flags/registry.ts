// The one place where feature flags are declared. `pnpm check:flags`
// (scripts/check-flags.mts) fails on a missing field, a default that is not
// off, a malformed key or an expired release flag.
//
// Keys are `<type>_<feature>` in lowercase snake case, without a repo prefix;
// an emergency switch is named for its emergency state: `ops_disable_<feature>`.
// Tickets are written `owner/repo#N`. A `release` flag also carries the day it
// expires (YYYY-MM-DD) and the ticket that removes it.

export type FlagType = "release" | "experiment" | "ops";

export type FlagDefinition = {
  key: string;
  type: FlagType;
  /** Every flag ships off, so new behaviour is dark until someone turns it on. */
  defaultValue: false;
  ticket: string;
  /** Only `release` flags. */
  expires?: string;
  /** Only `release` flags: the ticket that deletes the flag and its dead branch. */
  cleanupTicket?: string;
};

export const flagRegistry: readonly FlagDefinition[] = [
  {
    // «Exportar a Excel» on the people screen and the attendance tab.
    key: "release_excel_export",
    type: "release",
    defaultValue: false,
    ticket: "ouracademy/srtomy-ui#244",
    expires: "2027-03-14",
    cleanupTicket: "ouracademy/srtomy-ui#251",
  },
];
