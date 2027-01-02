// Builds the site under different settings and checks what a visitor would get.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { checkSite, references, releasePrefix, unknownCommands, htmlFiles, VENDOR_LINKS } from "../scripts/site-checks.mjs";

const root = path.resolve(import.meta.dirname, "..");

function build(env) {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "keel-web-"));
  const clean = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("PUBLIC_")));
  execFileSync(process.execPath, [path.join(root, "node_modules/astro/astro.js"), "build", "--silent"], {
    cwd: root, env: { ...clean, OUT_DIR: out, ...env }, stdio: "pipe",
  });
  return out;
}
const read = (dir, file) => fs.readFileSync(path.join(dir, file), "utf8");
// A page's own scripts: inline ones, plus the files it loads from this site.
function scriptsOf(dir, file) {
  const html = read(dir, file);
  // Case-insensitive, and the closing tag may carry spaces or junk, as browsers allow.
  const inline = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\b[^>]*>/gi)].map((m) => m[1]);
  const files = [...html.matchAll(/<script\b[^>]*\ssrc="\/([^"]+)"/gi)].map((m) => read(dir, m[1]));
  return [...inline, ...files].join("\n");
}

// Node strips TypeScript types on import from 22.18, which is why package.json asks for it.
const { DOCS, NEXT_RELEASE } = await import("../src/data/docs.ts");
const { DOWNLOADS_HELD, MAC_ON_HOLD, shownInstallers } = await import("../src/data/downloads.ts");
const DOC_FILES = DOCS.map((d) => `docs/${d.slug ? `${d.slug}/` : ""}index.html`);
const KEEL_DOCS = JSON.parse(fs.readFileSync(path.join(root, "src/data/keel-docs.json"), "utf8"));
const DOWNLOADS = JSON.parse(fs.readFileSync(path.join(root, "src/data/downloads.json"), "utf8"));
const RELEASE = releasePrefix(DOWNLOADS);
const ALLOW = RELEASE ? [RELEASE] : [];

const closed = build({});
const open = build({ PUBLIC_WAITLIST_ENDPOINT: "https://forms.example.test/f/abc", PUBLIC_CONTACT_EMAIL: "hello@example.test" });
const halfOpen = build({ PUBLIC_WAITLIST_ENDPOINT: "https://forms.example.test/f/abc" });
const customDomain = build({ SITE_URL: "https://keel.example.test" });
const feedbackOnly = build({ PUBLIC_FEEDBACK_EMAIL: "beta@example.test" });
const projectSite = build({ BASE_PATH: "/keelyard-web" });
const contactOpen = build({ PUBLIC_CONTACT_ENDPOINT: "https://forms.example.test/f/contact", PUBLIC_CONTACT_EMAIL: "hello@example.test" });
const contactHalf = build({ PUBLIC_CONTACT_ENDPOINT: "https://forms.example.test/f/contact" });
const contactPlainHttp = build({ PUBLIC_CONTACT_ENDPOINT: "http://forms.example.test/f/contact", PUBLIC_CONTACT_EMAIL: "hello@example.test" });
const chatOpen = build({ PUBLIC_CHAT_ENDPOINT: "https://relay.example.test/", PUBLIC_CONTACT_EMAIL: "hello@example.test" });
const chatHalf = build({ PUBLIC_CHAT_ENDPOINT: "https://relay.example.test" });
const chatPlainHttp = build({ PUBLIC_CHAT_ENDPOINT: "http://relay.example.test", PUBLIC_CONTACT_EMAIL: "hello@example.test" });

test("every internal link resolves on the organisation site, at the root", () => {
  assert.deepEqual(checkSite(closed, { base: "/", site: "https://keel-agents.github.io", allowHrefPrefixes: ALLOW }), []);
  assert.deepEqual(checkSite(open, { base: "/", site: "https://keel-agents.github.io", allowHrefPrefixes: ALLOW }), []);
  assert.match(read(closed, "index.html"), /href="\/privacy\/"/);
});

test("built as a project site, every link carries the repository's path", () => {
  assert.deepEqual(checkSite(projectSite, { base: "/keelyard-web", site: "https://keel-agents.github.io", allowHrefPrefixes: ALLOW }), []);
  assert.match(read(projectSite, "index.html"), /href="\/keelyard-web\/privacy\/"/);
});

test("Jekyll is switched off, so _astro/ is served even if the source is ever set to a branch", () => {
  // GitHub Pages' branch mode runs Jekyll, which drops folders starting with "_".
  assert.ok(fs.existsSync(path.join(closed, ".nojekyll")));
  assert.ok(fs.readdirSync(closed).includes("_astro"));
});

test("a link without the base path is caught (it would 404 on a project site)", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "keel-web-bad-"));
  fs.mkdirSync(path.join(dir, "privacy"));
  fs.writeFileSync(path.join(dir, "privacy", "index.html"), "<p>x</p>");
  fs.writeFileSync(path.join(dir, "index.html"), '<a href="/privacy/">p</a><a href="#nope">n</a><script src="https://cdn.example/x.js"></script>');
  const problems = checkSite(dir, { base: "/keelyard-web", site: "https://keel-agents.github.io" });
  assert.equal(problems.length, 3, problems.join("\n"));
});

test("a custom-domain build resolves and points canonical URLs at the domain", () => {
  assert.deepEqual(checkSite(customDomain, { base: "/", site: "https://keel.example.test", allowHrefPrefixes: ALLOW }), []);
  assert.match(read(customDomain, "index.html"), /<link rel="canonical" href="https:\/\/keel\.example\.test\/"/);
});

test("nothing is loaded from another site: no third-party scripts, styles, fonts or images", () => {
  for (const dir of [closed, open, contactOpen, chatOpen]) {
    for (const file of ["index.html", "capabilities/index.html", "use-cases/index.html", "releases/index.html", "contact/index.html", "privacy/index.html", "404.html", ...DOC_FILES]) {
      const html = read(dir, file);
      for (const { attr, value } of references(html)) {
        if (attr === "src") assert.ok(!/^(https?:)?\/\//.test(value), `${file}: ${value}`);
      }
      assert.ok(!/<link[^>]+rel="stylesheet"[^>]+href="(https?:)?\/\//.test(html), file);
      assert.ok(!/fonts\.googleapis|googletagmanager|google-analytics|plausible|segment/.test(html), file);
    }
  }
});

test("with nothing configured the waitlist says it is opening, and shows no form", () => {
  const html = read(closed, "index.html");
  assert.ok(!html.includes("<form"));
  assert.match(html, /The waitlist opens shortly/);
  assert.match(read(closed, "privacy/index.html"), /collects no personal data/);
});

test("an endpoint without a contact address keeps the waitlist closed", () => {
  // Collecting emails with no address for data requests would make the privacy page untrue.
  assert.ok(!read(halfOpen, "index.html").includes("<form"));
  assert.match(read(halfOpen, "privacy/index.html"), /collects no personal data/);
});

test("fully configured, the form posts to the endpoint with the fields we promise", () => {
  const html = read(open, "index.html");
  assert.match(html, /<form[^>]+method="post"[^>]+action="https:\/\/forms\.example\.test\/f\/abc"/);
  assert.match(html, /name="email"[^>]*required/);
  for (const name of ["role", "team_size", "repo_host", "coding_agent", "design_partner", "_gotcha"]) {
    assert.match(html, new RegExp(`name="${name}"`), name);
  }
  const privacy = read(open, "privacy/index.html");
  assert.match(privacy, /mailto:hello@example\.test/);
  // The privacy page lists exactly what the form asks for.
  for (const thing of ["work email", "role", "team size", "where your code lives", "coding agent", "design partner"]) {
    assert.ok(privacy.toLowerCase().includes(thing), thing);
  }
});

test("the contact page is in the main navigation and the footer on every page", () => {
  for (const file of ["index.html", "privacy/index.html", "releases/index.html", "404.html", ...DOC_FILES]) {
    const html = read(projectSite, file);
    const links = html.match(/href="\/keelyard-web\/contact\/"/g) ?? [];
    assert.ok(links.length >= 2, `${file}: nav and footer`);
  }
  assert.deepEqual(checkSite(contactOpen, { base: "/", site: "https://keel-agents.github.io", allowHrefPrefixes: ALLOW }), []);
});

test("with nothing configured the contact page shows no form and still gives testers a way to reach us", () => {
  const html = read(closed, "contact/index.html");
  assert.ok(!html.includes("<form"));
  assert.match(html, /The contact form opens shortly/);
  assert.match(html, /Reply to your invitation email/);
  // A feedback address alone is offered as a mail link, and the form stays closed.
  const fb = read(feedbackOnly, "contact/index.html");
  assert.ok(!fb.includes("<form"));
  assert.match(fb, /href="mailto:beta@example\.test\?subject=/);
});

test("a contact endpoint without a contact address keeps the form closed", () => {
  // Same rule as the waitlist: no form without an address for data requests.
  assert.ok(!read(contactHalf, "contact/index.html").includes("<form"));
  assert.match(read(contactHalf, "privacy/index.html"), /collects no personal data/);
});

test("a contact endpoint that isn't https keeps the form closed", () => {
  // The form carries people's email addresses, so it never posts in the clear.
  const html = read(contactPlainHttp, "contact/index.html");
  assert.ok(!html.includes("<form"));
  assert.match(html, /The contact form opens shortly/);
});

test("the contact form sends in the page, and adds no script until it is open", () => {
  const html = read(contactOpen, "contact/index.html");
  // Somewhere to tell people it was sent, or what to fix, that screen readers announce.
  assert.match(html, /data-contact-status[^>]*role="status"[^>]*aria-live="polite"[^>]*hidden/);
  assert.match(html, /data-contact-fields/);
  // Formspree's reply-to is the field named "email"; its spam trap is "_gotcha".
  assert.match(html, /<input id="contact-email" name="email" type="email"/);
  const sent = scriptsOf(contactOpen, "contact/index.html");
  assert.match(sent, /application\/json/);
  assert.match(sent, /data-contact-status/);
  for (const dir of [closed, contactHalf, contactPlainHttp]) {
    assert.ok(!scriptsOf(dir, "contact/index.html").includes("data-contact-status"));
  }
  // Every other page stays free of it.
  assert.ok(!scriptsOf(contactOpen, "index.html").includes("data-contact-status"));
});

test("fully configured, the contact form posts to its endpoint and the privacy page says what it takes", () => {
  const html = read(contactOpen, "contact/index.html");
  assert.match(html, /<form[^>]+method="post"[^>]+action="https:\/\/forms\.example\.test\/f\/contact"/);
  assert.match(html, /name="email"[^>]*required/);
  // A name is required too, so every reply can greet the person.
  assert.match(html, /name="name"[^>]*required/);
  assert.ok(!/Your name <span class="hint">\(optional\)/.test(html));
  assert.match(html, /name="message"[^>]*required/);
  for (const name of ["name", "topic", "_gotcha", "_subject"]) assert.match(html, new RegExp(`name="${name}"`), name);
  // The waitlist is a separate switch and stays closed.
  assert.ok(!read(contactOpen, "index.html").includes("<form"));
  const privacy = read(contactOpen, "privacy/index.html").toLowerCase();
  assert.match(privacy, /data-privacy-contact/);
  for (const thing of ["your email", "your name", "topic", "message"]) assert.ok(privacy.includes(thing), thing);
  assert.ok(!privacy.includes("waitlist form"), "waitlist wording only when the waitlist is open");
  assert.ok(!privacy.includes("your name if you give it"), "the name is no longer optional");
  assert.match(privacy, /mailto:hello@example\.test/);
});

test("every page has a title, a description and a canonical URL on the right host", () => {
  for (const file of ["index.html", "capabilities/index.html", "use-cases/index.html", "contact/index.html", "privacy/index.html", ...DOC_FILES]) {
    const html = read(closed, file);
    assert.match(html, /<title>[^<]+<\/title>/);
    assert.match(html, /<meta name="description" content="[^"]+"/);
    assert.match(html, /<link rel="canonical" href="https:\/\/keel-agents\.github\.io\//);
  }
});

test("the 404 page is not indexed and claims no canonical URL", () => {
  const html = read(closed, "404.html");
  assert.match(html, /<meta name="robots" content="noindex"/);
  assert.ok(!html.includes('rel="canonical"'));
});

test("integrations are labelled, and planned ones are never shown as available", async () => {
  const html = read(closed, "index.html");
  for (const name of ["GitHub", "GitLab", "Claude Code"]) {
    const chip = html.match(new RegExp(`<li class="chip"[^>]*>\\s*${name}\\s*<span class="badge (\\w+)"`));
    assert.ok(chip, name);
    assert.equal(chip[1], "planned", name);
  }
});

// Node strips TypeScript types on import from 22.18, which is why package.json asks for it.
const { CAPABILITIES } = await import("../src/data/capabilities.ts");
const { USE_CASES } = await import("../src/data/useCases.ts");

test("every capability feature names where it lives in keelyard", () => {
  const ids = CAPABILITIES.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length, "capability ids are unique");
  for (const c of CAPABILITIES) {
    assert.ok(c.features.length > 0, c.id);
    for (const f of c.features) {
      // A path, not a promise: something like agentic-cli/src/... or dashboard/...
      assert.match(f.evidence, /^(agentic-cli|dashboard|desktop|skills|mcp-servers|kg-infrastructure)\//, `${c.id}: ${f.name}`);
    }
  }
});

test("the evidence paths are kept out of the published pages", () => {
  // The product repository is private, so a path is meaningless to a visitor and discloses its layout.
  const html = read(closed, "capabilities/index.html");
  for (const c of CAPABILITIES) {
    for (const f of c.features) assert.ok(!html.includes(f.evidence), f.evidence);
  }
});

test("every capability has its own section, and every use case points at real ones", () => {
  const caps = read(closed, "capabilities/index.html");
  for (const c of CAPABILITIES) assert.match(caps, new RegExp(`<section[^>]+id="${c.id}"`), c.id);
  const known = new Set(CAPABILITIES.map((c) => c.id));
  const used = new Set();
  for (const u of USE_CASES) {
    assert.ok(u.capabilities.length > 0 && u.steps.length > 0, u.id);
    for (const id of u.capabilities) {
      assert.ok(known.has(id), `${u.id} names unknown capability ${id}`);
      used.add(id);
    }
  }
  const html = read(closed, "use-cases/index.html");
  assert.match(html, /href="\/capabilities\/#context-lifecycle"/);
  // Every capability is put to work by at least one use case, or it is a feature nobody needs.
  for (const id of known) assert.ok(used.has(id), `no use case uses ${id}`);
});

test("dashboard pages that are still placeholders in keelyard are not advertised", () => {
  for (const file of ["index.html", "capabilities/index.html", "use-cases/index.html"]) {
    const html = read(closed, file);
    // Marketplace is static links in keelyard, not somewhere to browse or install skills.
    for (const name of ["Assignments", "Shared agents", "Shared KG", "Shared Agents", "Marketplace"]) {
      assert.ok(!html.includes(name), `${file}: ${name}`);
    }
  }
});

test("capabilities and use cases are in the main navigation on every page", () => {
  for (const file of ["index.html", "privacy/index.html", "404.html"]) {
    const html = read(projectSite, file);
    assert.match(html, /href="\/keelyard-web\/capabilities\/"/, file);
    assert.match(html, /href="\/keelyard-web\/use-cases\/"/, file);
  }
});

const { merge, PROSE, VERIFICATION } = await import("../src/data/capabilities.ts");
const STATUS = JSON.parse(fs.readFileSync(path.join(root, "src/data/capability-status.json"), "utf8"));

test("the status file is keelyard's, recent enough to mean something, and from a full run", () => {
  // keelyard's site_status.py refuses a partial run and one without a commit; this
  // holds the committed file to the same shape, so a hand edit can't slip past.
  assert.equal(STATUS.schema, 1);
  assert.match(STATUS.verified_at, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(new Date(`${STATUS.verified_at}T00:00:00Z`) <= new Date(), "verified in the future");
  assert.match(STATUS.commit, /^[0-9a-f]{7,40}$/);
  assert.ok(["hermetic", "services", "live"].includes(STATUS.tier), STATUS.tier);
  assert.equal(VERIFICATION.date, STATUS.verified_at);
  for (const c of STATUS.capabilities) {
    for (const f of c.features) {
      for (const [surface, s] of Object.entries(f.surfaces)) {
        assert.ok(["cli", "api", "ui"].includes(surface), `${c.id}/${f.id}: ${surface}`);
        assert.ok(["pass", "fail", "not-run", "not-covered"].includes(s), `${c.id}/${f.id}: ${s}`);
      }
    }
  }
});

test("the catalog decides which features exist: the site lists exactly those, in its order", () => {
  assert.deepEqual(CAPABILITIES.map((c) => c.id), STATUS.capabilities.map((c) => c.id));
  for (const [i, c] of CAPABILITIES.entries()) {
    assert.deepEqual(c.features.map((f) => f.id), STATUS.capabilities[i].features.map((f) => f.id), c.id);
    assert.deepEqual(c.features.map((f) => f.name), STATUS.capabilities[i].features.map((f) => f.name), c.id);
  }
});

test("a catalogued feature without words here, or words for one the catalog dropped, stops the build", () => {
  const added = structuredClone(STATUS);
  added.capabilities[0].features.push({ id: "teleport", name: "Teleport", surfaces: { cli: "pass" } });
  assert.throws(() => merge(added, PROSE), /context-lifecycle\/teleport \(Teleport\) is in the catalog but has no detail/);

  const dropped = structuredClone(STATUS);
  dropped.capabilities[0].features = dropped.capabilities[0].features.filter((f) => f.id !== "readiness-score");
  assert.throws(() => merge(dropped, PROSE), /context-lifecycle\/readiness-score has prose but is not in the catalog/);
});

test("verified means every surface a feature offers ran and passed, and nothing else earns the badge", () => {
  const s = structuredClone(STATUS);
  const [first, second, third] = s.capabilities[0].features;
  first.surfaces = { cli: "pass", api: "pass" };
  second.surfaces = { cli: "pass", api: "not-run" };
  third.surfaces = {};
  const [cap] = merge(s, PROSE);
  assert.equal(cap.features[0].verified, true);
  assert.equal(cap.features[1].verified, false, "a surface that didn't run");
  assert.equal(cap.features[2].verified, false, "a feature that claims no surface has nothing to pass");

  // And the published page agrees with the status file, feature by feature.
  const html = read(closed, "capabilities/index.html");
  for (const c of CAPABILITIES) {
    for (const f of c.features) {
      assert.equal(html.includes(`data-feature="${f.id}"`), f.verified, `${c.id}/${f.id}`);
    }
  }
  const count = CAPABILITIES.flatMap((c) => c.features).filter((f) => f.verified).length;
  assert.match(html, new RegExp(`${count} of ${CAPABILITIES.flatMap((c) => c.features).length} features carry it`));
  assert.match(html, new RegExp(`<time datetime="${STATUS.verified_at}"`));
});

test("the releases page says no build was reported until keelyard reports one", () => {
  const status = JSON.parse(fs.readFileSync(path.join(root, "src/data/build-status.json"), "utf8"));
  const html = read(closed, "releases/index.html");
  if (!status.reported_at) {
    assert.match(html, /No nightly build has been reported here yet/);
    assert.ok(!html.includes("data-platform="));
  } else {
    for (const p of status.platforms) assert.ok(html.includes(`data-platform="${p.id}"`), p.id);
  }
});

test("the releases page lists prerequisites and install notes for each platform", () => {
  const html = read(closed, "releases/index.html");
  assert.match(html, /<section[^>]+id="prerequisites"/);
  assert.match(html, /<section[^>]+id="install"/);
  for (const id of ["install-macos", "install-windows", "install-after"]) assert.match(html, new RegExp(`id="${id}"`), id);
  // The installers are private until the public alpha, so the page links to none.
  assert.ok(!/href="[^"]*\.(dmg|exe)"/.test(html));
  const home = read(closed, "index.html");
  assert.match(home, /<section[^>]+id="before-you-install"/);
  assert.match(home, /href="\/releases\/#install"/);
});

test("the releases page has a section for beta testers, and links no installer from it", () => {
  const html = read(closed, "releases/index.html");
  assert.match(html, /<section[^>]+id="beta"/);
  const downloads = JSON.parse(fs.readFileSync(path.join(root, "src/data/downloads.json"), "utf8"));
  const betas = [...html.matchAll(/data-beta="([^"]+)" data-state="(out|coming)"/g)];
  assert.ok(betas.length >= 1, "no beta build listed");
  for (const [, version, state] of betas) {
    assert.match(version, /^\d+\.\d+\.\d+-beta\.\d+$/, version);
    assert.equal(state, downloads.tag === `v${version}` ? "out" : "coming", version);
  }
  // The install guide links the installers; this page only points there.
  assert.ok(!/href="[^"]*\.(dmg|exe)"/.test(html));
  assert.match(html, /keel --version/);
});

test("every docs page is built, and is linked from the docs menu and the main navigation", () => {
  for (const file of DOC_FILES) assert.ok(fs.existsSync(path.join(closed, file)), file);
  for (const file of ["index.html", "privacy/index.html", "404.html", ...DOC_FILES]) {
    assert.match(read(projectSite, file), /href="\/keelyard-web\/docs\/"/, file);
  }
  const menu = read(projectSite, "docs/install/index.html");
  for (const d of DOCS) assert.ok(menu.includes(`href="/keelyard-web/docs/${d.slug ? `${d.slug}/` : ""}"`), d.slug || "overview");
  assert.match(read(closed, "releases/index.html"), /href="\/docs\/install\/"/);
});

test("the architecture diagrams are inline, described for screen readers, and follow the theme", () => {
  const html = read(closed, "docs/architecture/index.html");
  const svgs = html.match(/<figure class="diagram"[^>]*>\s*<svg[\s\S]*?<\/svg>/g) ?? [];
  assert.equal(svgs.length, 3);
  for (const svg of svgs) {
    assert.match(svg, /role="img"/);
    assert.match(svg, /<title id="[^"]+">[^<]+<\/title>/);
    assert.match(svg, /<desc id="[^"]+">[^<]{40,}<\/desc>/);
    // Colours come from the site's CSS variables, so a fixed fill would vanish in one theme.
    assert.ok(!/(fill|stroke)="#/.test(svg), "hard-coded colour");
  }
  // Each diagram's markers have their own id, so one can't pick up another's arrowheads.
  const ids = [...html.matchAll(/<marker id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length);
});

test("docs mark what is still being built", () => {
  const editors = read(closed, "docs/editors/index.html");
  // `keel mcp setup` has shipped; the VS Code extension hasn't.
  const setup = editors.slice(editors.indexOf('id="setup-command"'), editors.indexOf('id="extension"'));
  assert.ok(setup.includes("In Keel today"), "setup command not marked available");
  assert.ok(!setup.includes(`Planned for ${NEXT_RELEASE}`));
  const extension = editors.slice(editors.indexOf('id="extension"'), editors.indexOf('id="brief-files"'));
  assert.ok(extension.includes(`Planned for ${NEXT_RELEASE}`), "extension not marked planned");
  // The engine is the program inside the folder of the same name, not the folder.
  assert.ok(editors.includes("keel-backend/keel-backend"));
  for (const file of DOC_FILES) assert.ok(!read(closed, file).includes("agent-cli-agentic"), `internal name in ${file}`);
});

test("installers are linked only from this repository's release, and only once there is one", () => {
  for (const file of htmlFiles(closed)) {
    const links = [...read(closed, path.relative(closed, file)).matchAll(/href="([^"]*\.(?:dmg|exe))"/g)].map((m) => m[1]);
    for (const link of links) {
      assert.ok(RELEASE && link.startsWith(RELEASE), `${path.relative(closed, file)}: installer link ${link}`);
    }
  }
  const install = read(closed, "docs/install/index.html");
  const get = install.slice(install.indexOf('id="get"'), install.indexOf('id="macos"'));
  const shown = shownInstallers(DOWNLOADS, MAC_ON_HOLD);
  if (shown.length) {
    for (const i of shown) assert.ok(get.includes(`href="${i.url}"`), i.file);
    for (const i of DOWNLOADS.installers.filter((x) => !shown.includes(x))) {
      assert.ok(!install.includes(`href="${i.url}"`), `${i.file} is on hold but linked`);
    }
    if (MAC_ON_HOLD) assert.match(get, /Mac build is on hold/);
  } else if (DOWNLOADS_HELD && DOWNLOADS.tag) {
    for (const i of DOWNLOADS.installers) assert.ok(!install.includes(`href="${i.url}"`), `${i.file} linked while downloads are held`);
    assert.match(get, /ask through the contact form/);
    assert.match(get, /href="\/contact\/"/);
  } else {
    assert.match(get, /isn.t out yet/);
  }
});

test("held downloads link no installer anywhere, and the releases page sends people to the contact form for it", () => {
  if (!DOWNLOADS_HELD) return;
  assert.deepEqual(shownInstallers(DOWNLOADS, MAC_ON_HOLD, true), []);
  for (const file of htmlFiles(closed)) {
    assert.ok(!/href="[^"]*\.(dmg|exe)"/.test(read(closed, path.relative(closed, file))), path.relative(closed, file));
  }
  const releases = read(closed, "releases/index.html");
  assert.match(releases, /Get the download link, install steps and how to start testing/);
  assert.match(releases, /href="\/contact\/" data-request-beta/);
  assert.match(read(closed, "docs/faq/index.html"), /Get the beta/);
  // The contact form offers the beta as a topic, first.
  const contact = read(contactOpen, "contact/index.html");
  assert.match(contact, /<select id="contact-topic" name="topic">\s*<option>Get the beta: download link and setup<\/option>/);
  assert.ok(!releases.includes("Download it from the install guide"));
  // Turning the hold off brings the links back from the same downloads.json.
  assert.equal(shownInstallers(DOWNLOADS, MAC_ON_HOLD, false).length, DOWNLOADS.installers.filter((i) => !MAC_ON_HOLD || !i.platform.startsWith("mac")).length);
});

test("a release link is allowed only under the given prefix, and never as a resource", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "keel-web-rel-"));
  const prefix = "https://github.com/o/r/releases/download/";
  fs.writeFileSync(path.join(dir, "index.html"),
    `<a href="${prefix}v1/K.dmg">a</a><a href="https://github.com/o/other/x.dmg">b</a><img src="${prefix}v1/x.png">`);
  const problems = checkSite(dir, { base: "/", site: "https://keel-agents.github.io", allowHrefPrefixes: [prefix] });
  assert.equal(problems.length, 2, problems.join("\n"));
});

test("a vendor page is linked only at its listed address, only as a link, and every one was read", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "keel-web-vendor-"));
  const listed = [...VENDOR_LINKS][0];
  fs.writeFileSync(path.join(dir, "index.html"),
    `<a href="${listed}">ok</a><a href="${listed}x">near miss</a><a href="https://example.test/">other</a><img src="${listed}">`);
  const problems = checkSite(dir, { base: "/", site: "https://keel-agents.github.io" });
  assert.equal(problems.length, 3, problems.join("\n"));
  const external = JSON.parse(fs.readFileSync(new URL("../src/data/external-links.json", import.meta.url), "utf8"));
  for (const [id, l] of Object.entries(external.links)) {
    assert.match(l.url, /^https:\/\//, id);
    assert.match(l.checked, /^\d{4}-\d{2}-\d{2}$/, id);
    assert.ok(l.label.trim(), id);
  }
});

test("the model set-up page has a section for every kind and every fix the app links to", () => {
  const html = read(closed, "docs/models/index.html");
  for (const id of ["builtin", "local", "lm-studio", "anthropic", "openai", "google-ai-studio", "vertex-ai",
    "openai-compatible", "huggingface", "runtime-not-running", "model-not-pulled", "wrong-address", "no-model",
    "builtin-not-downloaded", "builtin-runtime-missing", "builtin-cpu", "builtin-failed", "no-key", "key-refused", "model-unknown",
    "no-base-url", "timeout", "unreachable", "vertex", "unknown", "debug"]) {
    assert.match(html, new RegExp(`id="${id}"`), id);
  }
});

test("every keel command a page shows is one Keel has, with options it takes", () => {
  assert.ok(KEEL_DOCS.commands.some((c) => c.path === "mcp setup"), "command reference missing");
  const problems = htmlFiles(closed).flatMap((file) =>
    unknownCommands(fs.readFileSync(file, "utf8"), KEEL_DOCS.commands, KEEL_DOCS.groups.map((g) => g.name))
      .map((p) => `${path.relative(closed, file)}: ${p}`));
  assert.deepEqual(problems, []);
});

test("the command check catches a wrong command or option", () => {
  const commands = [{ path: "mcp setup", options: ["--check"] }, { path: "context trace", options: [] }];
  const html = '<code>keel mcp setup --check</code><code>keel mcp setup --nope</code><code>keel context</code>' +
    '<code>keel bogus</code><pre><code>/A/keel-backend cli mcp setup --check\nkeel context trace &lt;id&gt;</code></pre>';
  assert.deepEqual(unknownCommands(html, commands), ["keel mcp setup --nope", "keel bogus"]);
  // A group outside the docs scope may be named alone, not used.
  assert.deepEqual(unknownCommands("<code>keel skill</code><code>keel skill install x</code>", commands, ["skill"]),
    ["keel skill install (add skill to keel-docs-groups.json)"]);
});

test("the docs data holds only the groups the site documents", () => {
  const scope = JSON.parse(fs.readFileSync(new URL("../src/data/keel-docs-groups.json", import.meta.url), "utf8"));
  const tops = new Set(KEEL_DOCS.commands.map((c) => c.path.split(" ")[0]));
  assert.deepEqual([...tops].sort(), [...scope].sort());
  for (const g of scope) assert.ok(KEEL_DOCS.groups.some((x) => x.name === g), `no such group: ${g}`);
});

test("editor setup shows the entry keel mcp setup writes", () => {
  const editors = read(closed, "docs/editors/index.html");
  const vscode = KEEL_DOCS.editors.find((e) => e.id === "vscode");
  assert.ok(editors.includes(vscode.user_file));
  assert.ok(editors.includes(KEEL_DOCS.engine.mac));
  for (const arg of vscode.entry.args) assert.ok(editors.includes(`&quot;${arg}&quot;`) || editors.includes(`"${arg}"`), arg);
});

test("testers always have a way to send feedback, and it is never a link to another site", () => {
  // Nothing configured: every docs page tells testers to reply to their invitation.
  for (const file of DOC_FILES) {
    const html = read(closed, file);
    assert.match(html, /data-feedback/, file);
    assert.match(html, /Reply to your invitation email/, file);
  }
  assert.ok(!read(closed, "index.html").includes(">Feedback</a>"), "footer link with no address");
  // FAQ no longer sends people to a waitlist that isn't open.
  assert.ok(!/is the way to reach us/.test(read(closed, "docs/faq/index.html")));
  // A feedback address on its own: footer and docs use it, and the waitlist stays closed.
  for (const file of ["index.html", "docs/troubleshooting/index.html"]) {
    assert.match(read(feedbackOnly, file), /href="mailto:beta@example\.test\?subject=/, file);
  }
  assert.ok(!read(feedbackOnly, "index.html").includes("<form"));
  assert.match(read(feedbackOnly, "privacy/index.html"), /collects no personal data/);
  // With only the contact address, feedback falls back to it.
  assert.match(read(open, "docs/install/index.html"), /href="mailto:hello@example\.test\?subject=/);
  assert.deepEqual(checkSite(feedbackOnly, { base: "/", site: "https://keel-agents.github.io", allowHrefPrefixes: ALLOW }), []);
});

const { OFF_BY_DEFAULT } = await import("../src/data/capabilities.ts");

test("features switched off on a fresh install are marked, on every page that shows them", () => {
  const caps = read(closed, "capabilities/index.html");
  for (const c of CAPABILITIES) {
    for (const f of c.features) assert.equal(caps.includes(`data-off="${f.id}"`), OFF_BY_DEFAULT.has(f.id), `${c.id}/${f.id}`);
  }
  // The first release's own features are never marked off.
  for (const id of ["context-intake", "context-mcp-server", "editor-setup", "context-trace", "skills-registry"]) {
    assert.ok(!OFF_BY_DEFAULT.has(id), id);
  }
  for (const id of ["agent-builder", "watchers", "requirements"]) {
    assert.match(caps, new RegExp(`data-off-capability="${id}"`), id);
  }
  assert.ok(!caps.includes('data-off-capability="context-lifecycle"'));
  assert.match(caps, /id="off-by-default"/);
  const uses = read(closed, "use-cases/index.html");
  for (const u of USE_CASES) {
    const off = Boolean(CAPABILITIES.find((c) => c.id === u.capabilities[0])?.offByDefault);
    assert.equal(uses.includes(`data-off-use-case="${u.id}"`), off, u.id);
  }
  assert.match(read(closed, "index.html"), /Off in beta-1/);
});

test("a feature marked off that the catalog doesn't have stops the build", () => {
  assert.throws(() => merge(STATUS, PROSE, new Set(["teleport"])), /teleport is marked off by default but is not in the catalog/);
});

test("a feature still waiting for its status can be marked off, so the status pull request keeps the marks", () => {
  for (const id of ["a2a-caller-checks", "remote-agents", "trace-scoring", "eval-gate"]) assert.ok(OFF_BY_DEFAULT.has(id), id);
  assert.doesNotThrow(() => merge(STATUS, PROSE, OFF_BY_DEFAULT));
  // A status file that carries them: the agent builder is still off as a whole.
  const builder = STATUS.capabilities.find((c) => c.id === "agent-builder");
  const withNew = { ...STATUS, capabilities: STATUS.capabilities.map((c) => c !== builder ? c : { ...c, features: [...c.features.filter((f) => !["a2a-caller-checks", "remote-agents"].includes(f.id)),
    { id: "a2a-caller-checks", name: "Agent-to-agent caller checks", surfaces: { cli: "pass" } },
    { id: "remote-agents", name: "Remote agents and sub-agents", surfaces: { cli: "pass" } }] }) };
  assert.equal(merge(withNew, PROSE).find((c) => c.id === "agent-builder").offByDefault, true);
});

test("the integrations list names the first release's editors and what is switched off", () => {
  const html = read(closed, "index.html");
  const chip = (name) => html.match(new RegExp(`<li class="chip"[^>]*>\\s*${name.replace(/[()]/g, "\\$&")}\\s*<span class="badge (\\w+)"[^>]*>[^<]*</span>\\s*(<span[^>]*data-beta="(\\w+)")?`));
  for (const name of ["VS Code with Copilot", "Google Antigravity"]) {
    const m = chip(name);
    assert.ok(m, name);
    assert.equal(m[1], "available", name);
    assert.equal(m[3], "tested", name);
  }
  const devin = chip("Devin (cloud and CLI)");
  assert.ok(devin);
  assert.equal(devin[3], "off");
  assert.match(html, /id="first-release-editors"/);
});

const PAGES = ["index.html", "capabilities/index.html", "use-cases/index.html", "releases/index.html", "contact/index.html", "privacy/index.html", "404.html", ...DOC_FILES];

test("the chat adds no code to any page until its endpoint and a contact address are both set", () => {
  for (const dir of [closed, open, chatHalf, chatPlainHttp]) {
    for (const file of PAGES) {
      const html = read(dir, file);
      assert.ok(!html.includes("<user-intake"), file);
      assert.ok(!html.includes("user-intake.js"), file);
    }
    assert.ok(!read(dir, "privacy/index.html").includes("data-privacy-chat"));
  }
  assert.match(read(chatHalf, "privacy/index.html"), /collects no personal data/);
});

test("with the chat on, every page loads it from this site and the privacy page explains it", () => {
  for (const file of PAGES) {
    const html = read(chatOpen, file);
    assert.match(html, /<user-intake endpoint="https:\/\/relay\.example\.test" product="keel" name="Keel" features="chat issues" privacy="\/privacy\/#chat"[^>]*><\/user-intake>/, file);
    assert.match(html, /<script type="module" src="\/chat\/user-intake\.js"><\/script>/, file);
  }
  assert.deepEqual(checkSite(chatOpen, { base: "/", site: "https://keel-agents.github.io", allowHrefPrefixes: ALLOW }), []);
  const privacy = read(chatOpen, "privacy/index.html");
  assert.match(privacy, /id="chat"/);
  assert.match(privacy, /data-privacy-chat/);
  assert.match(privacy, /Anthropic/);
  assert.match(privacy, /Confirm/);
  assert.match(privacy, /mailto:hello@example\.test/);
  assert.ok(!/collects no personal data/.test(privacy));
});

test("the chat widget only talks to its relay, keeps the key in the tab, and links only to this site", () => {
  const js = fs.readFileSync(path.join(root, "public/chat/user-intake.js"), "utf8");
  assert.equal((js.match(/innerHTML/g) ?? []).length, 1, "only the static template uses innerHTML");
  assert.equal((js.match(/fetch\(/g) ?? []).length, 1);
  assert.match(js, /fetch\(this\.#endpoint \+ path/);
  assert.match(js, /credentials: "omit"/);
  assert.ok(!/localStorage|document\.cookie|eval\(|new Function/.test(js));
  assert.match(js, /new URL\(l\.url\)\.origin === location\.origin/);
  assert.match(js, /"\/v1\/confirm"/);
  assert.ok(fs.existsSync(path.join(chatOpen, "chat", "user-intake.js")));
});

test("every build writes the chat's docs index from the site's own pages", () => {
  const index = JSON.parse(read(closed, "chat/docs-index.json"));
  assert.equal(index.schema, 1);
  assert.ok(index.chunks.length > 20, String(index.chunks.length));
  for (const c of index.chunks) {
    assert.ok(c.url.startsWith("https://keel-agents.github.io/"), c.url);
    assert.ok(c.text.length > 0 && c.text.length <= 1500, c.url);
    assert.ok(!/<\/?(p|div|a|span|code|li|ul|h[1-6]|section|script|style)\b/i.test(c.text), c.url);
  }
  assert.ok(!index.chunks.some((c) => /\/(privacy|contact)\/|404/.test(c.url)));
  const win = index.chunks.find((c) => c.url === "https://keel-agents.github.io/docs/install/#windows");
  assert.ok(win, "install page's Windows section");
  assert.equal(win.title, "Install Keel");
  const project = JSON.parse(read(projectSite, "chat/docs-index.json"));
  assert.ok(project.chunks.every((c) => c.url.startsWith("https://keel-agents.github.io/keelyard-web/")));
  const custom = JSON.parse(read(customDomain, "chat/docs-index.json"));
  assert.ok(custom.chunks.every((c) => c.url.startsWith("https://keel.example.test/")));
});
