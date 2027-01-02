import { Problem, problemText } from "./i18n";
import { currentLang } from "./lang";

export type FormState = { ok?: boolean; error?: string; values?: Record<string, string> };

// Turns a thrown error into a form message. Passwords are never echoed back.
export async function attempt(form: FormData, work: () => Promise<void>): Promise<FormState> {
  try {
    await work();
    return { ok: true };
  } catch (e) {
    if (!(e instanceof Problem)) console.error(e); // wrong input is not a server fault
    const values = Object.fromEntries(
      [...form].filter(([k]) => !/password|token/i.test(k)).map(([k, v]) => [k, String(v)]),
    );
    return { error: problemText(await currentLang(), e, "Could not save."), values };
  }
}
