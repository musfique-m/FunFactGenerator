# Fun Fact Generator

A tiny Chromium (Chrome / Edge / Brave / Opera, Manifest V3) extension that drops a random fun fact into whatever text field you're focused on — or copies it to your clipboard if there isn't one.

## Features

- **One-click insert** — click the toolbar icon to insert a random fact at the caret in the focused `<input>`, `<textarea>`, or `contenteditable` element.
- **Keyboard shortcut** — press `Alt+Shift+Y` (Windows/Linux) or `⌥⇧Y` / `Option+Shift+Y` (macOS) to open the popup and insert a fact.
- **Clipboard fallback** — if nothing is focused (or the page blocks scripting), the fact is copied so you can paste it with `⌘V` / `Ctrl+V`.
- **Reroll** — 🎲 button in the popup to swap the fact for a different one. If you have typed after the fact or changed it, your text stays and the new fact is added at the cursor.
- **Topics** — a list in the popup limits facts to one or more of nine topics. It starts on "Any topic".
- **Fact length** — a slider in the popup limits facts to one of five lengths, from "Very short" (up to 60 characters) to "Very long" (over 200). It is off by default.
- **No network, no tracking** — facts are bundled locally in [facts.js](facts.js).

## Install (unpacked)

### Chrome / Edge / Brave / Opera

1. Go to `chrome://extensions`.
2. Enable **Developer mode** (top-right).
3. Click **Load unpacked** and select this folder.

> If the keyboard shortcut isn't active after loading, open `chrome://extensions/shortcuts`, find *Fun Fact Generator*, and press `Alt+Shift+Y` (`⌥⇧Y` on macOS) in the field. Chrome does not re-apply manifest-suggested shortcuts to already-installed extensions.

## Usage

- Focus a text field on any page, then either click the extension icon or press `Alt+Shift+Y` (`⌥⇧Y` on macOS).
- Open the popup and click 🎲 to reroll until you get a fact you like.
- To pick topics, open **Topics** in the popup and tick as many as you like. To pick a length, tick **Fact length** and move the slider. The next 🎲 click uses both, and so does the shortcut. The extension remembers your choices.
- If your topics have fewer than 10 facts of the length you picked, the popup adds the closest lengths from the same topics and tells you so.
- The shortcut can be rebound at `chrome://extensions/shortcuts`.

## Project layout

| File | Purpose |
| --- | --- |
| [manifest.json](manifest.json) | MV3 manifest — permissions, popup, and the `Alt+Shift+Y` shortcut, which acts as a click on the icon. |
| [popup.html](popup.html) / [popup.css](popup.css) / [popup.js](popup.js) | Popup UI, reroll logic, and the topic and length settings. |
| [shared.js](shared.js) | Helpers (`loadSettings`, `saveSettings`, `matchingFacts`, `pickFact`, `insertIntoFocusedField`, `insertAtCursorInActiveTab`, `writeClipboardText`), imported as ES modules by the popup. |
| [facts.js](facts.js) | The facts, grouped by topic — edit freely to add your own. |
| [icons/](icons) | 16 / 48 / 128 px toolbar icons. |

## Adding your own facts

Open [facts.js](facts.js) and find your topic's list in `FACTS_BY_TOPIC`. Add your fact to it as a new line in quotes, ending with a comma. Then reload the extension.

To show a fact under more than one topic, write it once in its main list, with the other topics after it:

```js
["A cat was once mayor of a town in Alaska.", "Places, laws and holidays"],
```

To add a topic, add a new list with the topic's name. It shows up in the popup by itself, as long as it has at least one fact.

## Permissions

- `activeTab` + `scripting` — run the insert-at-cursor helper in the current tab when you invoke the extension.
- `clipboardWrite` — copy the fact to the clipboard when it can't be inserted, such as on protected pages (chrome://, Web Store, PDF viewer, new-tab).
- `storage` — save your topic and length settings in the browser.

No host permissions, no network, no tracking.

## License

[MIT](LICENSE) © Musfique Mahboob
