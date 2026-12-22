# Third-party design skills

Copied on 2026-12-22. Why these and why without Impeccable's engine: ADR 0004 in `docs/adr/`.

| Skill                   | Source                                                                                                                                                                           | Commit                                     | License                                                           |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------- |
| `frontend-design`       | [anthropics/skills](https://github.com/anthropics/skills), `skills/frontend-design`                                                                                              | `c82f95bc9d46711013adb11f692bcd915f559ce0` | Apache-2.0, `frontend-design/LICENSE.txt`                         |
| `web-design-guidelines` | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills), `skills/web-design-guidelines`                                                                          | `18e8440f8e9eebe072fe1617bf19af957e942a97` | MIT, as its README says (that repository has no license file)     |
| its bundled rules       | [vercel-labs/web-interface-guidelines](https://github.com/vercel-labs/web-interface-guidelines), `command.md`                                                                    | `434b7f91364665f2f733b310ec54809bf8f37937` | MIT, `web-design-guidelines/LICENSE`                              |
| `impeccable`            | [pbakaus/impeccable](https://github.com/pbakaus/impeccable), `.claude/skills/impeccable` (only `SKILL.md` and `reference/`), plus `LICENSE` and `NOTICE.md` from its root folder | `e5dff61ece40654c2c8e7eb0b8149eab3c3b25f7` | Apache-2.0, `impeccable/LICENSE`; notices, `impeccable/NOTICE.md` |

The only change to the copied files is one paragraph in `impeccable/SKILL.md` that says the engine is not included.

The addy skills (`accessibility-engineering`, `frontend-ui-engineering`, `performance-optimization`, `security-and-hardening`) come from [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills); the other folders are ours.

To update a copy, replace its folder with the newer version, read the diff (skills are instructions an agent follows) and change its commit here.
