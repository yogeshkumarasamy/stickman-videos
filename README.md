# Stickman Videos

A GitHub Pages hub of fully programmatic Three.js stickman shorts.

Live site: [https://yogeshkumarasamy.github.io/stickman-videos/](https://yogeshkumarasamy.github.io/stickman-videos/)

## Videos

| Path | Title | Duration |
| --- | --- | --- |
| [`/karate/`](https://yogeshkumarasamy.github.io/stickman-videos/karate/) | Karate Master | 1:00 |

## Add a future video

1. Create `your-slug/index.html` as a new Vite page entry.
2. Add the HTML file to `rollupOptions.input` in `vite.config.ts`.
3. Put the film in `src/videos/your-slug/`, reusing `src/shared/` for the stickman rig, VFX, camera director, Web Audio engine, and Shorts player.
4. Register the card in `src/gallery/videos.ts`.

## Develop

```bash
npm install
npm run dev
```

Open `http://localhost:5173/stickman-videos/` for the gallery and `http://localhost:5173/stickman-videos/karate/` for the karate short.

## Build

```bash
npm run build
npm run preview
```

Pushing to `main` deploys `dist/` with GitHub Actions (`actions/deploy-pages`).
