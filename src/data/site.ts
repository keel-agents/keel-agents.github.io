/**
 * Build-time switches. The waitlist opens only when both are set: a form that
 * posts nowhere is worse than none, and collecting emails without a contact for
 * data requests would make the privacy page untrue.
 */
export const WAITLIST_ENDPOINT = (import.meta.env.PUBLIC_WAITLIST_ENDPOINT ?? "").trim();
export const CONTACT_EMAIL = (import.meta.env.PUBLIC_CONTACT_EMAIL ?? "").trim();
export const WAITLIST_OPEN = WAITLIST_ENDPOINT !== "" && CONTACT_EMAIL !== "";

/**
 * Where the contact form posts. Same rule as the waitlist: the form shows only
 * when there is also a contact address, so the privacy page can say where to ask
 * about or remove what was sent. It can be the waitlist's form service or another.
 */
export const CONTACT_ENDPOINT = (import.meta.env.PUBLIC_CONTACT_ENDPOINT ?? "").trim();
export const CONTACT_OPEN = CONTACT_ENDPOINT !== "" && CONTACT_EMAIL !== "";

/**
 * Where beta testers send feedback and bug reports. FEEDBACK_EMAIL if set,
 * otherwise the data-requests address. With neither, pages tell testers to
 * reply to their invitation email, which is how the private beta reaches them.
 * A mailto link, so the site still loads nothing from anywhere else.
 */
export const FEEDBACK_EMAIL = (import.meta.env.PUBLIC_FEEDBACK_EMAIL ?? "").trim() || CONTACT_EMAIL;
