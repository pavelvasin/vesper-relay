# Art direction

The four background paintings, four character sheets, five environment sheets and the KYO sheet were generated with the built-in OpenAI image generation tool. The environment layout, effects, scarf, rigging, mechanical links, wordmark and Mac icon are drawn in code.

## KYO cartridges

[The transparent atlas](assets/kyo.png) holds the twelve KYO modules. `instruments.js` places the same artwork in the environment, terminal and collection. It adds the floor reflection, identification plate and drifting sparks at display time. The enemy badges use crops of the existing character paintings. Rendering does not advance the encounter generator.

### ImageGen prompt

```text
Create a production-ready sprite atlas on a transparent background. A perfectly regular grid of FOUR COLUMNS × THREE ROWS, exactly 12 isolated original science-fiction game inventory CARTRIDGES, all same scale, centered one per square cell. Landscape 4:3 canvas. Clean transparent gutters, absolutely no visible grid or borders. All are distinct physical high-end mechanical game cartridges in the same family: a chunky, slightly upright rectangular data module, mild three-quarter view from above, clipped corners, gold edge contacts exposed across the bottom like a real plug-in cartridge, dark midnight titanium frame, finely chipped ivory ceramic armor inlays, copper screws and little vent details, dominant bold luminous colored functional symbol on the front plate. Each module fills about 78% of its cell height. Gorgeous tactile hand painted 2D sci-fi action game loot. Strong readable silhouettes with crisp fine dark contours, painterly metal specular highlights, French sci-fi comic realism. Brilliant, high contrast, boutique art direction. No external effects or cast shadows. All fully visible and equally spaced.
Top row, left to right: (1) ivory and ORANGE RED, big sharp orange axe emblem (2) dark teal and AQUA with a silver hook on a coiled cable (3) vermilion and brass with a pointed white rocket insignia (4) electric turquoise with articulated tiny mechanical scarab attached to its face.
Middle row: (1) blue sapphire with a bright cyan shield (2) violet with inset luminous hypnotic concentric eye lens (3) bright amber lightning bolt in ivory (4) bright lime radar dish with arc waves.
Bottom row: (1) amber glass vertical chemical ampoule in a titanium cage (2) ice blue crossed opposing arrows (3) magenta triple optical lenses (4) sun-gold with a blazing white double chevron. No lettering, no text or numbers whatsoever, no weapons or props OUTSIDE the cartridge shape, no backgrounds, no human elements.
```

## Walking surfaces and water

The art in `banks.png` and `decks.png` is aligned to the walking surface of each strip. `terrain.js` clips the painted lip to the room profile. A separate layer from `strata.png` runs behind neighboring steps. The wet soil, mineral veins, foundry pipework and cold steel all use the same physical room boundaries. `landmarks.png` supplies the wreck, city gate, factory and pyramids.

Each plant in `flora.png` pivots at its root or hanging point. Rock and crystal clusters stay fixed. A room-specific visual seed controls local growth and firefly paths. Water samples a narrow band above each pool after the characters have been painted. Reflected bands move independently, with small wavelets above them and spray triggered by actual travel and landings. The renderer never advances the combat generator. Reduced motion suppresses wind, floating leaves and impact spray.

## Character animation

Each PNG sheet has nine parts. `armor.js` crops the parts once, assigns the joint pivots and caches tinted plates. The rider sheet provides the helmet, torso, pelvis, arm, gauntlet, axe, thigh, shin and foot. The chassis sheet supplies the two jaws, body, tail and legs of Dino and the three moving assemblies of the Tank.

The planted foot moves back in local coordinates by the distance the character actually travelled. The other foot follows a raised return arc. A two-link solver positions knees and elbows. The driving wheel angle and track displacement use the same distance. The fauna sheet supplies the amphibian, clawed creatures, insects and apparitions. The imperial sheet supplies the guards, turrets and bosses. Some enemies share parts and use different lighting, equipment and poses.

## Title · assets/title.png

Create an original, exceptionally beautiful full bleed widescreen 16:9 2560x1440 cinematic key art painting with NO letters or text anywhere. It will fill a premium modern 2D side scrolling sci-fi game's title screen. Stunningly composed, bold, evocative, lush painterly gouache impasto strokes, sophisticated French sci-fi graphic novel cover, juicy dimly lit dark petrol teal, ink blue and turquoise complemented by a coral orange eclipse sunset. Wide cinematic scene. STRICT COMPOSITION: the left 43 percent of the entire image is calm very DARK midnight petrol hazy sky and deep shadow cliffs, intentionally negative space with sparse faint clouds, almost no detail and NO light objects, for overlaying a white logo later. The focus is on the RIGHT. On the far right third at x=76%, a single striking heroic bipedal humanoid expedition robot, seen from behind and slightly in profile, stands full body on a jagged cliff of dark basalt and windblown copper grass, looking toward the LEFT at a distant abandoned towering thin spire beacon with floating broken rings in a spectacular flooded valley of ancient alien megaliths and luminous mist. The robot is BIG, 62 percent of the image height, imposing but sleek athletic silhouette, elegant ivory ceramic panels worn and scratched on its shoulders and thighs, little gold hazard paint, complicated visible charcoal mechanical skeleton, a small low helmet featuring a singular thin bright cyan visor, long bright orange vermilion torn scarf streaming in the wind far to the RIGHT behind its head, its right forearm is a heavy elegant integrated sci-fi pulse cannon pointing down. No handheld weapon. A single enormous PALE APRICOT setting sun disk on the horizon at x=64% behind the figure, banded tangerine clouds, tiny sweeping flock of exotic birds for scale, brilliant peach and turquoise light on water far below, god rays, deep atmospheric perspective. Top corners dark. Painterly and art directed, iconic silhouette, print quality, gorgeous color grading. NO TEXT, no lettering, no logo, no HUD, no UI or border, no other characters, no 3D plastic, no photorealism. All original design.

## Shared environment prompt

Generate an original ultra-wide high-resolution 2560x1088 panoramic environment painting (cinemascope, aspect 2.35:1). BACKGROUND ONLY for a premium side view sci-fi action game, a hand painted atmospheric matte landscape washed in colored atmospheric haze. French science fiction graphic novel environment art, dry brush painterly gouache, bold graphic silhouettes, subtle impasto, sophisticated expressive brushwork. High texture detail in the sky, epic scale, masterful color harmonies. Level camera looking straight toward the horizon. Deep space with objects in the far distance. SIDE SCROLLING game. The lower 40% is all atmospheric low contrast distant mist, mid-tone luminous living fog. No shore or ground at our feet. Frame the vista with shadowy silhouettes only at the very left and right edges. NO foreground, no platforms, no path, no characters, no people, NO robots or vehicles, NO HUD, NO text or letters anywhere, no border, absolutely no game icons. 

### assets/coast.png

Sunset over the flooded Salt Reach valley. Extra wide open vista, distant colossal broken ribbed alien arches rising from the water, enormous cream apricot sun in the sky slightly LEFT of center at 30 percent height, coral vermilion clouds, a single faraway very thin tapering smooth elegant alien spire with floating fragments of giant thin rings surrounding its top half on the far right. Turquoise misty lowlands, silhouettes of receding teal cliffs, shimmering turquoise lake and broken distant bridge aqueduct. Warm apricot vs cyan and dark teal. Bright open-air, a new beginning.

### assets/forest.png

The gigantic Sunken Gardens under the mountains. A half-flooded vast gorgeous cavern forest of towering bioluminescent hanging vines with turquoise motes, towering narrow elegant alien ziggurat ruins engraved with old glowing runes and overgrown gigantic drooping red luminous lantern flowers high above. Brilliant turquoise and jade shafts of light pour in through an opening in the roof a little left of center, swallowed by cool deep blue green mist. Strong silhouette of rust red umbrella tree corals on distant cliffs. Tall waterfalls in the far distance. Dreamlike, glimmering.

### assets/tower.png

The Storm Crown, the roof of an ancient alien communications tower high above a dark sea of clouds. Red-orange lightning striking distant ruined needle spires, fragments of imposing broken concentric metal halo rings suspended vertically in a purple indigo twilight sky. A dramatic fiery solar eclipse, black disk with a very thin glowing vermilion halo behind one of the distant spires. Stunning orange saffron twilight lighting up the mist on the horizon. Distant misty elegant art deco ribbed fluted machinery like an ancient satellite dish, several tiny floating islands with long cables. Ominous, apocalyptic and sublime. Violet-blue and flame red.
