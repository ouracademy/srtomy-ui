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
    // One key for the whole plans and payments feature, declared in every repo
    // that reads it (ADR 0013 of srtomy-studio).
    key: "release_plans_and_payments",
    type: "release",
    defaultValue: false,
    ticket: "ouracademy/srtomy-api#212",
    expires: "2027-04-30",
    cleanupTicket: "ouracademy/srtomy-ui#282",
  },
  {
    // A church with a single location is that location; one key for every repo.
    key: "release_single_location",
    type: "release",
    defaultValue: false,
    ticket: "ouracademy/srtomy-ui#308",
    expires: "2027-04-30",
    cleanupTicket: "ouracademy/srtomy-ui#319",
  },
  {
    // The bell shows the notices of srtomy-api instead of the sign-ups.
    key: "release_notifications",
    type: "release",
    defaultValue: false,
    ticket: "ouracademy/srtomy-api#249",
    expires: "2027-04-30",
    cleanupTicket: "ouracademy/srtomy-ui#318",
  },
];
