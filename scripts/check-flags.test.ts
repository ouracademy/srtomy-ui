import { describe, expect, it } from "vitest";

import { problems } from "./check-flags.mjs";

const release = {
  key: "release_share_dialog",
  type: "release",
  defaultValue: false,
  ticket: "ouracademy/srtomy-ui#1",
  expires: "2027-01-31",
  cleanupTicket: "ouracademy/srtomy-ui#2",
};
const today = "2026-12-06";

describe("flag registry check", () => {
  it("accepts a complete release flag and an emergency switch", () => {
    expect(
      problems(
        [
          release,
          {
            key: "ops_disable_assistant",
            type: "ops",
            defaultValue: false,
            ticket: "ouracademy/srtomy-ui#3",
          },
        ],
        today,
      ),
    ).toEqual([]);
  });

  it("rejects a default that is not off", () => {
    expect(problems([{ ...release, defaultValue: true }], today)).toEqual([
      "«release_share_dialog»: the default value must be false",
    ]);
  });

  it("rejects a release flag that passed its expiry date", () => {
    expect(problems([{ ...release, expires: "2026-12-05" }], today)).toEqual([
      "«release_share_dialog»: expired on 2026-12-05: remove it or fix its ticket",
    ]);
  });

  it("rejects missing fields", () => {
    expect(
      problems([{ ...release, ticket: undefined, expires: undefined }], today),
    ).toEqual([
      "«release_share_dialog»: ticket is missing (owner/repo#N)",
      "«release_share_dialog»: a release flag needs an expires date (YYYY-MM-DD)",
    ]);
    expect(
      problems([{ ...release, cleanupTicket: undefined }], today),
    ).toHaveLength(1);
  });

  it("rejects a bad key, a type mismatch and a repo prefix", () => {
    expect(problems([{ ...release, key: "ShareDialog" }], today)).toHaveLength(
      1,
    );
    expect(
      problems([{ ...release, key: "experiment_share_dialog" }], today),
    ).toEqual(["«experiment_share_dialog»: the key must start with its type"]);
    expect(
      problems([{ ...release, key: "srtomy_ui_share" }], today),
    ).toHaveLength(1);
  });

  it("names an ops flag by its emergency state", () => {
    const ops = { ...release, type: "ops", key: "ops_assistant" };
    expect(problems([ops], today)).toEqual([
      "«ops_assistant»: an ops flag is named for its emergency state: ops_disable_<feature>",
    ]);
  });

  it("rejects an unknown type and a duplicate key", () => {
    expect(problems([{ ...release, type: "perm" }], today)).toContain(
      "«release_share_dialog»: type must be release, experiment or ops",
    );
    expect(problems([release, release], today)).toEqual([
      "«release_share_dialog»: the key is declared twice",
    ]);
  });
});
