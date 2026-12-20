# Meridian 2027

An interactive 3D New Year 2027 wishing observatory with live fireworks, rising sky lanterns, a world countdown, and a greeting card studio with stickers, celebratory confetti, wax-sealed envelopes, and scannable QR codes.

## Features

- **Interactive 3D Observatory** — Full-viewport Three.js scene with a rotating gilded armillary sphere, animated midnight ocean waves, aurora ribbons, rising sky lanterns, optional winter snow, starlight constellations, and volumetric 3D fireworks (`Chrysanthemum`, `Willow`, `Ring`, `Peony`).
- **Switchable Sky Moods & Views** — Toggle between `Midnight`, `Aurora`, `Dawn`, and `Lanterns` palettes, switch 3D camera modes (`Orbit`, `Horizon`, `Zenith`), and optionally enable synthesized Web Audio chimes and firework sound effects.
- **World 2027 Countdown** — Live countdown tracking your local midnight alongside Tokyo, Paris, and New York, plus a full-screen animated 10-second midnight countdown mode.
- **Greeting Card Studio** — Compose personalized cards with multilingual presets, poetic templates, 4 paper finishes, 4 wax seal emblems, and an 8-emblem **Stickers & Stamps** picker (drag to place, rotate, resize, remove).
- **Seal Celebration Confetti** — Sealing a valid wish fires a theme-matched dual particle confetti burst across the card preview and submit button before saving to your wish archive.
- **Scannable QR Codes & Exports** — Flip any card to inspect a high-contrast dark-on-white QR code linking back to the sealed envelope, copy the share link, save a standalone QR PNG, or export a 1200×800 keepsake card PNG with stickers preserved underneath the QR plate.
- **Client-Side Persistence** — Saved wishes persist locally in `localStorage`, and shared card URLs decode directly into an animated wax-seal envelope viewer.

## Tech Stack

- React 19 + TypeScript
- Vite 8
- Tailwind CSS v4
- Three.js
- `qrcode` + `lucide-react`

## Local Development

### Prerequisites

- Node.js 20 or newer
- npm

### Install & Run

```bash
npm install
npm run dev
```

The development server runs at `http://localhost:3000`.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local Vite dev server on port 3000 |
| `npm run lint` | Type-check the project with `tsc --noEmit` |
| `npm run build` | Build the production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |

### Unit Tests

Run all pure-logic unit tests using Node's built-in test runner via `tsx`:

```bash
npx tsx --test src/utils/*.test.ts
```

## Deploy to GitHub Pages

This project ships as a fully static client-side app—no backend server or API keys are required to host it on GitHub Pages. A ready-to-use GitHub Actions workflow is included at `.github/workflows/deploy.yml`.

### 1. Push this repository to GitHub

Create a new repository on GitHub, then push your code to the `main` branch:

```bash
git init
git add .
git commit -m "Initial commit: Meridian 2027"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

### 2. Allow Actions to publish & select the `gh-pages` branch

1. Push your code to `main`—the workflow will build `dist/` and publish it automatically to a `gh-pages` branch (no `configure-pages` API error).
2. On GitHub, go to **Settings → Actions → General → Workflow permissions** and make sure **Read and write permissions** is enabled.
3. Open **Settings → Pages → Build and deployment → Source**, choose **Deploy from a branch**, then select **`gh-pages`** and **`/ (root)`**, and click **Save**.

### 3. Deploy

Every push to `main` (or manual trigger under **Actions → Deploy to GitHub Pages → Run workflow**) will automatically:

1. Install dependencies (`npm install`).
2. Compute the correct Vite `--base` path (`/` for `<username>.github.io` user sites, or `/<your-repo>/` for project sites).
3. Run type-checking (`npm run lint`) and build (`npm run build`) with `.nojekyll`.
4. Push `dist/` to the `gh-pages` branch.

Your live site will be available at:

- Project repository: `https://<your-username>.github.io/<your-repo>/`
- User/org site (`<your-username>.github.io`): `https://<your-username>.github.io/`

> **Note on subpath hosting:** The included workflow automatically sets `--base=/<your-repo>/` for project repositories so bundled assets resolve cleanly. If you run a custom build command for a GitHub Pages project site instead of the workflow, pass `--base=/<your-repo>/` to `vite build`.

## Other Static Hosting Options

- **Vercel / Netlify / Cloudflare Pages**: Connect your GitHub repo, set the build command to `npm run build`, and set the output directory to `dist`.

## Environment Variables

No environment variables are required for client-side hosting and GitHub Pages deployment.

## Project Structure

```text
├── .github/workflows/deploy.yml   # Automated GitHub Pages deployment
├── index.html                     # HTML entry point and metadata
├── vite.config.ts                 # Vite + Tailwind v4 configuration
├── package.json
└── src/
    ├── App.tsx                    # Main app shell and state wiring
    ├── index.css                  # Tailwind imports and card/motion keyframes
    ├── components/                # 3D world host, studio, card preview, modals, confetti
    ├── three/                     # Three.js observatory scene, textures, WebGL helper
    ├── types/                     # Wishes, moods, and sticker catalog definitions
    └── utils/                     # Countdown, QR code, confetti, PNG export, audio & tests
```

## License

Apache-2.0
