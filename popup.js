import {
  LENGTH_STEPS,
  TOPICS,
  loadSettings,
  saveSettings,
  matchingFacts,
  pickFact,
  insertAtCursorInActiveTab,
  writeClipboardText,
} from "./shared.js";

const statusEl = document.getElementById("status");
const factEl = document.getElementById("fact");
const hintEl = document.getElementById("hint");
const rerollBtn = document.getElementById("reroll");
const topicsEl = document.getElementById("topics");
const topicsLabelEl = document.getElementById("topics-label");
const topicAnyEl = document.getElementById("topic-any");
const lengthOnEl = document.getElementById("length-on");
const lengthStepEl = document.getElementById("length-step");
const lengthLabelEl = document.getElementById("length-label");
const lengthNoteEl = document.getElementById("length-note");

const topicEls = TOPICS.map((topic) => {
  const input = document.createElement("input");
  input.type = "checkbox";
  input.value = topic;
  const label = document.createElement("label");
  label.append(input, topic);
  topicsEl.append(label);
  return input;
});

const settings = await loadSettings();
let currentFact = null;
let insertedFact = null;
let delivering = false;

function renderSettings() {
  const { label } = LENGTH_STEPS[settings.lengthStep];
  topicAnyEl.checked = settings.topics.length === 0;
  for (const el of topicEls) el.checked = settings.topics.includes(el.value);
  topicsLabelEl.textContent =
    settings.topics.length > 1 ? `${settings.topics.length} selected` : settings.topics[0] ?? "Any";
  lengthOnEl.checked = settings.lengthOn;
  lengthStepEl.disabled = !settings.lengthOn;
  lengthStepEl.max = LENGTH_STEPS.length - 1;
  lengthStepEl.value = settings.lengthStep;
  lengthStepEl.setAttribute("aria-valuetext", label);
  lengthLabelEl.textContent = settings.lengthOn ? label : "Any";
  lengthNoteEl.hidden = !matchingFacts(settings).widened;
}

function updateSettings(changes) {
  Object.assign(settings, changes);
  renderSettings();
  saveSettings(settings);
}

async function showAndDeliver() {
  currentFact = pickFact(settings, currentFact);
  factEl.textContent = currentFact;
  statusEl.classList.remove("error");
  statusEl.textContent = "Working…";

  if (await insertAtCursorInActiveTab(currentFact, insertedFact)) {
    insertedFact = currentFact;
    statusEl.textContent = "✓ Inserted at cursor!";
    hintEl.textContent = "Dropped into the focused text field.";
    return;
  }

  if (await writeClipboardText(currentFact)) {
    statusEl.textContent = "✓ Copied to clipboard!";
    hintEl.textContent = "No text field focused — press ⌘V (or Ctrl+V) to paste.";
  } else {
    statusEl.textContent = "Couldn't insert or copy — select the text manually.";
    statusEl.classList.add("error");
    hintEl.textContent = "";
  }
}

async function deliverOnce() {
  if (delivering) return;
  delivering = true;
  try {
    await showAndDeliver();
  } finally {
    delivering = false;
  }
}

rerollBtn.addEventListener("click", () => {
  rerollBtn.classList.remove("rolling");
  // Force reflow so the CSS animation restarts on every click.
  void rerollBtn.offsetWidth;
  rerollBtn.classList.add("rolling");
  deliverOnce();
});

topicAnyEl.addEventListener("change", () => {
  updateSettings({ topics: [] });
});

for (const el of topicEls) {
  el.addEventListener("change", () => {
    updateSettings({ topics: topicEls.filter((t) => t.checked).map((t) => t.value) });
  });
}

lengthOnEl.addEventListener("change", () => {
  updateSettings({ lengthOn: lengthOnEl.checked });
});

lengthStepEl.addEventListener("input", () => {
  updateSettings({ lengthStep: lengthStepEl.valueAsNumber });
});

renderSettings();
deliverOnce();
