# PAS ISL Web (Plain HTML/CSS/JS)

Lightweight website scaffold for the Real-Time ISL Avatar demo using Three.js.

Quick start

1. Serve the folder with a static server (recommended) because browsers block module imports via file://.

Example using Node's `http-server`:

```bash
npm install -g http-server
cd pas-isl-web
http-server -c-1 .
```

2. Visit the server (e.g. http://localhost:8080) and open the page.

Notes:
- Place your rigged GLB at `public/models/avatar.glb` (or adjust path in `app.js`).
- The animation controller is `animationController.js` and `app.js` exposes `window.ISLController` for debugging.
- This is a minimal MVP demo; integrate a proper glossifier and linguist-reviewed mappings before production.
 - If no GLB is present, the page uses a procedural fallback avatar with generated demo animations so the demo runs without external assets.
 - The animation controller is `animationController.js` and `app.js` exposes `window.ISLController` for debugging.
 - This is a minimal MVP demo; integrate a proper glossifier and linguist-reviewed mappings before production.
