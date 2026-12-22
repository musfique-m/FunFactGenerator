// Helpers used by the popup.
import { FUN_FACTS } from "./facts.js";

export const LENGTH_STEPS = [
  { label: "Very short", max: 60 },
  { label: "Short", max: 100 },
  { label: "Medium", max: 150 },
  { label: "Long", max: 200 },
  { label: "Very long", max: Infinity },
];

const DEFAULT_SETTINGS = { lengthOn: false, lengthStep: 2 };

export function loadSettings() {
  return chrome.storage.local.get(DEFAULT_SETTINGS);
}

export function saveSettings(settings) {
  return chrome.storage.local.set(settings);
}

function lengthStepOf(fact) {
  return LENGTH_STEPS.findIndex(({ max }) => fact.length <= max);
}

export function pickFact({ lengthOn, lengthStep }, last) {
  const facts = lengthOn
    ? FUN_FACTS.filter((fact) => lengthStepOf(fact) === lengthStep)
    : FUN_FACTS;
  if (facts.length <= 1) return facts[0];
  let next;
  do {
    next = facts[Math.floor(Math.random() * facts.length)];
  } while (next === last);
  return next;
}

// Runs in the active tab. Inserts `text` at the caret of the focused
// input/textarea/contenteditable and returns true on success.
// Must be self-contained — it's serialized by chrome.scripting.executeScript.
export function insertIntoFocusedField(text) {
  function deepActive(root) {
    let el = root.activeElement;
    while (el && el.shadowRoot && el.shadowRoot.activeElement) {
      el = el.shadowRoot.activeElement;
    }
    return el;
  }
  const el = deepActive(document);
  if (!el) return false;
  const tag = el.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") {
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? el.value.length;
    el.value = el.value.slice(0, start) + text + el.value.slice(end);
    const pos = start + text.length;
    try { el.setSelectionRange(pos, pos); } catch (_) {}
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }
  if (el.isContentEditable) {
    el.focus();
    return document.execCommand("insertText", false, text);
  }
  return false;
}

export async function insertAtCursorInActiveTab(text) {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || tab.id == null) return false;
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      args: [text],
      func: insertIntoFocusedField,
    });
    return Boolean(results && results[0] && results[0].result);
  } catch (_) {
    return false;
  }
}

// Writes `text` to the clipboard,
// falling back to a hidden textarea + execCommand when the async API is blocked.
export async function writeClipboardText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (_) {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (_) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }
}
