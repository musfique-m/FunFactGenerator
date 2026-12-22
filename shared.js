// Helpers used by the popup.
import { FACTS_BY_TOPIC } from "./facts.js";

const MIN_CHOICES = 10;

const allFacts = [];
const factsByTopic = Object.fromEntries(Object.keys(FACTS_BY_TOPIC).map((topic) => [topic, []]));
for (const [mainTopic, entries] of Object.entries(FACTS_BY_TOPIC)) {
  for (const entry of entries) {
    const [fact, ...otherTopics] = [entry].flat();
    allFacts.push(fact);
    for (const topic of [mainTopic, ...otherTopics]) (factsByTopic[topic] ??= []).push(fact);
  }
}

export const TOPICS = Object.keys(factsByTopic).filter((topic) => factsByTopic[topic].length);

export const LENGTH_STEPS = [
  { label: "Very short", max: 60 },
  { label: "Short", max: 100 },
  { label: "Medium", max: 150 },
  { label: "Long", max: 200 },
  { label: "Very long", max: Infinity },
];

const DEFAULT_SETTINGS = { topics: [], lengthOn: false, lengthStep: 2 };

export async function loadSettings() {
  const settings = await chrome.storage.local.get(DEFAULT_SETTINGS);
  settings.topics = settings.topics.filter((topic) => TOPICS.includes(topic));
  return settings;
}

export function saveSettings(settings) {
  return chrome.storage.local.set(settings);
}

export function matchingFacts({ topics, lengthOn, lengthStep }) {
  const facts = topics.length
    ? [...new Set(topics.flatMap((topic) => factsByTopic[topic]))]
    : allFacts;
  if (!lengthOn) return { facts, widened: false };

  const min = lengthStep === 0 ? 0 : LENGTH_STEPS[lengthStep - 1].max + 1;
  const { max } = LENGTH_STEPS[lengthStep];
  const distance = (fact) => Math.max(min - fact.length, fact.length - max, 0);
  const exact = facts.filter((fact) => distance(fact) === 0);
  if (exact.length >= MIN_CHOICES || exact.length === facts.length) {
    return { facts: exact, widened: false };
  }
  const closest = facts.toSorted((a, b) => distance(a) - distance(b)).slice(0, MIN_CHOICES);
  return { facts: closest, widened: true };
}

export function pickFact(settings, last) {
  const { facts } = matchingFacts(settings);
  const others = facts.filter((fact) => fact !== last);
  const choices = others.length ? others : facts;
  return choices[Math.floor(Math.random() * choices.length)];
}

// Runs in the active tab. Inserts `text` at the caret of the focused
// input/textarea/contenteditable, replacing `previous` if it is still right
// before the caret, and returns true on success.
// Must be self-contained — it's serialized by chrome.scripting.executeScript.
export function insertIntoFocusedField(text, previous) {
  function deepActive(root) {
    let el = root.activeElement;
    while (el && el.shadowRoot && el.shadowRoot.activeElement) {
      el = el.shadowRoot.activeElement;
    }
    return el;
  }
  function endsWithPrevious(before) {
    // Rich text fields store some spaces as non-breaking ones.
    const plain = (s) => s.replaceAll("\u00a0", " ");
    return Boolean(previous) && plain(before).endsWith(plain(previous));
  }
  const el = deepActive(document);
  if (!el) return false;
  const tag = el.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") {
    let start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? el.value.length;
    if (start === end && endsWithPrevious(el.value.slice(0, start))) start -= previous.length;
    el.value = el.value.slice(0, start) + text + el.value.slice(end);
    const pos = start + text.length;
    try { el.setSelectionRange(pos, pos); } catch (_) {}
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }
  if (el.isContentEditable) {
    el.focus();
    const selection = document.getSelection();
    const { anchorNode: node, anchorOffset: end } = selection;
    if (
      selection.isCollapsed &&
      node?.nodeType === Node.TEXT_NODE &&
      endsWithPrevious(node.data.slice(0, end))
    ) {
      selection.setBaseAndExtent(node, end - previous.length, node, end);
    }
    return document.execCommand("insertText", false, text);
  }
  return false;
}

export async function insertAtCursorInActiveTab(text, previous) {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || tab.id == null) return false;
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      args: [text, previous],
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
