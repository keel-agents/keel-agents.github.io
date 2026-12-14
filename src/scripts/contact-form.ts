/**
 * Sends the contact form in the page instead of leaving the site.
 *
 * Without JavaScript the form is a plain HTML POST to the form service (Formspree),
 * which shows its own thank-you page. With it, the form posts with
 * `Accept: application/json`, which Formspree answers with JSON, and the result is
 * shown right under the form. No library is loaded: the site promises no third-party
 * scripts, so this follows Formspree's plain JavaScript guide by hand.
 *
 * Anything the script can't read as a clear answer (a network failure, a response
 * that isn't JSON, an error without a message, such as a CAPTCHA the service wants
 * to show) falls back to the plain POST, so a message is never silently lost.
 */

export type Outcome =
  | { kind: "sent" }
  | { kind: "invalid"; messages: string[] }
  | { kind: "fallback" };

/** The messages in a Formspree error body: `{ errors: [{ message, field?, code? }] }`. */
export function errorMessages(data: unknown): string[] {
  if (!data || typeof data !== "object" || !Array.isArray((data as { errors?: unknown }).errors)) return [];
  return ((data as { errors: unknown[] }).errors)
    .map((e) => (e && typeof e === "object" ? (e as { message?: unknown }).message : undefined))
    .filter((m): m is string => typeof m === "string" && m.trim() !== "")
    .map((m) => m.trim());
}

/** What to do with the service's answer. */
export async function readOutcome(response: { ok: boolean; json(): Promise<unknown> }): Promise<Outcome> {
  if (response.ok) return { kind: "sent" };
  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    return { kind: "fallback" };
  }
  const messages = errorMessages(data);
  return messages.length ? { kind: "invalid", messages } : { kind: "fallback" };
}

/** Wires one form. Exported for the page; does nothing on import. */
export function enhance(form: HTMLFormElement, send: typeof fetch = fetch): void {
  const status = form.querySelector<HTMLElement>("[data-contact-status]");
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  const label = button?.textContent ?? "";
  let sending = false;

  const say = (text: string, tone: "info" | "error" | "ok") => {
    if (!status) return;
    status.textContent = text;
    status.dataset.tone = tone;
    status.hidden = false;
  };
  const busy = (on: boolean) => {
    sending = on;
    if (!button) return;
    button.disabled = on;
    button.textContent = on ? "Sending…" : label;
  };
  const plainPost = () => {
    // HTMLFormElement.submit() skips the submit event, so this can't loop.
    busy(false);
    form.submit();
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (sending) return;
    busy(true);
    say("Sending your message…", "info");

    let response: Response;
    try {
      response = await send(form.action, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" },
      });
    } catch {
      plainPost();
      return;
    }

    const outcome = await readOutcome(response);
    if (outcome.kind === "sent") {
      form.reset();
      busy(false);
      for (const el of form.querySelectorAll<HTMLElement>("[data-contact-fields]")) el.hidden = true;
      say("Thanks, your message is on its way. We'll reply to the email address you gave.", "ok");
      status?.focus();
      return;
    }
    if (outcome.kind === "invalid") {
      busy(false);
      say(`Your message wasn't sent. ${outcome.messages.join(" ")}`, "error");
      return;
    }
    plainPost();
  });
}
