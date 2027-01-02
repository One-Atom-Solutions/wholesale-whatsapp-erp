import { test } from "node:test";
import assert from "node:assert/strict";
import { Problem, problemText, toLang, translate } from "../src/lib/i18n.ts";

test("translates text, errors and field labels", () => {
  assert.equal(toLang("xx"), "en");
  assert.equal(translate("en", "{name}: only {n} in stock.", { name: "Pen", n: 2 }), "Pen: only 2 in stock.");
  const error = new Problem("{label}: enter a whole number, 0 or more.", { label: "Quantity" });
  assert.match(problemText("roman", error, "Could not save."), /^Quantity:/);
  assert.match(problemText("ur", error, "Could not save."), /^تعداد:/);
  // unexpected errors are never shown
  assert.equal(problemText("en", new Error("secret detail"), "Could not save."), "Could not save.");
});
