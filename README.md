# Scrap-Droidsmith

Scrap-Droidsmith is a Star Wars-inspired droid configuration and assembly solver built around scavenging salvaged parts from scrapyards to put together functional droids. Technically, it is a combinatorial configuration, constraint-satisfaction, and inventory-assembly BOM solver system themed around Star Wars canon fandom.

The system focuses on three core mechanics: a modular compatibility rule engine that validates structural slots, engineering budgets, and Star Wars canon purpose rules; a configurable scrapyard generator that produces randomized sets of spare parts; and an assembly solver that searches available inventory to build valid droid configurations matching requested characteristics:

- **Parts Catalog, Manual Workbench & Modular Validator:** A simple web interface to browse the parts catalog and manually assemble droids via drag-and-drop, powered by a modular compatibility rule engine. The validator checks structural ports, engineering budgets, and role coherence, and treats part characteristics as generic key-value attributes so new properties (like armor materials) can be plugged in later as standalone modules without breaking existing rules.
- **Configurable Scrapyard Generator:** A randomized scrapyard inventory generator driven by input parameters like min/max total parts, min/max similar parts, and checkboxes for specific part types, characteristics, and target droid purposes. It guarantees a minimal valid set of required parts for any selected purpose (such as multitools for astromechs or vocabulators, extended memory, and advanced sensors for protocol droids) and fills the rest of the pile with varied spare parts.
- **Automated Droid Assembly Solver:** An assembly engine that takes a scrapyard inventory and target droid requirements (for example, a flying battle droid with wheels) and searches for valid part combinations using the compatibility engine. It adapts chassis size and loadouts to fit available components, skips impossible builds (like single-wheeled droids or heavy cannons on flying frames), and clearly reports when a requested droid cannot be built from the current scrap pile.

Together, the scrapyard generator and the assembly solver operate as two independent engines producing varied droid builds.

The Workbench lets you assemble your own droid manually by dragging parts from the catalog. A live check validates whether a droid can be assembled. A valid set of parts can be assembled and sent to the Droid Hangar.

## Getting Started

Requires Node.js 22.18 or newer and npm.

For development and live debugging:

```sh
npm install
npm run dev
```

Open the Vite URL printed in the terminal (typically `http://localhost:5173`). API requests are proxied to the Node server on port 3000.

To build and run the production app instead:

```sh
npm run build
npm start
```

Open `http://localhost:3000`. The Node server uses port 3000 by default. Set `PORT` to use a different port.

## GitHub Pages

The deployment workflow runs on pushes to `main` or manually from the Actions tab. It builds the app, runs unit tests, and deploys to GitHub Pages only after both checks pass. In the repository's **Settings > Pages**, select **GitHub Actions** as the source.

The Pages build bundles validated public catalogs as static JSON files; it does not run the Node server. Catalog changes are published with the next deployment. Local development and production commands above continue to use Node.

To build and preview the Pages version locally:

```sh
npm run build:pages
npm run preview -- --mode pages
```
