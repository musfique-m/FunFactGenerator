import {
  LENGTH_STEPS,
  loadSettings,
  saveSettings,
  pickFact,
  insertAtCursorInActiveTab,
  writeClipboardText,
} from "./shared.js";

const statusEl = document.getElementById("status");
const factEl = document.getElementById("fact");
const hintEl = document.getElementById("hint");
const rerollBtn = document.getElementById("reroll");
const lengthOnEl = document.getElementById("length-on");
const lengthStepEl = document.getElementById("length-step");
const lengthLabelEl = document.getElementById("length-label");

const settings = await loadSettings();
let currentFact = null;

function renderSettings() {
  const { label } = LENGTH_STEPS[settings.lengthStep];
  lengthOnEl.checked = settings.lengthOn;
  lengthStepEl.disabled = !settings.lengthOn;
  lengthStepEl.max = LENGTH_STEPS.length - 1;
  lengthStepEl.value = settings.lengthStep;
  lengthStepEl.setAttribute("aria-valuetext", label);
  lengthLabelEl.textContent = settings.lengthOn ? label : "Any";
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

  if (await insertAtCursorInActiveTab(currentFact)) {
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

rerollBtn.addEventListener("click", () => {
  rerollBtn.classList.remove("rolling");
  // Force reflow so the CSS animation restarts on every click.
  void rerollBtn.offsetWidth;
  rerollBtn.classList.add("rolling");
  showAndDeliver();
});

lengthOnEl.addEventListener("change", () => {
  updateSettings({ lengthOn: lengthOnEl.checked });
});

lengthStepEl.addEventListener("input", () => {
  updateSettings({ lengthStep: lengthStepEl.valueAsNumber });
});

renderSettings();
showAndDeliver();
