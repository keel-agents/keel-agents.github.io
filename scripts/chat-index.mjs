// Builds the docs index the site chat answers from: every page's main content,
// split at h2 and h3 headings, with a link to each section. Written to
// <out>/chat/docs-index.json at the end of every build. It holds only text that
// is already public on the site.
import fs from "node:fs";
import path from "node:path";
import { htmlFiles } from "./site-checks.mjs";

const SKIP = new Set(["404.html", "privacy/index.html", "contact/index.html"]);
const MAX_CHUNK = 1500;

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", apos: "'", nbsp: " " };
function decode(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (m, e) => {
    if (e[0] === "#") {
      const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

export function textOf(html) {
  return decode(html
    .replace(/<(script|style|svg|template|noscript)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\/(p|li|h[1-6]|pre|tr|div|section|dd|dt|blockquote)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " "))
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .trim();
}

/** Splits one page's <main> at h2/h3 into { heading, anchor, text } sections. */
export function sections(html) {
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? "";
  const title = textOf(main.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? "") || textOf(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? "").replace(/ · Keel$/, "");
  const parts = main.split(/(?=<h[23]\b)/i);
  const out = [];
  for (const part of parts) {
    const h = part.match(/^<h[23]\b([^>]*)>([\s\S]*?)<\/h[23]>/i);
    const heading = h ? textOf(h[2]) : "";
    const anchor = h?.[1].match(/\bid="([^"]+)"/)?.[1] ?? "";
    const text = textOf(h ? part.slice(h[0].length) : part);
    if (text) out.push({ heading, anchor, text });
  }
  return { title, sections: out };
}

function pageUrl(rel, site, base) {
  const p = rel.split(path.sep).join("/").replace(/index\.html$/, "").replace(/\.html$/, "");
  return new URL(base.replace(/\/?$/, "/") + p, site).href;
}

export function buildIndex(dist, { site, base = "/", generated = new Date().toISOString() }) {
  const chunks = [];
  for (const file of htmlFiles(dist).sort()) {
    const rel = path.relative(dist, file);
    if (SKIP.has(rel.split(path.sep).join("/"))) continue;
    const { title, sections: secs } = sections(fs.readFileSync(file, "utf8"));
    const url = pageUrl(rel, site, base);
    for (const s of secs) {
      for (let i = 0; i < s.text.length; i += MAX_CHUNK) {
        chunks.push({ url: s.anchor ? `${url}#${s.anchor}` : url, title, heading: s.heading, text: s.text.slice(i, i + MAX_CHUNK) });
      }
    }
  }
  return { schema: 1, generated, chunks };
}

/** Astro integration: writes the index after each build. */
export function chatIndex() {
  let site = "https://keel-agents.github.io";
  let base = "/";
  return {
    name: "keel-chat-index",
    hooks: {
      "astro:config:done": ({ config }) => {
        site = config.site ?? site;
        base = config.base ?? base;
      },
      "astro:build:done": ({ dir, logger }) => {
        const dist = dir instanceof URL ? new URL(dir).pathname : String(dir);
        const index = buildIndex(dist, { site, base });
        fs.mkdirSync(path.join(dist, "chat"), { recursive: true });
        fs.writeFileSync(path.join(dist, "chat", "docs-index.json"), JSON.stringify(index));
        logger.info(`chat docs index: ${index.chunks.length} sections`);
      },
    },
  };
}
