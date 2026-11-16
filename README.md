<div align="center">

# AnhDevCapital

**Beyond the ordinary.**
Code. Intelligence. Possibility.

![Version](https://img.shields.io/badge/version-1.0.0-d6a65b?style=flat-square)
![npm](https://img.shields.io/badge/npm-package_manager-CB3837?style=flat-square&logo=npm&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?style=flat-square&logo=vite&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-0.181-000000?style=flat-square&logo=threedotjs&logoColor=white)

An interactive portfolio exploring web, blockchain and AI through 3D scenes, animated typography and music.

</div>

![AnhDevCapital portfolio preview](docs/images/portfolio-preview.png)

## Experience

Studio · About · Work · Milestones · Connect

- Interactive 3D scenes built with React Three Fiber.
- Responsive layouts, chapter transitions and reduced-motion support.
- Persistent music player with a live audio visualizer.

## Quick start

```sh
npm ci
npm run dev
```

Open **http://127.0.0.1:5173**. Requires Node.js **22.12+**.

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start the development server |
| `npm test` | Run tests |
| `npm run build` | Build the site into `dist/` |
| `npm run preview -- --port 4173` | Preview the production build |

## Make it yours

| Content | Location |
| :--- | :--- |
| Profile & projects | [`src/personal-content.js`](src/personal-content.js) |
| Portrait & images | [`public/images/`](public/images/) |
| Music playlist | [`src/playlist.js`](src/playlist.js) |
| Layout & styling | [`src/style.css`](src/style.css) |

Music files in `public/audio/` are excluded from Git; supply the files referenced in the playlist. Attribution is kept in [`CREDITS.txt`](public/audio/CREDITS.txt). Browser policies may require interaction before audio plays.

Loved is temporarily hidden; its code and content are preserved.
