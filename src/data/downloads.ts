/**
 * Where testers download Keel, from downloads.json.
 *
 * A version tag's desktop build in keel-agents/dashboard puts its installers in
 * a draft release on this repository and opens a pull request that fills in
 * downloads.json. Publish that release before merging, or the links 404. Until
 * a release is merged, the file is empty and the pages say installers aren't
 * out yet. Don't edit it by hand.
 *
 * The release is public: anyone with a link can download.
 */
import raw from "./downloads.json" with { type: "json" };

export interface Installer {
  platform: "mac-arm64" | "mac-x64" | "windows";
  label: string;
  file: string;
  bytes: number;
  url: string;
}

export interface Downloads {
  tag: string | null;
  repository: string | null;
  installers: Installer[];
}

export const DOWNLOADS: Downloads = raw as Downloads;

/**
 * The Mac build is on hold until it is signed with a Developer ID and notarized.
 * The installers are only ad-hoc signed, and current macOS moves them to the
 * Trash as malware, with no way past it on a Mac whose settings a profile
 * manages. The files stay on the release; the site just doesn't offer them.
 * Set this to false once a signed, notarized build is out.
 */
export const MAC_ON_HOLD = true;

/**
 * While this is true the site links no installer: testers ask for the download
 * link through the Contact page, and each reply (or invite) carries it. The build still shows as out on
 * the Releases page, and downloads.json still records its files, so turning
 * this off is the whole change when downloads open to everyone. The release
 * itself stays public on GitHub; holding it back there is a separate step.
 */
export const DOWNLOADS_HELD = true;

const isMac = (i: Installer) => i.platform.startsWith("mac");

/**
 * The installers the site offers: none while downloads are held, otherwise
 * every one in downloads.json, less the Mac ones while they are on hold.
 */
export function shownInstallers(
  d: Downloads = DOWNLOADS,
  macOnHold: boolean = MAC_ON_HOLD,
  held: boolean = DOWNLOADS_HELD,
): Installer[] {
  if (held) return [];
  return macOnHold ? d.installers.filter((i) => !isMac(i)) : d.installers;
}

/** The only links to installers the site may carry: this release's files. */
export function releasePrefix(d: Downloads = DOWNLOADS): string | null {
  return d.tag && d.repository ? `https://github.com/${d.repository}/releases/download/` : null;
}

export const megabytes = (bytes: number) => `${Math.round(bytes / 1_000_000)} MB`;
