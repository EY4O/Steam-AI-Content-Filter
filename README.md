<div align="center">

<img src="docs/images/icon.png" width="112" alt="AI Content Filter icon">

<h1>AI Content Filter</h1>

<b>Keep games with an AI Generated Content Disclosure out of your Steam store.</b>

<br><br>

<a href="https://github.com/EY4O/Steam-AI-Content-Filter/releases/latest"><img src="https://img.shields.io/github/v/release/EY4O/Steam-AI-Content-Filter" alt="Latest release"></a>
<a href="LICENSE"><img src="https://img.shields.io/github/license/EY4O/Steam-AI-Content-Filter" alt="License"></a>
<a href="https://github.com/EY4O/Steam-AI-Content-Filter/commits"><img src="https://img.shields.io/github/last-commit/EY4O/Steam-AI-Content-Filter" alt="Last commit"></a>
<a href="https://ko-fi.com/looneth"><img src="https://img.shields.io/badge/Ko--fi-Support-FF813F?logo=ko-fi&logoColor=white" alt="Support on Ko-fi"></a>

</div>

AI Content Filter is a [Millennium](https://steambrew.app) plugin for the Steam desktop client. It reads the **AI Generated Content Disclosure** that developers put on their store pages, and hides, blurs or labels those games everywhere you browse the store: search results, the front page and its carousels, your wishlist and the discovery queue. Opening an AI game's own page shows a block screen with the developer's disclosure, so you decide whether to continue.

<div align="center">
<img src="docs/demo.gif" alt="AI Content Filter hiding, blurring and labelling AI games on the Steam store" width="800">
<br><sub><a href="docs/demo.mp4">Watch the demo as MP4</a></sub>
</div>

> **⚠ Requires Millennium.** Install [Millennium](https://steambrew.app) for Steam first. The plugin was built and tested with Millennium 3.6 on Windows.

> **Store page not filtered?** Press **F5** on it. Millennium 3.9.0 and later has a bug that can stop plugins from starting on some store pages; refreshing the page usually gets around it. A fix is proposed in [Millennium #1090](https://github.com/SteamClientHomebrew/Millennium/pull/1090).

## ✨ Key Features

- 🙈 **Three ways to filter** — hide AI games completely, blur them behind a click-to-show veil, or just mark them with an **AI** badge.
- 🛑 **Block screen on game pages** — an AI game's store page opens behind a notice quoting the developer's own disclosure, with **Go back**, **Show page this time** and **Always allow this game**.
- 🗂️ **Works across the store** — search and browse lists, the front page and carousels, your wishlist and the discovery queue.
- 💬 **See what the developers wrote** — hover an **AI** badge or a blurred game to read its disclosure without opening the page.
- 🎮 **Your games stay visible** — games you own or have wishlisted keep the **AI** badge instead of disappearing (each can be switched off).
- ✅ **Per-game allowlist** — allow the games you are fine with; manage the list in the plugin settings or straight from the game's page.
- 🔢 **Hidden-games counter** — a small chip shows how many games were filtered on the page, with **Show** to reveal them for a moment. Turn it off in settings if you'd rather not see it.
- 🌍 **All 30 Steam languages** — detection matches the disclosure heading in every language the store supports, not just English.
- ⚡ **Light on the network** — games that scroll into view are checked up to 40 at a time through Steam's store API, and results are cached for 7 days (adjustable).
- ⌨️ **Keyboard friendly** — the block screen traps focus and **Esc** goes back; blurred games open with **Enter** or **Space**.

## 📸 Screenshots

| | |
|:---:|:---:|
| <img src="docs/images/badge.jpg" alt="Badge mode" width="400"><br>**Badge** — AI games stay in the list with an AI label. | <img src="docs/images/hide.jpg" alt="Hide mode" width="400"><br>**Hide** — AI games disappear; the chip counts them. |
| <img src="docs/images/blur.jpg" alt="Blur mode" width="400"><br>**Blur** — AI games are blurred until you click one. | <img src="docs/images/gate.jpg" alt="Block screen" width="400"><br>**Block screen** — an AI game's page shows the disclosure first. |

<sub>Screenshots are frames from the demo, recorded on the live Steam store (search sorted by newest releases).</sub>

## 📦 Installation

### Option 1: **Download the release** (Recommended)

1. Download `ai-content-filter.star` from the [latest release](https://github.com/EY4O/Steam-AI-Content-Filter/releases/latest). Take the `.star` file, not the source-code ZIP.
2. Fully exit Steam and copy the file into Millennium's plugins folder:

    | Platform | Plugins folder |
    |---|---|
    | Windows | `<Steam folder>\millennium\plugins\` (usually `C:\Program Files (x86)\Steam\millennium\plugins\`) |
    | Linux | `~/.local/share/millennium/plugins/` (not tested yet) |

3. Start Steam and turn on **AI Content Filter** in **Millennium → Plugins**.

### Option 2: **Build and install from source**

You need [Node.js](https://nodejs.org) 18 or newer and Steam with Millennium installed.

```bash
git clone https://github.com/EY4O/Steam-AI-Content-Filter.git
cd Steam-AI-Content-Filter
npm install
```

Open `millennium.toml`, set `output_path = "auto"` under `[compiler]`, then build:

```bash
npx starlight pack --release
```

`auto` writes the plugin straight into Millennium's plugins folder. Restart Steam, then turn the plugin on in **Millennium → Plugins**.

### Option 3: **Manual Installation**

Build with the default `output_path = "dist"`; the packed plugin is written to a file named `dist` in the project folder.

```bash
npx starlight pack --release
```

Copy that file into Millennium's plugins folder as `ai-content-filter.star`:

```powershell
Copy-Item dist "C:\Program Files (x86)\Steam\millennium\plugins\ai-content-filter.star"
```

<sub>Adjust the path if Steam is installed somewhere else. On Linux, copy it to `~/.local/share/millennium/plugins/ai-content-filter.star`.</sub>

Restart Steam and turn the plugin on in **Millennium → Plugins**.

## 🚀 Getting Started

1. Turn on **AI Content Filter** in **Millennium → Plugins** and restart Steam when asked.
2. Open the Steam store and browse, for example **New & Noteworthy** or a search sorted by release date. AI games are hidden as they scroll into view.
3. Open **Millennium → Plugins → AI Content Filter** to pick **Hide**, **Blur** or **Badge only**. The store updates within a few seconds; no restart needed.
4. Hover an **AI** badge or a blurred game to read what the developers disclosed. Click **Show** on the counter in the bottom-right corner to see everything that was filtered on the page.
5. On a game's page, use **Always allow this game** for games you want to see. Remove them later from the allowlist in the settings, or with **Remove from allowlist** on the game's page.

## 📖 How It Works

<details>
<summary><b>🔍 Detection</b></summary>

For games in store lists, the plugin asks Steam's store API (`IStoreBrowseService/GetItems`), which returns the developer's AI disclosure as its own field, separate from mature-content notices and the same in every language.

On a game's own page, and for any game the API can't answer, it reads the **Content Descriptors** box of the store page (`#game_area_content_descriptors`). The disclosure heading is matched in all 30 store languages, and mature-content headings in the same box are ignored, so a game that only has a mature content notice is not flagged.

Any disclosure counts, whatever the developer wrote about how AI was used. The block screen and banner quote the developer's text so you can judge for yourself, and the allowlist covers the games you decide to keep.

</details>

<details>
<summary><b>⚡ Checks and caching</b></summary>

- Store lists don't say whether a game has a disclosure, so the plugin looks it up. Only entries within about one screen of the visible area are checked.
- Games that come into view together are sent to Steam's store API in one request, up to 40 games each. On a test run through 150 newest releases, 91 games were checked with 11 small requests.
- If the API fails, the plugin reads those games' store pages instead for the next 5 minutes. At most three pages load at a time, each stops reading once it passes the content descriptors, and a *Too Many Requests* answer pauses checks for 30 seconds.
- Results are stored in the store's local storage for 7 days by default (1–30 in settings). Games that couldn't be checked (region-locked, removed) are retried after 6 hours. **Clear cache** in settings starts over.

</details>

<details>
<summary><b>🔞 Age-gated games</b></summary>

The store API has no age check, so this only matters for the store-page fallback. When a game's page is behind Steam's age check there, the plugin asks its Lua backend to fetch the page with the usual age-check cookies attached to that single request. Nothing is changed in your Steam account or browser cookies.

</details>

<details>
<summary><b>🧩 What runs where</b></summary>

| Part | Runs in | Does |
|---|---|---|
| `webview/` | Steam's store pages | Scans lists, checks games, draws the badges, blur, chip, banner and block screen. |
| `frontend/` | Steam's main UI | The settings panel under **Millennium → Plugins**. |
| `backend/` | Millennium's Lua runtime | Stores settings and the allowlist, and fetches age-gated pages for the fallback. |

Settings are saved in Millennium's own config file. The store pages pick up changes every few seconds and whenever the window gets focus.

</details>

<details>
<summary><b>🔒 Privacy</b></summary>

The plugin only talks to Steam: `store.steampowered.com` and the public store API at `api.steampowered.com` (API requests are sent without your cookies). It has no telemetry, no external servers and no API keys. Everything it learns stays on your PC.

To keep your own games visible, it reads your owned and wishlisted games from the same endpoint the store page itself uses (`/dynamicstore/userdata/`). That list stays in the page and is never saved or sent anywhere.

</details>

---

## 🧪 Development

Building, project layout and testing are covered in [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## 🤝 Contributing

Bug reports and pull requests are welcome. If a game with a disclosure slips through, or a game without one gets flagged, open an issue with the game's store link and your Steam language.

## 🙏 Credits

- [Millennium](https://github.com/SteamClientHomebrew/Millennium) — the Steam client modding framework this plugin runs on.
- [Millennium PluginTemplate](https://github.com/SteamClientHomebrew/PluginTemplate) — the starting point for the project layout.
- [@steambrew/starlight](https://www.npmjs.com/package/@steambrew/starlight) — the plugin compiler and type definitions.

## ☕ Support

If AI Content Filter keeps your store feed the way you want it, you can support its development:

[![Support me on Ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/looneth)

## 📄 License

[MIT](LICENSE)

## 📜 Changelog

<details>
<summary><b>Every version, newest first</b></summary>

Full notes for each version are on the [GitHub releases page](https://github.com/EY4O/Steam-AI-Content-Filter/releases).

- **1.1.1** — Bug fixes: your mode and allowlist stay in place if settings briefly can't be read, hidden games stay hidden when Steam redraws a card, and stalled or failed store checks recover instead of leaving games unfiltered.
- **1.1.0** — Hover an AI badge or blurred game to read the developer's disclosure; games you own or have wishlisted stay visible with the AI badge; the counter can be turned off in settings.
- **1.0.0** — First release: hide, blur or badge AI games across the store, block screen on game pages, per-game allowlist, and a counter for filtered games.

</details>
