/**
 * The Releases page's section for beta testers: each beta build, newest first,
 * with what is in it, what to expect, and how to tell us which build you have.
 *
 * Versions follow Keel's scheme (Semantic Versioning, `-beta.N` for tester
 * builds); the version is the one the app shows in its sidebar and `keel
 * --version` prints. The site itself isn't versioned: it deploys from `main`.
 *
 * A build shows as out only when `downloads.json` carries its tag, which the
 * tagged desktop build fills in (see `downloads.ts`); until then it shows as
 * coming. Write these words from keel-agents/dashboard's CHANGELOG.md, under the
 * same "Available only if usable today" rule as `releases.ts`. Never link an
 * installer here: the install guide does that.
 */
import { DOWNLOADS } from "./downloads";

export interface BetaRelease {
  /** SemVer, without the leading v: "0.1.0-beta.1". */
  version: string;
  /** When testers get it, in words, while it is still coming. */
  expected: string;
  summary: string;
  whatsIn: string[];
  knownLimits: string[];
}

export const BETA_RELEASES: BetaRelease[] = [
  {
    version: "0.1.0-beta.1",
    expected: "For the private beta, from 14 December 2026",
    summary: "The first release's scope: the context layer, for VS Code with Copilot and Google Antigravity.",
    whatsIn: [
      "The context builder: turns a task into a confirmed brief that blocks on gaps, then writes it for your editor.",
      "The context manager: products, domains, knowledge and data sources, and a trace of what each run read.",
      "keel mcp setup, which connects VS Code and Antigravity to Keel in one step.",
      "Desktop installers for macOS (Apple silicon and Intel) and Windows.",
    ],
    knownLimits: [
      "The installers aren't signed yet, so the first launch takes an extra step.",
      "No automatic updates: install a newer beta over the old one. Your settings are kept.",
      "GitHub, and the VS Code extension that sets Keel up for you, come in a later build.",
      "Features outside the first release stay switched off.",
    ],
  },
];

/** "out" once a tagged build's downloads are on the site, "coming" before. */
export function betaState(r: BetaRelease, tag: string | null = DOWNLOADS.tag): "out" | "coming" {
  return tag === `v${r.version}` ? "out" : "coming";
}
