import { problemText } from "./i18n";
import { currentLang } from "./lang";

export type FormState = { error?: string; values?: Record<string, string> };

// Turns a thrown error into a form message. Passwords are never echoed back.
export async function attempt(form: FormData, work: () => Promise<void>): Promise<FormState> {
  try {
    await work();
    return {};
  } catch (e) {
    console.error(e);
    const values = Object.fromEntries(
      [...form].filter(([k]) => k !== "password").map(([k, v]) => [k, String(v)]),
    );
    return { error: problemText(await currentLang(), e, "Could not save."), values };
  }
}
