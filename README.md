# Numerical Differentiation Calculator

An interactive web application for visualizing, comparing, and analyzing numerical derivative estimation methods (**Forward**, **Backward**, **Central**, **1st Divided Difference**, and **2nd Divided Difference**), built for **CSE-4746: Numerical Methods Lab** by **Team DHCP Next** (Department of Computer Science & Engineering, IIUC).

---

## Features

- **Interactive Expression Workspace:** Live `math.js` expression parsing with KaTeX formula preview, click-to-select $x_0$ on the plot, logarithmic step-size control ($10^{-8}$ to $1$, 100 ms debounced), light/dark themes, and responsive layouts across desktop, tablet, and mobile.
- **Five Differentiation Methods:** Side-by-side computation for **Forward** $O(h)$, **Backward** $O(h)$, **Central** $O(h^2)$, **1st Divided Difference** (`div1`, $O(h)$), and **2nd Divided Difference** (`div2`, $O(h^2)$ Newton quadratic derivative $P_2'(x_0)$).
- **Geometric Visualization & Animation:** 600-point Plotly curve with zoom/pan resampling, colorblind-safe Okabe-Ito overlays, exact tangent comparison, 3-point quadratic parabola for `div2`, collision-aware direct line labels, and a `requestAnimationFrame` convergence animation.
- **Error & Convergence Analysis:** Log-log error vs. step-size plots ($10^{-1}$ to $10^{-14}$), truncation and round-off decomposition, $O(h)$ / $O(h^2)$ reference slopes, and analytical/empirical optimal step-size ($h^*$) recommendations.
- **Validation & Safety:** Whitelisted `math.js` AST parser (no `eval`), symbolic exact derivative comparison, singularity and domain checks, and 136 automated unit and UI smoke tests.
- **Results & Performance Benchmarking:** Ruled comparison table with precision selector, best-method highlighting, relative-error confidence badges, observed convergence-order estimation, and cross-example benchmarking.
- **Export & Sharing:** PNG and SVG figure downloads, CSV and JSON data exports, substituted **Copy LaTeX** formulas, shareable URL permalinks, and versioned `calculator-config.json` import/export.
- **Tutorial, Examples & Tabulated Data:** Guided `/tutorial` walkthrough with conceptual stencil animations and common pitfalls, plus `/examples` featuring verified math examples, worked physics/engineering applications, and non-uniform tabulated $(x, y)$ dataset differentiation.
- **Extensibility & REST API:** Plugin method registry (`src/lib/numerical/registry.js`) and a rate-limited `/api/differentiate` endpoint for programmatic evaluation.

---

## Screenshots

- [docs/screenshots/calculator-main.png](docs/screenshots/calculator-main.png) — Main calculator workspace with secant overlays and results table
- [docs/screenshots/error-convergence.png](docs/screenshots/error-convergence.png) — Log-log V-curve error analysis and decomposition
- [docs/screenshots/performance-tab.png](docs/screenshots/performance-tab.png) — Performance summary, bar chart, and cross-example benchmark
- [docs/screenshots/tutorial-animation.png](docs/screenshots/tutorial-animation.png) — Interactive tutorial and conceptual stencil animation
- [docs/screenshots/examples-datasets.png](docs/screenshots/examples-datasets.png) — Examples catalog, practical applications, and tabulated datasets
- [docs/screenshots/mobile-layout.png](docs/screenshots/mobile-layout.png) — Responsive 390px mobile view

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, plain JavaScript with `checkJs` & JSDoc)
- **Styling:** Tailwind CSS v4 (class-based light/dark mode)
- **Math & Symbolic:** `mathjs` + `katex`
- **Plotting:** `react-plotly.js` + `plotly.js-cartesian-dist-min` (`ssr: false`)
- **State:** `zustand`
- **Testing:** `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, `jsdom`

---

## Setup & Scripts

```bash
npm install
npm run dev      # Start development server at http://localhost:3000
npm test         # Run Vitest unit and UI smoke tests
npm run lint     # Run ESLint
npm run build    # Production build
npm start        # Start production server
```

---

## Project Structure

- `src/app/` — App Router pages (`/`, `/tutorial`, `/examples`) and `/api/differentiate`
- `src/components/` — Calculator UI, Plotly charts, animation controls, tabs, and examples/tutorial widgets
- `src/lib/` — Engine adapter (`engine.js`), contracts, theme tokens, permalinks, config, rate limiter, and `numerical/` core
- `src/data/` & `public/datasets/` — Verified examples, practical applications, and synthetic CSV datasets
- `docs/` — User guide, math reference, dataset docs, extensibility guide, and proposal traceability

---

## Configuration & Programmatic API

- Export/import `calculator-config.json` (`schemaVersion: 1`) from the Calculator top bar.
- Query `GET /api/differentiate` or `POST /api/differentiate` for programmatic evaluation.
- See [docs/EXTENSIBILITY.md](./docs/EXTENSIBILITY.md) for the method registry, config schema, and `curl` API examples.

---

## Deviations from the Proposal

- Uses `mathjs` (`derivative`) for symbolic differentiation instead of `Algebrite`.
- Adds full mobile drawer and tablet bottom-sheet responsiveness beyond the desktop/tablet target.
- User-contributed method repository and runtime loading of untrusted external plugins are documented as future work rather than implemented.

---

## Team & Roles (Proposal Section 6)

| Member | Primary Responsibility | Secondary Responsibility |
| :--- | :--- | :--- |
| Mahrajul Islam | Numerical core, input handling and validation | Unit testing |
| Md Tarikul Islam Tarik | Error, convergence and step-size analysis | Report |
| Mohammad Tasif Hossan | Visualization and interface | UI design |
| Shafin Mahmud | Practical examples, datasets and reference computation | Documentation and presentation |

---

## License

Licensed under the [MIT License](./LICENSE) — Copyright (c) 2026 Team DHCP Next.
