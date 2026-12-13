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

/** One line of a release's notes: a short bold name, then the detail. Text in `backticks` shows as code. */
export interface NoteItem {
  name: string;
  detail: string;
}

export interface BetaRelease {
  /** SemVer, without the leading v: "0.1.0-beta.1". */
  version: string;
  /** When testers get it, in words, while it is still coming. */
  expected: string;
  /** What the build is and what it is for, one short paragraph each. */
  summary: string[];
  whatsIn: NoteItem[];
  /** Switched off, coming later, or not set up for this build. */
  notIn: NoteItem[];
  knownIssues: NoteItem[];
  /** The first steps after installing, in order. */
  firstRun: string[];
  /** What is free and what is paid, as far as it touches testers. */
  freeAndPaid: string;
  /** What we most want to hear from testers of this build. */
  feedbackAsk: string;
}

export const BETA_RELEASES: BetaRelease[] = [
  {
    // No tester has beta-1 to beta-3: beta-1's publish step failed, beta-2 was
    // taken down before invites, and beta-3 was replaced by beta-4 for a saved
    // API key bug before invites went out. This entry is the first tester build,
    // from keel-agents/dashboard and core CHANGELOG.md [0.1.0-beta.4], Dec 10.
    version: "0.1.0-beta.4",
    expected: "For the private beta, from 14 December 2026",
    summary: [
      "The first tester build of Keel, for the private beta that starts 14 December 2026. Beta-1 to beta-3 were internal builds and never went to testers.",
      "Keel turns a coding task into a confirmed brief, hands it to the agent in your editor, and keeps a record of everything the agent read. This beta covers that context layer only, for VS Code with GitHub Copilot and Google Antigravity, on Windows. A Mac build follows once it is signed (see Known issues). We want to know whether it helps on your real work, and where it gets in the way.",
    ],
    whatsIn: [
      { name: "Context builder", detail: "turns a task into a brief with a goal, acceptance criteria, constraints and files. It lists the gaps an agent would otherwise guess, and won't confirm a brief with no goal or no acceptance criteria unless you accept that gap by name." },
      { name: "Context manager", detail: "products, domains, knowledge and data sources in one place. Instructions Keel extracts wait for a person to approve them before any agent sees them." },
      { name: "Context server for your editor", detail: "`keel mcp serve` gives your editor's agent Keel's tools to start a session, draft and confirm a brief, read context and report how the run went." },
      { name: "One-step editor setup", detail: "`keel mcp setup --check` connects VS Code and Antigravity to Keel and checks that the connection answers." },
      { name: "Briefs where your agent reads them", detail: "AGENTS.md for Copilot, and rules in `.agents/rules/` for Antigravity." },
      { name: "Read record and run outcomes", detail: "Quality, Context Trace lists every read and search the agent made in a session, and each run is marked completed, partial, failed or abandoned against what it read. `keel context trace <session-id>` shows the same from a terminal." },
      { name: "Connect a model", detail: "Setup's Connect a model step lists every kind of model together: a local server, Anthropic, OpenAI, Google, Hugging Face or any OpenAI-compatible server. Connecting one keeps the key on your computer and makes a test call. Until a model is connected, a banner says the labelled test stand-in is answering." },
      { name: "Skill manager", detail: "project skills, skill drafting, the security scan and persona skills. The app comes with Keel's skills catalog, records where each installed skill came from, and you can connect it to an existing skills registry instead." },
      { name: "Desktop app", detail: "an installer for Windows, with the backend built in. Terminals inside Keel run the `keel` command line with no Python installed. The Mac installers are built but on hold until they are signed." },
      { name: "Build info", detail: "the sidebar shows the version, and `keel --version` names the core build and any add-ons loaded." },
    ],
    notIn: [
      { name: "Switched off by default", detail: "the agent builder, requirements and work items, build sessions (Devin and others), evaluation, deployments and the built-in chat. They are in the app but hidden, and only an admin can switch them on. Please test with them off." },
      { name: "Coming in a later build", detail: "GitHub (onboarding repositories, and bringing issues and pull requests into a brief), and a VS Code extension that sets Keel up for you." },
      { name: "Built for the next beta", detail: "secret masking, per-agent access rules, injection flags and a tamper-evident read record, Zed and JetBrains in editor setup, and add-on switches. The What's next page in the docs lists them all." },
      { name: "Other editors", detail: "Cursor and Windsurf can read Keel's briefs, but this beta is set up and tested only for VS Code with Copilot and Antigravity." },
      { name: "No automatic updates", detail: "install a newer beta over the old one. Your `.keel` folder and settings are kept. Updates install themselves from version 1.0." },
      { name: "No usage data", detail: "Keel runs on your computer and sends nothing back to us. The read record stays in a file in your home folder, and model calls go only to the provider you set up, with your own key, or to a model on your machine." },
    ],
    knownIssues: [
      { name: "Unsigned installers", detail: "Windows warns on first launch, and the install steps below get you past it, once per build. Current macOS moves the unsigned Mac build to the Trash as malware, so the Mac build is on hold until Keel is signed and notarized." },
      { name: "Windows is slower than Mac", detail: "in our latest build tests Keel started in about 1.5 seconds on Windows and 0.8 seconds on Mac, and the slowest page on Windows, MCP, took about 1.4 seconds to open. Tell us if it feels slow on your machine." },
      { name: "Test mode without a model", detail: "with no model set up, answers come from test mode and say so. Add a model in Setup for real drafts." },
    ],
    firstRun: [
      "Keel creates a `.keel` folder in your home folder for settings, and opens on Setup if no model is set up.",
      "From a terminal inside Keel, run `keel mcp setup --check`, then restart your editor.",
      "In your editor's agent chat, ask for a task and tell the agent to use Keel. Then open Quality, Context Trace to see what it read.",
    ],
    freeAndPaid: "Everything in this beta is part of Keel's free core: the context builder, the context manager and the skill manager, with the skills registry connection. The beta app doesn't include any paid add-ons, and you don't need an account or a subscription to test it. The first paid add-on, a skill drift monitor that watches installed skills for changes from their source, comes later.",
    feedbackAsk: "We most want to hear whether a brief changed what your agent did, and whether you'd keep Keel switched on.",
  },
];

/** "out" once a tagged build's downloads are on the site, "coming" before. */
export function betaState(r: BetaRelease, tag: string | null = DOWNLOADS.tag): "out" | "coming" {
  return tag === `v${r.version}` ? "out" : "coming";
}
