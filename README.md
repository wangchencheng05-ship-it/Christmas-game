# The Enchanted Christmas Room · WebGL Edition

A real Three.js 3D Advent Calendar room (not a static video or background image), with 13 preserved English mini-games from December 13–25.

## Play

1. Install Node.js 22 or newer.
2. From this directory run `npm install` and then `npm run dev`.
3. Open the localhost URL printed by Vite.
4. Click **ENTER THE ROOM**, then **EXPLORE ADVENT CALENDAR**.
5. Free Play is ON by default, so all 13 dates can be opened immediately. Disable it for real December date locking.

**Important:** This is a Vite/ES module project. Do not open `index.html` via `file://` — use Vite or a deployed web server. The project includes Three.js as a pinned npm dependency; npm install needs Internet access once.

## Deploy to Vercel

Import this folder into a GitHub repository. In Vercel select Framework Preset **Vite**. Build command: `npm run build`. Output directory: `dist`. No API keys, servers or databases needed. If the repository contains this folder plus other projects, set Vercel **Root Directory** to `christmas-advent-webgl`. Otherwise leave it empty.

## What is truly 3D?

- Perspective camera with smooth focus transitions and pointer dragging
- Mesh-based room, furniture, tree, fireplace, train, snow globe, gift boxes, clock, ornament balls, miniature carousel, curtains, mantel and bookshelves
- Procedural color/grain textures for wood, wallpaper, brick and rug
- Physically based Three.js Standard/Physical materials, golden metallic ornament surfaces and transparent/transmissive snow globe glass
- Shadow-casting lights, animated fire, fairy lights, stars, window snow and particle bursts
- Raycaster-based click interaction on 3D objects

The game panels remain 2D Canvas mini-games, intentionally embedded in the real-time 3D room. The models are handcrafted from procedural geometry rather than externally licensed photorealistic scanned assets. For cinematic film realism, custom artist-made high-poly GLB models, PBR texture maps, and pre-baked lighting would be a further production stage.

## Controls

- Drag on scene: subtle camera look adjustment.
- Click objects: zoom and interact; some objects also have animations.
- Calendar button or 3D wall calendar: all 13 mini-game doors.
- Free Play toggle: all dates / actual countdown lock.
- Room View: reset camera.
- Escape: close game / calendar or reset camera.
- All text is in English.
- Game completion and wish book entries are saved in localStorage.

## Notes

A GPU capable of WebGL 2 is recommended. On low-powered phones, reduce `renderer.setPixelRatio` and shadow-map resolution in `main.js` if necessary. Audio is off until toggled on and uses locally generated tones.
