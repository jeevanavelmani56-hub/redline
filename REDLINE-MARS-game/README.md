# REDLINE: MARS — The Last Run

A dependency-free, browser-based 2D sci-fi escape runner. Play as an astronaut racing across the Martian canyon while alien crawlers and hovering drones close in.

## Play locally
No install, build command, package manager, or external game assets are required.

1. Download and unzip this project.
2. Open `index.html` in a modern browser. For best results, use a simple local static server because browser security settings can restrict JavaScript modules opened with `file://`.
3. Or publish the files to GitHub and play from GitHub Pages / Vercel.

## Controls
- **A / D** or **← / →** — move
- **Space / W / ↑** — jump
- **Shift** — jetpack boost
- **Esc** — pause / resume
- On phones and tablets, use the on-screen direction, jump, and boost buttons.
- Use the music-note button to mute or enable synthesized sound effects.

## Objective
Reach the extraction beacon before your suit integrity runs out. Avoid the alien pursuers and collect glowing oxygen cells to replenish your reserve. Your score and best score are displayed in the HUD; the best score is saved in your browser's `localStorage`.

## GitHub upload
1. Create a new repository on GitHub.
2. Extract the ZIP on your device.
3. Upload **the files inside the extracted folder** (`index.html`, `style.css`, `game.js`, `game-core.mjs`, and `README.md`) to the repository root. Do not upload the ZIP itself as the website.
4. Commit the files.

## Deploy on Vercel
1. Sign in at [Vercel](https://vercel.com/) and choose **Add New → Project**.
2. Import your GitHub repository.
3. In project settings, choose **Other** as the framework preset if Vercel asks.
4. Leave **Build Command** and **Output Directory** empty (or disable the build step). This is a static site; there is no `npm install` or `npm run build`.
5. Click **Deploy**. Vercel serves `index.html` from the project root.

## Project files
- `index.html` — game canvas, HUD, landing screen, touch controls
- `style.css` — responsive sci-fi interface and overlays
- `game.js` — animation loop, canvas rendering, game systems, controls, Web Audio
- `game-core.mjs` — small reusable game math and collision helpers
- `README.md` — setup and deployment guide

## Notes
- The game uses custom canvas-drawn scenery and characters; no image or audio downloads are needed.
- Web Audio starts after the player interacts with the page, as required by modern browser autoplay policies.
- High score is stored locally per browser/device. It does not sync between devices.
- The canvas scales to the available viewport and caps its internal pixel ratio for performance.
