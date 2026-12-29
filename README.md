# Vesper Relay

A short, independent action platformer set on Kronox. It reinterprets the 1991 game **Metal Mutant** by Silmarils. The new campaign has three regions, six optional KYO upgrades, two guardians, five trials at Kheops 15000 and a final confrontation with AROD-7. A separate Classic player runs the original scripts with your own files.

**[Play in your browser](https://pavelvasin.github.io/vesper-relay/)**  ·  [Mac & offline downloads](https://github.com/pavelvasin/vesper-relay/releases/latest)  ·  [Руководство на русском](README.ru.md)

[![Vesper Relay on Kronox](assets/title.png)](https://pavelvasin.github.io/vesper-relay/)

## Play

On the [game page](https://pavelvasin.github.io/vesper-relay/), choose **New game** and then **Deploy**. For offline play, download the standalone HTML from [Releases](https://github.com/pavelvasin/vesper-relay/releases/latest) or open `index.html` from a checkout. There is no server, installation or network requirement. The new campaign needs no additional files. For Classic, select your original DOS game directory when prompted. The player reads .IO and .FIC data locally. It does not run the DOS executables.

The main menu and pause menu include a field manual. Select EN or RU for interface text, story and tips. The Classic player keeps the original pixel graphics and provides EN/RU captions for 271 recognized strings from the French TEXTE.IO edition. Menu artwork, image lettering and unrecognized messages stay in the original language. English is the initial interface language.

| Action | Default |
| --- | --- |
| Move | A / D or left / right |
| Jump | Space or up |
| Attack | J or hold the left mouse button |
| Dash | Left Shift, including in midair |
| Choose Cyborg, Tank, Dino | 1, 2, 3 or F1, F2, F3 |
| Cycle forms | Q |
| Deploy or recall Cyberstyx in Dino form | E near a 007 lock |
| Pilot Cyberstyx | Arrows, or A / D, Space and S |
| Replay the musical trial | E at the lock |
| Pause | Escape |

Use Cyborg's axe to intercept projectiles, Tank to target flyers, and Dino to melt ice. Enter each lock number by selecting the corresponding form and tapping attack. **Story** difficulty leaves the musical pattern visible. Every ALOG restores armor and saves progress. Two KYO cartridges grant an armor segment. Collect all six for the extended ending.

In Classic use Space and Enter for the introduction and menus, arrows to move, Shift plus direction to act, and F1–F3 or the number keys to change form. Classic room saves are separate. Select LOAD in the original game to resume. Browser data and app data are local to each player. Browsers can treat each file path separately and private browsing may discard saves.

## Build

Python 3.10+ packs the game and all artwork in one file. The optional manual import needs Poppler's `pdfimages` and the six-page English/Italian JPEG scan. On a Mac the wrapper uses the Command Line Tools, Swift, AppKit and WebKit. Run these commands from this directory.

```sh
python3 build.py
bash mac/build.sh
```

For a personal offline build with data and scans, supply both local paths. Replace the example paths with your own.

```sh
python3 build.py --game "/path/to/Metal_Mutant_EN" --manual "/path/to/Metal.Mutant-Manual.pdf"
bash mac/build.sh
```

Output is under `dist/`. The Mac build is ad hoc signed for the build machine's CPU architecture and targets macOS 13+. It has no Developer ID signature or Apple notarization. Run the gameplay regression with `node tests/campaign.mjs` on Node 22+ and the app launch check with `"dist/Vesper Relay.app/Contents/MacOS/VesperRelay" --smoke-test`.

## Project notes

- `world.js` runs the simulation at 120 Hz. `draw.js` draws animated machines and layered scenery on a high-DPI Canvas. `sound.js` synthesizes effects and the score locally. `ui.js` owns input, menus and localization.
- [Background art and prompts](ART.md). Interface references include [Apple's game design guidance](https://developer.apple.com/design/human-interface-guidelines/designing-for-games/) and [Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/basic/).
- The [Classic engine](https://github.com/kznsq/metal-mutant-web) by falinc is bundled under its [MIT license](vendor/LICENSE-Metal-Mutant-Web.txt). See [integration notes](vendor/NOTICE.md).
- The original game, its characters, text and manual have their respective rights holders. This is an unofficial adaptation. The engine's MIT license does not cover the rest of the project. There is no project-wide license. This repository excludes original game files and scanned manual pages. Use your own copy with Classic.
