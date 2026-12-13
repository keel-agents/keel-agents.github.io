// user-intake: a help chat for a product's website, from user-intake-kit.
// Self-hosted, no dependencies, loads nothing from other sites. It talks only
// to the relay named in its endpoint attribute, and only after the visitor
// presses Send.
//
// Chat intake (the default) answers questions. With features="chat issues"
// (and issue intake on at the relay) it also helps people report problems:
// the assistant checks the docs and code, shows its findings, and drafts a
// report that is filed only when the person presses Confirm.
//
//   <user-intake endpoint="https://relay.example" product="acme" name="Acme"
//                privacy="/privacy/#chat"></user-intake>
//   <script type="module" src="/user-intake.js"></script>
//
// Optional attributes: features ("chat" or "chat issues"), greeting, key-hint
// (where testers find their invite key), accent (a CSS colour for the button
// and header).

const STYLE = `
:host { --accent: #0e3b57; position: fixed; right: 1.25rem; bottom: 1.25rem; z-index: 50; font: 15px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --bg: #fff; --soft: #f4f7fa; --fg: #101820; --muted: #4a5866; --line: #dde4ea; --link: #0b5f8f; --focus: #1d7fc0; --err: #a4262c; }
@media (prefers-color-scheme: dark) { :host { --bg: #0b141c; --soft: #111e29; --fg: #e7eef4; --muted: #a3b2bf; --line: #22313e; --link: #8cc7ec; --focus: #8cc7ec; --err: #ff9b9b; } }
* { box-sizing: border-box; }
:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
button { font: inherit; cursor: pointer; }
.fab { width: 3.5rem; height: 3.5rem; border-radius: 50%; border: 0; background: var(--accent); color: #fff; display: grid; place-items: center; box-shadow: 0 6px 20px rgb(0 0 0 / .25); }
.fab svg { width: 1.7rem; height: 1.7rem; }
.panel { position: absolute; right: 0; bottom: 4.5rem; width: min(24rem, calc(100vw - 2rem)); height: min(36rem, calc(100vh - 7rem)); display: flex; flex-direction: column;
  background: var(--bg); color: var(--fg); border: 1px solid var(--line); border-radius: 12px; box-shadow: 0 12px 40px rgb(0 0 0 / .25); overflow: hidden; }
.panel[hidden] { display: none; }
header { display: flex; align-items: center; justify-content: space-between; padding: .6rem .9rem; background: var(--accent); color: #fff; }
header h2 { font-size: 1rem; margin: 0; }
.x { background: none; border: 0; color: #fff; font-size: 1.4rem; line-height: 1; padding: .2rem .4rem; }
.log { flex: 1; overflow-y: auto; padding: .8rem .9rem; display: flex; flex-direction: column; gap: .6rem; }
.msg { max-width: 88%; padding: .5rem .7rem; border-radius: 10px; white-space: pre-wrap; overflow-wrap: anywhere; }
.me { align-self: flex-end; background: var(--accent); color: #fff; }
.bot { align-self: flex-start; background: var(--soft); }
.note { align-self: center; color: var(--muted); font-size: .85rem; text-align: center; }
.err { color: var(--err); }
.sources { margin: .3rem 0 0; padding-left: 1.1rem; font-size: .9rem; }
.sources a { color: var(--link); }
.chips { display: flex; flex-wrap: wrap; gap: .4rem; }
.chip { border: 1px solid var(--line); background: var(--bg); color: var(--fg); border-radius: 999px; padding: .25rem .7rem; font-size: .9rem; }
.card { align-self: stretch; border: 1px solid var(--line); border-radius: 10px; padding: .7rem .8rem; background: var(--bg); }
.card h3 { font-size: .95rem; margin: 0 0 .3rem; }
.card dl { margin: .4rem 0; font-size: .88rem; display: grid; grid-template-columns: auto 1fr; gap: .15rem .6rem; }
.card dt { color: var(--muted); }
.card dd { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.card ol { margin: .2rem 0 .4rem; padding-left: 1.2rem; font-size: .88rem; }
.row { display: flex; gap: .5rem; flex-wrap: wrap; margin-top: .5rem; }
.primary { background: var(--accent); color: #fff; border: 0; border-radius: 8px; padding: .4rem .8rem; }
.secondary { background: none; color: var(--fg); border: 1px solid var(--line); border-radius: 8px; padding: .4rem .8rem; }
.key { display: flex; gap: .4rem; margin-top: .5rem; }
.key input { flex: 1; min-width: 0; }
form { border-top: 1px solid var(--line); padding: .6rem; display: flex; gap: .4rem; align-items: flex-end; }
textarea, input { font: inherit; color: var(--fg); background: var(--bg); border: 1px solid var(--line); border-radius: 8px; padding: .45rem .55rem; }
textarea { flex: 1; resize: none; min-height: 2.4rem; max-height: 8rem; }
.attach { background: none; border: 1px solid var(--line); color: var(--fg); border-radius: 8px; padding: .4rem .5rem; }
.files { font-size: .82rem; color: var(--muted); padding: 0 .9rem .3rem; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
`;

const ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M8.5 13.5c1.8 1.3 5.2 1.3 7 0"/></svg>`;
const STORE = "user-intake:";
const TYPES = { bug: "Bug", feature: "Improvement", question: "Question", "docs-gap": "Docs gap" };
const ACCEPT = "image/png,image/jpeg,image/webp,text/plain,application/json";

const VERDICTS = {
  "likely-bug": "Looks like a bug",
  "works-as-designed": "Works as designed",
  "docs-gap": "The docs don't cover this",
  "needs-info": "Need a bit more to go on",
  unclear: "Couldn't tell yet",
};

class UserIntake extends HTMLElement {
  #root; #panel; #log; #input; #fab; #files; #busy = false; #pending = [];

  connectedCallback() {
    if (this.#root) return;
    this.#root = this.attachShadow({ mode: "open" });
    this.#root.innerHTML = `<style>${STYLE}</style>
      <div class="panel" role="dialog" aria-modal="false" aria-labelledby="t" hidden>
        <header><h2 id="t"></h2><button class="x" type="button" aria-label="Close chat">×</button></header>
        <div class="log" aria-live="polite"></div>
        <div class="files" hidden></div>
        <form>
          <label class="sr" for="m">Message</label>
          <button class="attach" type="button" aria-label="Attach a screenshot or log" title="Attach a screenshot or log">+</button>
          <input class="sr" type="file" accept="${ACCEPT}" tabindex="-1">
          <textarea id="m" rows="1" maxlength="4000" placeholder="Ask a question or describe a problem"></textarea>
          <button class="primary" type="submit">Send</button>
        </form>
      </div>
      <button class="fab" type="button" aria-expanded="false" aria-label="Open help chat">${ICON}</button>`;
    this.#panel = this.#root.querySelector(".panel");
    this.#log = this.#root.querySelector(".log");
    this.#input = this.#root.querySelector("textarea");
    this.#fab = this.#root.querySelector(".fab");
    this.#files = this.#root.querySelector(".files");
    const name = this.getAttribute("name") || "this product";
    this.#root.querySelector("#t").textContent = this.getAttribute("name") ? `${name} help` : "Help";
    const accent = this.getAttribute("accent");
    if (accent && CSS.supports("color", accent)) this.style.setProperty("--accent", accent);
    const file = this.#root.querySelector("input[type=file]");
    this.#applyFeatures();

    this.#fab.addEventListener("click", () => this.#toggle());
    this.#root.querySelector(".x").addEventListener("click", () => this.#toggle(false));
    this.#root.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); this.#send(this.#input.value); });
    this.#root.querySelector(".attach").addEventListener("click", () => file.click());
    file.addEventListener("change", () => { if (file.files?.[0]) this.#upload(file.files[0]); file.value = ""; });
    this.#input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); this.#send(this.#input.value); }
    });
    this.#root.addEventListener("keydown", (e) => { if (e.key === "Escape" && !this.#panel.hidden) { e.stopPropagation(); this.#toggle(false); } });
    this.#intro();
  }

  // The page says which features it expects; the relay's answer wins once known.
  get #issues() {
    const known = this.#get("features");
    return (known ?? this.getAttribute("features") ?? "chat").split(/[\s,]+/).includes("issues");
  }

  #applyFeatures() {
    const issues = this.#issues;
    this.#root.querySelector(".attach").hidden = !issues;
    this.#input.placeholder = issues ? "Ask a question or describe a problem" : "Ask a question";
    const name = this.getAttribute("name") || "this product";
    this.#fab.setAttribute("aria-label", issues ? `Ask about ${name} or report a problem` : `Ask about ${name}`);
  }

  get #endpoint() { return (this.getAttribute("endpoint") || "").replace(/\/$/, ""); }
  get #product() { return this.getAttribute("product") || ""; }
  #get(k) { try { return sessionStorage.getItem(STORE + k); } catch { return null; } }
  #set(k, v) { try { v == null ? sessionStorage.removeItem(STORE + k) : sessionStorage.setItem(STORE + k, v); } catch {} }

  #toggle(open = this.#panel.hidden) {
    this.#panel.hidden = !open;
    this.#fab.setAttribute("aria-expanded", String(open));
    if (open) this.#input.focus(); else this.#fab.focus();
  }

  #intro() {
    const name = this.getAttribute("name") || "this product";
    const issues = this.#issues;
    this.#add("bot", this.getAttribute("greeting") || (issues
      ? `Hi! Ask me anything about ${name}. If something isn't working, tell me and I'll look into it before we write it up for the team.`
      : `Hi! Ask me anything about ${name}.`));
    const note = this.#add("note", "");
    note.append("Messages go to our assistant. ");
    const a = document.createElement("a");
    a.href = this.getAttribute("privacy") || "/privacy/";
    a.textContent = "Privacy";
    a.style.color = "var(--link)";
    note.append(a);
    const chips = this.#el("div", "chips");
    const options = issues
      ? [["Ask a question", ""], ["Something isn't working", "Something isn't working: "], ["Suggest an improvement", "I have an idea: "]]
      : [];
    for (const [label, text] of options) {
      const b = this.#el("button", "chip", label);
      b.type = "button";
      b.addEventListener("click", () => { this.#input.value = text; this.#input.focus(); });
      chips.append(b);
    }
    if (options.length) this.#log.append(chips);
  }

  #el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  #add(kind, text) {
    const m = this.#el("div", `msg ${kind}`, text);
    if (kind === "note" || kind === "err") m.className = kind === "err" ? "note err" : "note";
    this.#log.append(m);
    this.#log.scrollTop = this.#log.scrollHeight;
    return m;
  }

  async #post(path, body, { key, raw, type } = {}) {
    const headers = { "content-type": type || "application/json" };
    if (key) headers["x-invite-key"] = key;
    const res = await fetch(this.#endpoint + path, { method: "POST", headers, body: raw ?? JSON.stringify(body), credentials: "omit", referrerPolicy: "origin" });
    let data = {};
    try { data = await res.json(); } catch {}
    return { status: res.status, data };
  }

  #problem(status, code) {
    if (status === 429) return code === "report_limit" ? "You've sent a lot of reports today. Please try again tomorrow." : "That's a lot of messages in a short time. Please try again in a little while.";
    if (code === "message_too_long") return "That message is too long. Please shorten it or attach it as a file.";
    if (code === "file_too_large") return "That file is over 2 MB.";
    if (code === "unsupported_type") return "Only screenshots (PNG, JPEG, WebP) and text or JSON logs can be attached.";
    if (code === "draft_not_found") return "That draft has expired. Ask me to write it up again.";
    return "Sorry, the help service isn't answering right now. Please try again shortly.";
  }

  async #send(text) {
    text = text.trim();
    if (!text || this.#busy) return;
    this.#busy = true;
    this.#input.value = "";
    this.#add("me", text);
    const wait = this.#add("note", "Thinking…");
    try {
      const { status, data } = await this.#post("/v1/chat", {
        product: this.#product, session: this.#get("session") || undefined, message: text,
        page: location.href.split("#")[0], source: "web",
        attachments: this.#pending.length ? this.#pending.map((p) => p.id) : undefined,
      });
      wait.remove();
      if (status !== 200) { this.#add("err", this.#problem(status, data.error)); return; }
      if (data.session) this.#set("session", data.session);
      if (Array.isArray(data.features)) { this.#set("features", data.features.join(" ")); this.#applyFeatures(); }
      this.#pending = [];
      this.#showFiles();
      const m = this.#add("bot", data.reply || "");
      this.#sources(m, data.links);
      if (data.findings) this.#findings(data.findings);
      if (data.draft) this.#draft(data.draft);
    } catch {
      wait.remove();
      this.#add("err", this.#problem(0));
    } finally {
      this.#busy = false;
    }
  }

  // Only links on this site are shown, so the chat can't send anyone elsewhere.
  #sources(m, links) {
    const own = (Array.isArray(links) ? links : []).filter((l) => {
      try { return new URL(l.url).origin === location.origin; } catch { return false; }
    }).slice(0, 3);
    if (!own.length) return;
    const ul = this.#el("ul", "sources");
    for (const l of own) {
      const li = this.#el("li");
      const a = this.#el("a", "", l.title || l.url);
      a.href = l.url;
      li.append(a);
      ul.append(li);
    }
    m.append(ul);
  }

  #findings(f) {
    const card = this.#el("div", "card");
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", "What I found");
    card.append(this.#el("h3", "", VERDICTS[f.verdict] || "What I found"));
    card.append(this.#el("p", "", f.summary || ""));
    const dl = this.#el("dl");
    const row = (k, v) => { if (v) { dl.append(this.#el("dt", "", k), this.#el("dd", "", v)); } };
    row("Expected", f.expected);
    row("What you saw", f.observed);
    row("Likely cause", f.cause);
    row("Workaround", f.workaround);
    row("How sure", f.confidence);
    card.append(dl);
    if (Array.isArray(f.references) && f.references.length) {
      const ul = this.#el("ul", "sources");
      for (const r of f.references.slice(0, 10)) ul.append(this.#el("li", "", `${r.path}${r.lines ? `:${r.lines}` : ""}: ${r.note || ""}`));
      card.append(ul);
    }
    this.#log.append(card);
    this.#log.scrollTop = this.#log.scrollHeight;
  }

  #draft(draft) {
    const r = draft.report || {};
    const card = this.#el("div", "card");
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", "Draft report");
    card.append(this.#el("h3", "", r.title || "Draft report"));
    const dl = this.#el("dl");
    const row = (k, v) => { if (v) { dl.append(this.#el("dt", "", k), this.#el("dd", "", v)); } };
    row("Type", TYPES[r.type] || r.type);
    row("Severity", { sev1: "Blocks testing", sev2: "Has a workaround", sev3: "Minor" }[r.severity]);
    row("Summary", r.summary);
    row("Expected", r.expected);
    row("Actual", r.actual);
    row("Version", [r.version, r.os].filter(Boolean).join(", "));
    row("Error", r.error && (r.error.length > 300 ? r.error.slice(0, 300) + "…" : r.error));
    row("Files", r.attachments?.length ? `${r.attachments.length} attached` : "");
    if (r.duplicateOf) row("Same as", `#${r.duplicateOf}`);
    card.append(dl);
    if (Array.isArray(r.steps) && r.steps.length) {
      card.append(this.#el("div", "", "Steps"));
      const ol = this.#el("ol");
      for (const s of r.steps) ol.append(this.#el("li", "", s));
      card.append(ol);
    }
    const buttons = this.#el("div", "row");
    const ok = this.#el("button", "primary", "Confirm and send");
    const edit = this.#el("button", "secondary", "Change something");
    ok.type = edit.type = "button";
    ok.addEventListener("click", () => this.#confirm(draft.id, card, buttons));
    edit.addEventListener("click", () => { this.#input.value = "Please change: "; this.#input.focus(); });
    buttons.append(ok, edit);
    card.append(buttons);
    this.#log.append(card);
    this.#log.scrollTop = this.#log.scrollHeight;
  }

  // Asks once per tab for the tester's invite key; it lives in sessionStorage only.
  #askKey(container, then) {
    const existing = container.querySelector(".key");
    if (existing) { existing.querySelector("input").focus(); return; }
    const wrap = this.#el("div", "key");
    const label = this.#el("label", "sr", "Invite key");
    const input = this.#el("input");
    input.type = "password";
    input.autocomplete = "off";
    input.placeholder = this.getAttribute("key-hint") || "Your invite key";
    input.id = "k" + Math.random().toString(36).slice(2);
    label.htmlFor = input.id;
    const go = this.#el("button", "primary", "Use key");
    go.type = "button";
    const submit = () => { const v = input.value.trim(); if (!v) return; this.#set("key", v); wrap.remove(); then(); };
    go.addEventListener("click", submit);
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); submit(); } });
    wrap.append(label, input, go);
    container.append(wrap);
    input.focus();
  }

  async #confirm(draftId, card, buttons) {
    const key = this.#get("key");
    if (!key) return this.#askKey(card, () => this.#confirm(draftId, card, buttons));
    if (this.#busy) return;
    this.#busy = true;
    for (const b of buttons.querySelectorAll("button")) b.disabled = true;
    try {
      const { status, data } = await this.#post("/v1/confirm", { product: this.#product, session: this.#get("session"), draft: draftId }, { key });
      if (status === 401) {
        this.#set("key", null);
        this.#add("err", data.error === "invite_key_revoked" ? "That invite key is no longer active. Please ask the team for a new one." : "That invite key wasn't recognised. Please check it and try again.");
        for (const b of buttons.querySelectorAll("button")) b.disabled = false;
        return this.#askKey(card, () => this.#confirm(draftId, card, buttons));
      }
      if (status !== 200) {
        this.#add("err", this.#problem(status, data.error));
        for (const b of buttons.querySelectorAll("button")) b.disabled = false;
        return;
      }
      buttons.remove();
      card.append(this.#el("p", "", data.status === "added_to_existing"
        ? `Sent. It matches an earlier report, so it was added to #${data.number}. Thank you!`
        : `Sent as report #${data.number}. The team reviews new reports every day. Thank you!`));
    } catch {
      this.#add("err", this.#problem(0));
      for (const b of buttons.querySelectorAll("button")) b.disabled = false;
    } finally {
      this.#busy = false;
    }
  }

  async #upload(file) {
    if (file.size > 2 * 1024 * 1024) return this.#add("err", this.#problem(413, "file_too_large"));
    if (!ACCEPT.split(",").includes(file.type)) return this.#add("err", this.#problem(415, "unsupported_type"));
    const key = this.#get("key");
    if (!key) {
      this.#add("note", "Attaching files is for beta testers. Enter your invite key first.");
      return this.#askKey(this.#log, () => this.#upload(file));
    }
    const note = this.#add("note", `Uploading ${file.name}…`);
    try {
      const { status, data } = await this.#post(`/v1/attachments?product=${encodeURIComponent(this.#product)}`, null, { key, raw: file, type: file.type });
      note.remove();
      if (status === 401) { this.#set("key", null); return this.#add("err", "That invite key wasn't recognised. Please check it and try again."); }
      if (status !== 200 || !data.id) return this.#add("err", this.#problem(status, data.error));
      this.#pending.push({ id: data.id, name: file.name });
      this.#showFiles();
    } catch {
      note.remove();
      this.#add("err", this.#problem(0));
    }
  }

  #showFiles() {
    this.#files.hidden = !this.#pending.length;
    this.#files.textContent = this.#pending.length ? `Attached to your next message: ${this.#pending.map((p) => p.name).join(", ")}` : "";
  }
}

if (!customElements.get("user-intake")) customElements.define("user-intake", UserIntake);
