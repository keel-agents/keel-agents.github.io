/**
 * What Keel does, grouped into the capabilities a buyer would recognise.
 *
 * Which features exist, what they are called and whether they are verified is
 * not decided here. It comes from `capability-status.json`, which keelyard's
 * integration suite writes from its capability catalog and sends here as a pull
 * request after each green run on its main branch. This file adds only the words:
 * a tagline and summary per capability and a sentence per feature, keyed by the
 * catalog's ids. A catalogued feature with no sentence here, or a sentence for a
 * feature the catalog does not have, fails the build.
 *
 * Every feature also names its `evidence`: the path in the keelyard repository
 * where it is implemented. That field is not shown on the site (the product
 * repo is not public); it is there so whoever edits this file can check a claim
 * before keeping it. Roadmap items belong in integrations.ts as "planned".
 */
import STATUS from "./capability-status.json" with { type: "json" };

export type Surface = "cli" | "api" | "ui";
export type SurfaceStatus = "pass" | "fail" | "not-run" | "not-covered";

export interface Feature {
  id: string;
  name: string;
  detail: string;
  /** keelyard path that implements it. Not rendered. */
  evidence: string;
  /** What the integration suite found, per surface the feature claims. */
  surfaces: Partial<Record<Surface, SurfaceStatus>>;
  /** Every surface it claims ran and passed. Never true for a feature claiming none. */
  verified: boolean;
  /** In the app but switched off on a fresh install until an admin turns it on. */
  offByDefault: boolean;
  /** Part of a paid add-on (keel-agents/pro), not the free core. */
  paidAddon: boolean;
}

export interface Capability {
  id: string;
  name: string;
  tagline: string;
  summary: string;
  features: Feature[];
  /** Where a user meets it: CLI command groups and dashboard pages. */
  cli: string[];
  dashboard: string[];
  /** Every feature is switched off on a fresh install. */
  offByDefault: boolean;
}

export interface Prose {
  tagline: string;
  summary: string;
  features: Record<string, { detail: string; evidence: string }>;
  cli: string[];
  dashboard: string[];
}

export const PROSE: Record<string, Prose> = {
  "context-lifecycle": {
    tagline: "Context that is drawn from sources, reviewed by a person, and kept true.",
    summary:
      "A domain's context is built from its repositories, documentation and tickets, reviewed before an agent sees it, scored for readiness, and watched for drift for as long as it is in use.",
    features: {
      "domain-onboarding": { detail: "Create a domain, link its repositories and documentation, and generate its context repository in one flow.", evidence: "agentic-cli/src/agentic_cli/commands/domain.py" },
      "reviewed-extraction": { detail: "Instructions extracted from sources wait for a person to approve them, and every file records where its content came from.", evidence: "agentic-cli/src/agentic_cli/commands/domain_onboarding.py" },
      "nothing-invented": { detail: "Filler is never served as context, and an instruction carrying a name, an email or a credential is held back rather than written down.", evidence: "agentic-cli/src/agentic_cli/commands/domain_onboarding.py" },
      "readiness-score": { detail: "Eight dimensions answering one question: could a competent new teammate ship from this domain?", evidence: "agentic-cli/src/agentic_cli/commands/domain_onboarding.py" },
      "semantic-drift": { detail: "When a source changes, see whether each approved instruction is unchanged, reworded, contradicted or no longer supported.", evidence: "agentic-cli/src/agentic_cli/commands/domain_onboarding.py" },
      "fan-out-review-queue": { detail: "One source change, planned across every domain that uses it, with the decisions it needs routed to each domain's recorded owner.", evidence: "agentic-cli/src/agentic_cli/commands/domain_onboarding.py" },
      "template-drift": { detail: "Tell a template change from a local edit, and upgrade generated files without losing either.", evidence: "agentic-cli/src/agentic_cli/meta_repo/template_drift.py" },
      "portable-context": { detail: "Render a domain's reviewed knowledge into a bundle an agent can take with it.", evidence: "agentic-cli/src/agentic_cli/context/portable.py" },
      "context-intake": { detail: "Before an agent starts, turn a one-line request into a goal, acceptance criteria, constraints and scope, list what the agent would otherwise have to guess, and have a person confirm it. The confirmed brief is then written into AGENTS.md or Antigravity's rule files, where the IDE's agent reads it on its own.", evidence: "agentic-cli/src/agentic_cli/context/intake.py" },
      "context-mcp-server": { detail: "Serve a domain's context to any IDE agent over MCP, so each read the agent makes is recorded under its own session, along with how the session ended.", evidence: "agentic-cli/src/agentic_cli/context/server.py" },
      "editor-setup": { detail: "One command adds Keel to VS Code's or Antigravity's MCP settings. It changes only Keel's own entry, leaves the editor's other servers as they were, and takes the entry out again on request. Zed and JetBrains join in the next beta build, and Keel's own tests cover only VS Code and Antigravity so far.", evidence: "agentic-cli/src/agentic_cli/context/editors.py" },
    },
    cli: ["keel domain", "keel domain template", "keel context", "keel mcp serve", "keel mcp setup"],
    dashboard: ["Domain onboarding", "Snapshots"],
  },
  knowledge: {
    tagline: "One body of knowledge, shared across products and searchable by agents.",
    summary:
      "Ingest documents and code into a knowledge graph, organise it into knowledge domains that several products can draw on, and give agents named search indexes to query.",
    features: {
      "kg-ingest": { detail: "Ingest documents and code in the background and follow progress, with coverage reported per domain.", evidence: "agentic-cli/src/agentic_cli/kg/async_ingest.py" },
      graphs: { detail: "Browse what the graph knows alongside the structure of the code itself.", evidence: "agentic-cli/src/agentic_cli/kg/graphify_integration.py" },
      "knowledge-domains": { detail: "Payments or Identity knowledge, owned by no single product and read by every product that needs it.", evidence: "agentic-cli/src/agentic_cli/commands/knowledge_domain.py" },
      retrievers: { detail: "Named search indexes agents bind to. Full-text indexes build locally with no server.", evidence: "agentic-cli/src/agentic_cli/indexing.py" },
      "data-sources": { detail: "Register the systems knowledge comes from and see what has been indexed from each.", evidence: "agentic-cli/src/agentic_cli/commands/data.py" },
      "okf-export": { detail: "Export knowledge as Markdown bundles in the Open Knowledge Format, with provenance kept.", evidence: "agentic-cli/src/agentic_cli/kg/okf/exporter.py" },
      "devin-knowledge": { detail: "Push a domain's exported knowledge to Devin, and see what Devin already holds for it.", evidence: "agentic-cli/src/agentic_cli/kg/okf/devin.py" },
      "enterprise-search": { detail: "Search your organisation's documents through Glean from the command line.", evidence: "agentic-cli/src/agentic_cli/commands/glean.py" },
      "portfolio-map": { detail: "Products, the knowledge they draw on, and the delivery scopes and projects under them, with unrecorded links reported rather than guessed.", evidence: "agentic-cli/src/agentic_cli/portfolio.py" },
    },
    cli: ["keel kg", "keel knowledge-domain", "keel retriever", "keel data", "keel product"],
    dashboard: ["Knowledge", "Graph", "Knowledge domains", "Retrievers", "Data sources", "Portfolio"],
  },
  "agent-builder": {
    tagline: "Build your own agents from templates, tools and your knowledge.",
    summary:
      "Start an agent project from a template, wire in tools, models and retrievers on a canvas, then run, test and deploy it.",
    features: {
      templates: { detail: "Six starting points on Google ADK and LangGraph: basic, PR reviewer, retrieval (RAG), scrum master, multi-agent and conversational.", evidence: "agentic-cli/src/agentic_cli/templates/scaffolds.py" },
      "tool-library": { detail: "Ready-made tools for Jira, Confluence and Slack, file processing, text analysis and calculation.", evidence: "agentic-cli/src/agentic_cli/commands/agent_tool.py" },
      "project-canvas": { detail: "Compose agents, models, tools, retrievers and databases visually, and validate the project before it runs.", evidence: "dashboard/frontend/src/pages/ProjectCanvas.tsx" },
      "run-and-test": { detail: "Start, stop, test and read the logs of agents from the CLI or dashboard.", evidence: "agentic-cli/src/agentic_cli/commands/agent.py" },
      deployments: { detail: "Track where each agent project is deployed.", evidence: "dashboard/backend/src/api/deployments.py" },
    },
    cli: ["keel project", "keel agent", "keel agent-template", "keel agent-tool"],
    dashboard: ["Quickstart", "Project canvas", "Agents", "Models", "Tools", "Deployments"],
  },
  skills: {
    tagline: "Give every agent the right instructions, and only the ones you allow.",
    summary:
      "A registry of reusable skills, matched to each repository automatically, generated per role, tried before they are trusted, and governed by policy.",
    features: {
      "skills-registry": { detail: "More than sixty packaged skills, matched to a repository by its files and dependencies.", evidence: "skills/registry.json" },
      "skill-authoring": { detail: "Write a new skill from a description, in the same format as the ones in the registry.", evidence: "agentic-cli/src/agentic_cli/skill_generator.py" },
      "persona-skills": { detail: "Skills generated for developers, QA, business analysts and scrum masters from the domain's own context.", evidence: "agentic-cli/src/agentic_cli/persona_catalog.py" },
      "skill-policy": { detail: "Decide per persona which skills may be installed.", evidence: "agentic-cli/src/agentic_cli/meta_repo/skill_policy.py" },
      "skill-trials": { detail: "Check a skill's structure, scan it for security problems, test it against policy, and have it judged before it is published.", evidence: "dashboard/backend/src/services/skill_trial_service.py" },
      "skill-checks": { detail: "Check that a skill file is complete and well formed, and measure how much it helps by running an agent on the same dataset with and without it.", evidence: "agentic-cli/src/agentic_cli/commands/eval.py" },
      "security-scan": { detail: "Flag skills that ask an agent to do something risky.", evidence: "agentic-cli/src/agentic_cli/skill_security.py" },
      "upstream-promotion": { detail: "Promote a skill a team improved back to the shared registry.", evidence: "agentic-cli/src/agentic_cli/skills_upstream.py" },
    },
    cli: ["keel skill", "keel skill-registry"],
    dashboard: ["Skills", "Persona skills", "Skill trials"],
  },
  mcp: {
    tagline: "Run and connect the MCP servers your agents use, from one place.",
    summary:
      "Add, start, health-check and sync Model Context Protocol servers, and keep their credentials in step with your environment.",
    features: {
      "server-lifecycle": { detail: "Add, import, start, stop, remove and read the logs of MCP servers.", evidence: "agentic-cli/src/agentic_cli/commands/mcp.py" },
      "health-checks": { detail: "See which servers are up and answering.", evidence: "agentic-cli/src/agentic_cli/mcp/health.py" },
      "sync-to-tools": { detail: "Write server configuration and environment to the tools that use them.", evidence: "agentic-cli/src/agentic_cli/mcp/sync.py" },
      "included-servers": { detail: "Keel's own connectors for GitHub, GitLab, Bitbucket, Jira, Confluence, Glean and the knowledge graph, each started as a local process by keel mcp run, and vendors' own hosted servers registered beside them.", evidence: "agentic-cli/src/agentic_cli/mcp/launcher.py" },
    },
    cli: ["keel mcp"],
    dashboard: ["MCP servers"],
  },
  governance: {
    tagline: "One floor per product. Exceptions on the record. No pass for what can't be shown.",
    summary:
      "Each product sets a governance floor its domains may tighten but not loosen without an exception, and every agent session is checked against it.",
    features: {
      products: { detail: "The top tier: each product owns its delivery scopes and the floor they are measured against.", evidence: "agentic-cli/src/agentic_cli/commands/product.py" },
      "governance-floor": { detail: "Product-level values that every domain inherits and can only tighten.", evidence: "agentic-cli/src/agentic_cli/guard_floor.py" },
      "exceptions-ledger": { detail: "A recorded, expiring waiver for a domain that needs to sit below the floor, and why.", evidence: "agentic-cli/src/agentic_cli/meta_repo/governance_promote.py" },
      "session-checks": { detail: "Findings about each component, composed into pass, fail or undetermined. Never a pass for what could not be established.", evidence: "agentic-cli/src/agentic_cli/guard_findings.py" },
      "build-governance": { detail: "Off, warn or enforce for every agent session, set by policy.", evidence: "agentic-cli/src/agentic_cli/meta_repo/build_governance.py" },
      "company-data-guard": { detail: "Keep secrets and site-specific terms out of commits, with the guard list itself kept out of the repository.", evidence: "agentic-cli/src/agentic_cli/guard.py" },
    },
    cli: ["keel product", "keel governance", "keel guard"],
    dashboard: ["Products", "Portfolio", "Administration"],
  },
  build: {
    tagline: "Hand work to any coding agent through one governed launch point.",
    summary:
      "Onboard a repository, then send a task to a cloud agent, a local engine or an IDE, with the reviewed context attached and the same governance applied whichever you choose.",
    features: {
      "repository-onboarding": { detail: "Analyse a repository, install the skills that match it, and optionally build its code graph.", evidence: "agentic-cli/src/agentic_cli/commands/code.py" },
      "engine-registry": { detail: "Devin (cloud and CLI), a local engine and IDE hand-offs, chosen by configuration.", evidence: "agentic-cli/src/agentic_cli/execution/registry.py" },
      "ide-handoff": { detail: "Open a task in VS Code with Copilot, Cursor or Windsurf.", evidence: "agentic-cli/src/agentic_cli/code_assist/tools.py" },
      "build-sessions": { detail: "Follow every session an agent runs, and the context it was given.", evidence: "dashboard/frontend/src/pages/BuildSessions.tsx" },
      snapshots: { detail: "Devin environment snapshots, checked against the context repository they were built from and reported stale when it moves on.", evidence: "agentic-cli/src/agentic_cli/commands/devin.py" },
    },
    cli: ["keel code", "keel execution", "keel devin"],
    dashboard: ["Code onboarding", "Build sessions", "Execution context", "Snapshots"],
  },
  watchers: {
    tagline: "Agents that act when something happens, under the same rules as a manual run.",
    summary:
      "Bind a trigger to an agent. Keel polls the source and dispatches through the same governance a manual run goes through.",
    features: {
      "watcher-bindings": { detail: "Bind a trigger to an agent and try it before enabling it. New event sources are adapters, not changes to Keel's core.", evidence: "agentic-cli/src/agentic_cli/watchers/runtime.py" },
      "pr-review-trigger": { detail: "Start an agent when a Bitbucket pull request asks for review.", evidence: "agentic-cli/src/agentic_cli/watchers/triggers/bitbucket_pr.py" },
      "drift-trigger": { detail: "Start an agent when a domain's sources drift.", evidence: "agentic-cli/src/agentic_cli/watchers/triggers/drift.py" },
    },
    cli: [],
    dashboard: ["Watchers"],
  },
  evaluation: {
    tagline: "Know what an agent read, what it cost, and whether it was any good.",
    summary:
      "Every context read is recorded, model calls are counted and priced, and agents and skills are scored by datasets, metrics and model judges.",
    features: {
      "context-trace": { detail: "A ledger of every read: source, operation, size, latency and outcome. Arguments are digested, never stored.", evidence: "agentic-cli/src/agentic_cli/tracing.py" },
      "payload-store": { detail: "Optionally keep what was read, masked and capped. Off until an operator turns it on.", evidence: "agentic-cli/src/agentic_cli/payload_store.py" },
      "run-outcomes": { detail: "Record how each agent session ended (completed, partial, failed or abandoned) and the commit it produced, with an optional git hook that links the commit when the agent doesn't report it.", evidence: "agentic-cli/src/agentic_cli/tracing.py" },
      "tokens-and-cost": { detail: "Building context and serving it, counted separately, with measured and estimated counts kept apart, against your own rate card. An unpriced call is never counted as free.", evidence: "agentic-cli/src/agentic_cli/pricing.py" },
      evaluations: { detail: "Datasets, golden sets and metrics, including Ragas and model-as-judge, run against agents and compared.", evidence: "agentic-cli/src/agentic_cli/evaluation/frameworks/ragas_adapter.py" },
      "context-playground": { detail: "Try a question against a domain's context and see what would be retrieved.", evidence: "agentic-cli/src/agentic_cli/evaluation/playground.py" },
      "session-feed": { detail: "Turn real agent sessions and their outcomes into evaluation data.", evidence: "agentic-cli/src/agentic_cli/evaluation/session_feed.py" },
    },
    cli: ["keel eval", "keel context trace"],
    dashboard: ["Evaluation", "Context trace"],
  },
  requirements: {
    tagline: "From an idea to stories in Jira, grounded in what the domain already knows.",
    summary:
      "Turn an idea into stories informed by the domain's knowledge, and push them to Jira when someone with permission says so.",
    features: {
      ideate: { detail: "Draft stories from an idea using the domain's context.", evidence: "dashboard/backend/src/api/ideate.py" },
      "push-to-jira": { detail: "Send approved stories to the domain's Jira project, behind its own permission.", evidence: "dashboard/backend/src/api/ideate.py" },
      tasks: { detail: "Track the work items that come out of it.", evidence: "dashboard/frontend/src/pages/Tasks.tsx" },
    },
    cli: [],
    dashboard: ["Ideate", "Tasks"],
  },
  platform: {
    tagline: "Runs on your machine or your servers, with access control and an audit trail.",
    summary:
      "A desktop app, a command-line tool and a web dashboard over the same core, with roles, single sign-on, audit history and your choice of models.",
    features: {
      "install-and-health": { detail: "A guided setup, and one command that tells you what is set up and what is missing.", evidence: "agentic-cli/src/agentic_cli/doctor.py" },
      models: { detail: "Hosted providers with your own keys, local models, or a test mode with no keys at all.", evidence: "agentic-cli/src/agentic_cli/llm/factory.py" },
      "roles-and-sign-on": { detail: "Viewer, developer, maintainer and admin roles, with single sign-on through your identity proxy.", evidence: "agentic-cli/src/agentic_cli/auth/providers.py" },
      "audit-and-activity": { detail: "Who did what, and when.", evidence: "dashboard/frontend/src/pages/AuditHistory.tsx" },
      administration: { detail: "Skill enforcement, build-governance defaults, branding and which parts of the dashboard each team sees.", evidence: "agentic-cli/src/agentic_cli/admin/settings.py" },
      consoles: { detail: "Run Keel commands, open a terminal or chat with an agent from the dashboard.", evidence: "dashboard/backend/src/api/cli.py" },
    },
    cli: ["keel doctor", "keel admin", "keel auth"],
    dashboard: ["Setup", "Identity and access", "People", "Audit history", "Activity", "Administration", "CLI console"],
  },
};

/** When, and against which keelyard commit, the status below was established. */
/**
 * Features that ship switched off on a fresh install, until an admin turns them
 * on (in the app, or with `keel admin features`). The first release is about
 * context; these are real, but not what testers are asked to try.
 *
 * Checked against core's agentic-cli/src/agentic_cli/admin/features.py at
 * b6c3cbb: the core features (context builder, context manager, skill manager)
 * are always on; agent_builder (agent, agent-template, agent-tool, retriever,
 * watchers, deployments), requirements, build_sessions (devin, snapshots),
 * evaluation (keel eval, including the playground and session feed) and chat
 * default to off. Each id here is a catalog feature id, or one waiting in
 * AWAITING_STATUS; an unknown one fails the build, like a missing sentence.
 */
export const OFF_BY_DEFAULT: ReadonlySet<string> = new Set([
  // knowledge
  "retrievers", "devin-knowledge",
  // agent-builder; the A2A caller checks and remote agents are `keel agent` commands
  "templates", "tool-library", "project-canvas", "run-and-test", "deployments",
  "a2a-caller-checks", "remote-agents",
  // build
  "build-sessions", "snapshots",
  // watchers
  "watcher-bindings", "pr-review-trigger", "drift-trigger",
  // evaluation; trace scoring and the eval gate are `keel eval` commands
  "evaluations", "context-playground", "session-feed", "trace-scoring", "eval-gate",
  // requirements
  "ideate", "push-to-jira", "tasks",
]);

/**
 * Features that moved out of the open-source core into a paid add-on in
 * keel-agents/pro: skill trials, the AI judge and upstream promotion are the
 * skill drift monitor (pro src/keel_pro/skill_drift_monitor/, tier "pro"). The
 * beta app carries no paid add-ons. An unknown id fails the build.
 */
export const PAID_ADDON: ReadonlySet<string> = new Set(["skill-trials", "upstream-promotion"]);

/**
 * Words for features the catalog already lists but capability-status.json does
 * not have yet, because no status pull request has arrived since they were
 * catalogued (keel-agents/dashboard tests/integration/catalog.yaml, Dec 13).
 * They are not shown until the status file carries them; then they are used
 * like PROSE, so the status pull request doesn't fail the build. Move each
 * into PROSE once it shows. Keyed by capability id, then feature id.
 */
export const AWAITING_STATUS: Record<string, Record<string, { detail: string; evidence: string }>> = {
  "context-lifecycle": {
    "acp-proxy": { detail: "Sit between any editor and an ACP coding agent: Keel's context server joins each session, a brief can open the first prompt, and the files the agent says it read are noted.", evidence: "agentic-cli/src/agentic_cli/context/acp_proxy.py" },
    "flagged-context": { detail: "Text that tries to give the agent orders is flagged before it is served, by local patterns with no model call, and can be refused by an access rule.", evidence: "agentic-cli/src/agentic_cli/context/injection.py" },
  },
  "agent-builder": {
    "a2a-caller-checks": { detail: "Name who may call an agent over A2A, mask secrets both ways and record every call, in audit or enforce mode.", evidence: "agentic-cli/src/agentic_cli/a2a_guard.py" },
    "remote-agents": { detail: "List outside A2A agents in agent.yaml by their Agent Card, as remote agents or sub-agents, and call them through Keel's checks.", evidence: "agentic-cli/src/agentic_cli/remote_agents.py" },
  },
  mcp: {
    "connector-launcher": { detail: "Start a connector as a local process with no Docker, and record every call it makes.", evidence: "agentic-cli/src/agentic_cli/mcp/launcher.py" },
    "vendor-servers": { detail: "Register a vendor's own hosted MCP server, such as GitHub's or Kaggle's, beside Keel's connector for it.", evidence: "agentic-cli/src/agentic_cli/mcp/official.py" },
  },
  evaluation: {
    "tamper-evident-read-record": { detail: "Every row of the read record is sealed onto a hash chain, and a check names the first row that was changed, removed or reordered.", evidence: "agentic-cli/src/agentic_cli/ledger_seal.py" },
    "trace-scoring": { detail: "Score any agent from an OpenTelemetry trace file, with the question, answer and context taken from its spans.", evidence: "agentic-cli/src/agentic_cli/evaluation/otel_trace.py" },
    "eval-gate": { detail: "Replay recorded tool-use tasks against the context server offline, and flag a change that weakens access rules, masking or outcomes, or serves many more tokens.", evidence: "agentic-cli/src/agentic_cli/evaluation/gate.py" },
  },
};

export const VERIFICATION = { date: STATUS.verified_at, commit: STATUS.commit, tier: STATUS.tier };

/** The shape keelyard's site_status.py writes. */
export interface StatusFile {
  schema: number;
  verified_at: string;
  commit: string;
  tier: string;
  capabilities: { id: string; name: string; features: { id: string; name: string; surfaces: Record<string, string> }[] }[];
}

/** The catalog's capabilities and features, in its order, with this file's words. Throws on any disagreement. */
export function merge(
  status: StatusFile,
  prose: Record<string, Prose>,
  off: ReadonlySet<string> = OFF_BY_DEFAULT,
  awaiting: Record<string, Record<string, { detail: string; evidence: string }>> = AWAITING_STATUS,
  paid: ReadonlySet<string> = PAID_ADDON,
): Capability[] {
  const problems: string[] = [];
  const caps: Capability[] = [];
  for (const c of status.capabilities) {
    const words = prose[c.id];
    if (!words) {
      problems.push(`capability ${c.id} has no prose`);
      continue;
    }
    for (const id of Object.keys(words.features)) {
      if (!c.features.some((f) => f.id === id)) problems.push(`${c.id}/${id} has prose but is not in the catalog`);
    }
    const features: Feature[] = [];
    for (const f of c.features) {
      const said = words.features[f.id] ?? awaiting[c.id]?.[f.id];
      if (!said) {
        problems.push(`${c.id}/${f.id} (${f.name}) is in the catalog but has no detail here`);
        continue;
      }
      const surfaces = f.surfaces as Partial<Record<Surface, SurfaceStatus>>;
      const statuses = Object.values(surfaces);
      features.push({ id: f.id, name: f.name, ...said, surfaces, verified: statuses.length > 0 && statuses.every((s) => s === "pass"), offByDefault: off.has(f.id), paidAddon: paid.has(f.id) });
    }
    caps.push({ id: c.id, name: c.name, tagline: words.tagline, summary: words.summary, cli: words.cli, dashboard: words.dashboard, features,
      offByDefault: features.length > 0 && features.every((x) => x.offByDefault) });
  }
  for (const id of Object.keys(prose)) {
    if (!status.capabilities.some((c) => c.id === id)) problems.push(`capability ${id} has prose but is not in the catalog`);
  }
  for (const [cid, fs] of Object.entries(awaiting)) {
    for (const id of Object.keys(fs)) {
      if (prose[cid]?.features[id]) problems.push(`${cid}/${id} has words in both PROSE and AWAITING_STATUS`);
    }
  }
  for (const id of paid) {
    if (!status.capabilities.some((c) => c.features.some((f) => f.id === id))) problems.push(`${id} is marked as a paid add-on but is not in the catalog`);
  }
  for (const id of off) {
    const waiting = Object.values(awaiting).some((fs) => id in fs);
    if (!waiting && !status.capabilities.some((c) => c.features.some((f) => f.id === id))) problems.push(`${id} is marked off by default but is not in the catalog`);
  }
  if (problems.length) throw new Error(`capabilities.ts and capability-status.json disagree:\n  ${problems.join("\n  ")}`);
  return caps;
}

export const CAPABILITIES: Capability[] = merge(STATUS as StatusFile, PROSE);

export const capabilityById = (id: string) => CAPABILITIES.find((c) => c.id === id);
