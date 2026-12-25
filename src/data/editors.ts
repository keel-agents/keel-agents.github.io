/**
 * Facts about Keel's command line and editor setup, read from keel-docs.json.
 *
 * That file is written by `keel docs export` in keel-agents/core and carried
 * here by the dashboard nightly in a pull request, so nobody copies these by
 * hand. Pages take their facts from here and keep their own words; the site
 * test fails if a page names a `keel` command or option the file doesn't have.
 */
import docs from "./keel-docs.json" with { type: "json" };

export interface KeelCommand {
  path: string;
  summary: string;
  options: string[];
  arguments: string[];
  feature: string | null;
  on_by_default: boolean;
}

interface ExportedEditor {
  id: string;
  label: string;
  user_file: string;
  workspace_file: string;
  key: string;
  note: string;
  entry: Record<string, unknown>;
  manual?: boolean;
}

export interface EditorTarget {
  id: string;
  name: string;
  /** The user file `keel mcp setup` writes, relative to your home folder. */
  userFile: string;
  /** The file `--workspace` writes, relative to the repository. */
  workspaceFile: string;
  /** The top-level key the entry goes under. */
  key: string;
  note?: string;
  /** The entry the setup writes, for the desktop app on macOS. */
  entry: Record<string, unknown>;
  /** Setup prints the entry to paste in, because the editor's file isn't documented. */
  manual: boolean;
  /** On core's main but not in the tester build yet (see NEXT_BUILD_EDITORS). */
  nextBuild: boolean;
}

/** The site's names for each editor; the rest comes from the export. */
const NAMES: Record<string, string> = {
  vscode: "VS Code with GitHub Copilot",
  antigravity: "Google Antigravity",
  zed: "Zed",
  jetbrains: "JetBrains IDEs (AI Assistant)",
  "claude-code": "Claude Code",
  "claude-desktop": "Claude Desktop",
};

/**
 * Editors the export knows that the tester build doesn't. The export follows
 * core's main; the tester build is the tagged beta (downloads.json). Zed and
 * JetBrains joined `keel mcp setup` in core PR 35, and Claude Code and Claude
 * Desktop in core PR 45, after v0.1.0-beta.4. Take an id out of this set once
 * a tester build carries it.
 */
export const NEXT_BUILD_EDITORS: ReadonlySet<string> = new Set(["zed", "jetbrains", "claude-code", "claude-desktop"]);

export const COMMANDS: KeelCommand[] = docs.commands as KeelCommand[];

export const EDITOR_TARGETS: EditorTarget[] = (docs.editors as ExportedEditor[]).map((e) => ({
  id: e.id,
  name: NAMES[e.id] ?? e.label,
  userFile: e.user_file,
  workspaceFile: e.workspace_file,
  key: e.key,
  note: e.note || undefined,
  entry: e.entry,
  manual: e.manual === true,
  nextBuild: NEXT_BUILD_EDITORS.has(e.id),
}));

/** The engine inside the desktop app: a folder holding a program of the same name. */
export const ENGINE: { mac: string; windows: string } = docs.engine;
