/**
 * The help and install docs: page order for the sidebar, and the release each
 * planned item is promised for.
 *
 * Same rule as `integrations.ts` and `releases.ts`: a step is described as
 * working only if someone could do it with Keel today. Anything still being
 * built is shown with the `planned` badge and names the release it is planned
 * for. Facts come from the keelyard repository; each page's frontmatter names
 * the files it was checked against.
 */
export interface DocPage {
  slug: string;
  title: string;
  summary: string;
}

/**
 * What a planned item with no named release is promised for. Beta-1 and beta-2
 * are out, so naming the next beta would promise a date nobody has set.
 */
export const NEXT_RELEASE = "a later build";

/**
 * What an item merged on core's, pro's or the dashboard's main since the
 * current tester build is promised for. It is built and tested, but no tester
 * has it until the next beta is tagged, so it is not "In Keel today". When
 * that beta is out, mark these available and move them off the What's next page.
 */
export const NEXT_BETA = "the next beta build";

export const DOCS: DocPage[] = [
  { slug: "", title: "Overview", summary: "What Keel is, what the first release contains, and where to start." },
  { slug: "install", title: "Install", summary: "Prerequisites and installing the desktop app on macOS and Windows." },
  { slug: "models", title: "Set up a model", summary: "Connect the built-in model, Ollama, LM Studio or a hosted provider, and fix a failed test." },
  { slug: "editors", title: "Connect your editor", summary: "VS Code with Copilot and Google Antigravity, through Keel's context server." },
  { slug: "claude", title: "Use Keel in Claude", summary: "Keel's context and connectors in Claude Code and Claude Desktop, and what Claude on the web would need." },
  { slug: "getting-started", title: "Getting started", summary: "From a task to a confirmed brief to an agent working in your editor." },
  { slug: "read-record", title: "The read record", summary: "What Keel records about each read, where it lives, and how to see it." },
  { slug: "architecture", title: "Architecture", summary: "How the pieces fit: the engine, the recording seam, the ledger and the editors." },
  { slug: "mcp", title: "MCP connectors", summary: "How Keel reaches GitHub, Jira and the rest over MCP, and how every call is recorded." },
  { slug: "troubleshooting", title: "Troubleshooting", summary: "Fixes for the problems people meet first." },
  { slug: "faq", title: "FAQ", summary: "Short answers to the common questions." },
  { slug: "whats-next", title: "What's next", summary: "What is built for the next beta, and what is planned after it." },
];
