# Vesper Relay · Kronox

**[Play Kronox](https://pavelvasin.github.io/vesper-relay/?v=3.10.0)** · [Download for macOS or offline play](https://github.com/pavelvasin/vesper-relay/releases/latest) · [По-русски](README.ru.md)

[![Vesper Relay](assets/title.png)](https://pavelvasin.github.io/vesper-relay/?v=3.10.0)

Choose **Play Kronox** and a difficulty to start the main expedition. Kenrae has linked his mind to a machine with three bodies. Cross the wetlands, track POL4 through the city, restart the foundry and face Isaak’s trials in five pyramids. Screen numbers identify locations on the map. The first route runs **1 → 129 → 130 → 2**.

**Arcade campaign** opens the three-region side-scrolling game. Its controls and checkpoints are separate. Both modes have an in-game manual. The interface starts in English. Select **RU** to change the menus, dialogue and instructions to Russian.

## Kronox controls

Play with a keyboard. Move with the arrows, use **E** or **Enter** at consoles, and press **Esc** to go back or pause. Switch with **1–3** or **F1–F3**. Hold **Shift** and a direction to use directional moves. Q, W, Z and C stand for the four diagonals.

| Form | Controls |
| --- | --- |
| 1 · Cyborg | ↑ jumps. Jump into space boots, steer with ← → and use Space for thrust. P punches, F extends the fork, Space uses the axe after Z1, G grapples and J fires Jupiter. |
| 2 · Dino | Space bites, Shift + ↑ breathes fire and B fires from the tail. S raises Globos, H activates Bio-Hypnotix and V deploys or recalls Cyberstyx. Fly to a switch and dock again with Dino. In free flight, Space emits a pulse. |
| 3 · Tank | Space fires. Use Shift with an upper diagonal to aim above the horizon. R launches an X44. T scans the patrol with Z21. Z41 reverses left and right for all three bodies. The scout keeps normal controls. |

Some moves need KYO cartridges. The manual tracks the modules you have. Stand under an **ALOG 11** as Cyborg and press **E** to restore power and write the expedition’s single save. The browser, offline HTML and Mac app store progress locally and may have different saves.

In Arcade use A/D or the arrows to move, Space to jump, J to attack, Shift to dash and E for the scout. The form order there is Cyborg, Tank, Dino. See the Arcade manual for remapping.

## Changes in 3.10.0

The title screen now loads just the cover artwork. Choose a campaign to load its art, or open the manual to see individual sheets. If a download fails, select **Retry**. Leaving the window during loading cancels the launch. Returning to the menu releases the large game canvases. The Mac app loads images directly from its own resources.

## Browser statistics in 3.9.0

Statistics are optional. Choose **Allow** on the title screen, or open **Settings → Gameplay statistics**. Declining or leaving the prompt unanswered lets you play without sending reports. A browser privacy signal (GPC or DNT) disables the collector. Offline HTML and the macOS app have no collector.

With permission, the game uses a random local browser ID for up to 60 days. It sends the referral category, mode, active seconds, visited screen IDs, defeats, last screen and completion status to Cloudflare. The game database contains no names, IP addresses, raw URLs, key presses or save files. Reports are purged daily after 60 calendar days. Turn off statistics in Settings to stop future reports and clear the browser ID.

## Changes in 3.8.0

**048 · Kafka** — Stop under the terminal as Cyborg. Press **Shift** or **Enter** once to connect and again to authorize the Z5 transfer. Wait for the download to finish.

**074 · Z7** — Face right as Dino under the dispenser. Launch Cyberstyx with **V**, touch the upper-left sensor and fly back to the tail from behind. Z7 drops into the room. Pick it up from the floor if necessary. Press **H** to fire it.

The factory route now includes the scout-operated spring, the shrinking conveyor, the Polyglot encounter and the valve network. The late campaign restores the blind scout flight, the helmet, five transmissions from Isaak, the piano, shield and weapon timing in the pyramids, and Z99's drift and fall. The throne sequence runs automatically after the last signal.

### One uninterrupted comparison

Run `node tests/djabame.mjs` to replay the gameplay controls and check the recorded room digests. One difficulty 1 route with seed 188 visited all 130 screens from landing to AROD-8. Across 32,919 simulation frames, the screen ID, available player coordinates, form, HP, score, RNG state, active body flag and all 50,228 random calls matched the DOS log. This checks one input sequence. It does not compare artwork, every enemy coordinate or every possible route.

The comparison used ten modules and ended with 100 HP and 9,999 points. Separate runs of `node tests/kronox.mjs` with arguments `1`, `2` and `3` collect all twelve. The public game uses a lift dialogue on 070. The reference text entry, game files and original manual scans are excluded from the release.

## Changes in 3.7

**Arcade** has new routes in all three regions. Double back from the lookout to reach the first supply chest. Use the moving decks to reach the canopy and time the lasers in the citadel. Each of six chests repairs the machine and protects it for three seconds. Each pair adds one armor segment. There are ten moving platforms and eighteen timed hazards.

Dino melts the ice with J. Tank opens striped steel doors. Send Cyberstyx through the green rings in order and over the hive gate. Strike incoming fire with the Cyborg’s axe to reflect it. A dash or flame staggers a shielded guard. All six end encounters use illustrated characters and machinery. Old checkpoints still work.

**Kronox** restores attack cycles and transformations under fire, the split crossing on Zlorus, the two floors of the Sakaspa bridge, the presses and the original shaft sequence. On 033 shoot straight up as Tank, then switch to Cyborg on the plate and press G. At 065 fly behind Dino’s tail and turn toward the socket. The scout takes time to dock.

**Afterlight** is a 160-second stereo score for Kronox. Its four movements change order with the region. The music recedes at consoles and falls silent for listening puzzles. Adjust it separately from Arcade music and effects. Both the single-file game and the Mac build include the recording.

**3.7.1** restores the step timing and three jump landings on 045–046, the docking position at the high refuge and Chic’s interrupted axe fight on 047. The regression test checks the eight hits on Chic and the three counterattacks on the recorded route.

### Verification in 3.7.1

The input replay in `tests/djabame.mjs` compares 12,059 consecutive simulation frames starting on 001 with 19,408 random calls, through the approach to Kafka on 048. It checks the screen, pilot coordinates while present, form, hitbox availability, armor, score, random state and the ordered limits and results of each draw. It uses the same starting seed and key changes without resetting the simulation.

The 596 frames around 065 and the 5,426 frames of the ten final signal runs are separate checks. The 130-room playthroughs on three difficulties test completion. The scripted room-entry fixtures bypass the shaft and have no active nests on 034–038. The continuous replay covers those nests. Full start-to-finish equivalence with DOS remains unverified.

## Changes in 3.6

**008 and 009** · Face the bees as Dino and breathe fire with **Shift + ↑**. Switch to Tank and move beneath a hive. When its sights turn turquoise, fire with **Shift + ↑**. Each hexagon takes one hit. Bees can stop a shell. They can return while a hive survives. Destroy the second hive from the left in 009 to release Z8.

**065** · Go through the hatch in 033 and download Z5 at Kafka in 048. From the left side of 065, launch Cyberstyx with **2** then **V**. Fly between the two charges to the switch on the right wall. Return behind Dino and dock at the tail. On the way back from 066, touch the switch with your robot.

**128** · AROD-7 shortens the response window after each accepted signal. After using the shield, switch to Cyborg or Tank to continue. Z99 slows the console to a quarter of its normal rate.

ALOG 11 now scans the pilot and confirms saves. The hives, terminals, lift, boots, valves, Polyglot, doors, launch pads and final core have new [illustrations](ART.md#alog-and-hives).

### Verification in 3.6

The tests compare 1,537 controlled encounters with a locally supplied DOS copy. They cover 547,689 frames with a stationary Cyborg, restoring health each frame to isolate damage, movement and random events. The 065 switch was checked in both directions. The final sequence was checked through all 13 responses with and without Z99.

The route test carries one random stream through 165 visits to 130 rooms, including backtracking. The order and durations come from a keyboard playthrough. All 37,471 draws matched the DOS reference by frame, limit and value. The comparison uses controlled entries and positions. Full keyboard playthroughs verify completion in this edition. Neither check establishes frame parity for an uninterrupted DOS run with the same inputs.

## Changes in 3.5

**Screen 002** · Step down from the ledge, press **2** for Dino and face Gromx. Stand on the amber mark. When it turns turquoise, hold **Space**. Two bites deal four damage each against six HP. If Gromx is under the jaws, step back and turn. **B** strikes behind you. Tank rounds bounce off the armor. The axe and fork pass over the creature on level ground.

Open the illustrated KYO collection with **I** or the KYO counter. An installed module has a check mark. Each of the twelve cartridges has its own emblem. Enemy portraits now show current and maximum health, damage and blocks. A shield marks protected targets. Swarms and POL4 show their special conditions.

A hit can interrupt a transformation request. Once the change starts, the body leaves the line of fire for seven simulation frames. On 118, fire horizontally at the lower launcher. Dino's flame can disable the upper one. On 125, a shot fired before Skudar falls can still hit after the explosion. Time Jupiter's discharge to intercept it.

### How we checked

The comparison used a locally supplied DOS copy running in a compatible interpreter. The release includes only new artwork, the game and regression checks. The opening route **1 → 129 → 130 → 2 → 3** reproduced 1,145 successive random draws without resetting the seed. Keyboard inputs were timed for each engine. The route finished with 86 HP and 170 points.

Two linked tests check 5,492 and 11,758 random draws across all 130 room entrances, through simulation frames 32 and 64 respectively. Starting positions and health are controlled. The generator carries its state across the room boundaries. We also compared 2,940 transformation scenarios and 240 longer sequences on nine arenas, plus 2,464 discharge and projectile combinations on 125. The full campaign tests below demonstrate completion in this edition. Longer encounters, movement at screen edges and the exact order of random events over a whole DOS playthrough can still differ.

## Changes in 3.4

Moss, exposed roots and hanging vines frame the marshes. Pools reflect the landscape and passing machines. Footfalls stir ripples and nearby leaves. Crystal caves, city halls, foundries and pyramid interiors each have their own walls and walking surfaces. Arcade shares these materials.

Kronox now uses a shared 16-bit random stream. ALOG saves its state. Nest order and the delay after a flame hit control Buzzy's return in 008 and 009. On 112, stop at the keys as Cyborg. AROD-7 draws the next command from the remaining signals after each response. Dino can also fire from the tail to answer the flame signal.

DOS comparisons cover 99 isolated random event scenarios with nine bosses and POL4, all 140 delay values in both nest rooms and 20,692 first hit or miss trials across five arenas. The trials cover walking and turning in all three bodies and jumping as Cyborg. Health was replenished for long random event traces. The checks do not cover every later volley, transformation under fire or a continuous random stream from launch to ending.

## Changes in 3.3

The three forms have painted armor and moving joints. Foot placement and track motion follow distance travelled. Kronox uses new creature artwork, with articulated claws, wings and weapons. Both modes and the English and Russian guides use the new machines.

In 008 and 009, shoot the ceiling nests to open the exit. Two shots at the second nest from the left in 009 release Z8. Collect it before leaving the marsh. The hood in 107 is optional. Change bodies to remove it. Older ALOG saves past the nests recover the missing cartridge when loaded.

The new patrol tracks the lift, chooses strides and fires in bursts. Raise Z6 before sending out the scout and stay put until POL4 crosses the open pit. Moving, attacking and transforming drop the shield. Spot controls the lights in 061 and 062. Temposo changes the game frame from 60 to 100 ms.

## Changes in 3.2

The main expedition received new ground and ceiling profiles, the blind pipe, the X44 colony gate, the mirrored launchers and the Z99 bubble. The final test has 13 signals. Z99 slows its countdown by a factor of four.

## Changes in 3.1

The three machines share a new animated rig across both modes and the field manual. Directional attacks follow the machine’s facing. The expedition restores the suspended grapple, X44 drop, lift destinations, space boot pickup, hidden scout relays and the two main valves. A raised pressure gate only admits the Tank. The musical lock uses sound, with visual cues when muted.

ALOG saves from 3.0 retain their station. The obsolete six-wheel setting resets to the eight-wheel starting state, or the open state for saves beyond the gate.

## What this edition covers

Vesper Relay is an unofficial adaptation of *Metal Mutant* (Silmarils, 1991). The main game follows the original 130 screen IDs and connections. The 32 combat types, Polyglot, 12 KYO modules, city assessment, patrol trap, eight valves, scout ducts, musical lock, double, heart, ghost and end sequence run in a new JavaScript simulation. The [Herní snob retrospective](https://angryplayer.blogspot.com/2011/09/metal-mutant.html) helped cross-check the major encounters and abilities.

Room geometry, enemies, puzzles and animation were reconstructed. Positions, timing, patrol behavior, text and some solutions can differ from the DOS edition. No original binaries, level files, emulator or manual scans are included. The original game and its characters belong to their respective owners.

## Build and test

Pages serves the checked-in files under `web/`. After editing JavaScript or CSS, run `npm ci`, `npm run build` and `npm run check` with Node 22+ and Python 3.10+. The build keeps the classic script globals. After changing the original PNGs, regenerate the lossless images with `python3 build.py --art --web` using `cwebp`.

The following commands package the checked-in runtime as a standalone offline file and a macOS app. The app requires Swift, WebKit and the Xcode Command Line Tools.

```sh
python3 build.py
bash mac/build.sh
"dist/Vesper Relay.app/Contents/MacOS/VesperRelay" --smoke-test
```

The Mac release targets Apple Silicon and macOS 13+. It is ad hoc signed and has no Apple notarization. A local build uses the CPU architecture of your Mac.

The following Node 22+ tests play both modes using simulation inputs. The Kronox test visits all 130 locations, checks station saves and completes the final sequence on each difficulty.

```sh
for level in 1 2 3; do node tests/kronox.mjs "$level" || exit 1; done
node tests/fidelity.mjs
node tests/patrol.mjs
node tests/random.mjs
node tests/swarm.mjs
node tests/impact.mjs
node tests/motion.mjs
node tests/crossfire.mjs
node tests/entries.mjs
node tests/route-stream.mjs
node tests/extended.mjs
node tests/guards.mjs
node tests/zombie.mjs
node tests/sentries.mjs
node tests/switch.mjs
node tests/loft.mjs
node tests/finale.mjs
node tests/djabame.mjs
node tests/djabame.mjs --minified
node tests/hooks.mjs
node tests/collector.mjs --minified
node tests/grom.mjs
node tests/wings.mjs
node tests/blinzx.mjs
node tests/rolo.mjs
node tests/razor.mjs
node tests/sluice.mjs
node tests/tunnel.mjs
node tests/cervax.mjs
node tests/guard89.mjs
node tests/controller.mjs
node tests/cracouzak.mjs
node tests/conduit.mjs
node tests/skyport.mjs
node tests/last-run.mjs
node tests/campaign.mjs
```

`route.js` holds the screen graph. `kronox.js` runs the expedition at 120 Hz. `armor.js`, `k-paint.js` and `k-ui.js` draw and control it. `world.js` and `draw.js` run Arcade. Both games use `sound.js` and `ui.js`. See [the art notes](ART.md) for the background artwork.
