// How the contact page reads the form service's answer (Formspree's JSON API).
import { test } from "node:test";
import assert from "node:assert/strict";

const { errorMessages, readOutcome } = await import("../src/scripts/contact-form.ts");
const answer = (ok, body) => ({ ok, json: async () => (body instanceof Error ? Promise.reject(body) : body) });

test("a 2xx answer means the message was sent", async () => {
  assert.deepEqual(await readOutcome(answer(true, { ok: true })), { kind: "sent" });
});

test("Formspree's validation errors are shown to the sender", async () => {
  const body = { errors: [{ field: "email", code: "TYPE_EMAIL", message: "should be an email" }, { message: " " }, {}] };
  assert.deepEqual(await readOutcome(answer(false, body)), { kind: "invalid", messages: ["should be an email"] });
});

test("an answer it can't read falls back to the plain form post, so nothing is lost", async () => {
  assert.deepEqual(await readOutcome(answer(false, new SyntaxError("not json"))), { kind: "fallback" });
  assert.deepEqual(await readOutcome(answer(false, { error: "something" })), { kind: "fallback" });
  assert.deepEqual(await readOutcome(answer(false, { errors: [] })), { kind: "fallback" });
});

test("error messages ignore anything that isn't a message string", () => {
  assert.deepEqual(errorMessages(null), []);
  assert.deepEqual(errorMessages({ errors: "nope" }), []);
  assert.deepEqual(errorMessages({ errors: [null, 3, { message: 4 }, { message: "Too many" }] }), ["Too many"]);
});
