# Numerical Differentiation Calculator

An interactive web application for visualizing, comparing, and analyzing numerical derivative estimation methods (**Forward**, **Backward**, **Central**, **1st Divided Difference**, and **2nd Divided Difference**), built for **CSE-4746: Numerical Methods Lab** by **Team DHCP Next** (Department of Computer Science & Engineering, IIUC).

---

## Features (Mapped to Proposal Sections 3.1–3.10)

- **3.1 User Interface:** Live `math.js` expression input with KaTeX preview, interactive plot click-to-set $x_0$, log-scale step size $h$ slider ($10^{-8}$ to $1$, 100ms debounced), class-based light/dark themes, and responsive desktop/tablet/mobile layouts.
- **3.2 Solution Methods:** Forward $O(h)$, Backward $O(h)$, Central $O(h^2)$, 1st Divided Difference (`div1`, $O(h)$), and 2nd Divided Difference (`div2`, $O(h^2)$ Newton quadratic derivative $P_2'(x_0)$).
- **3.3 Visualization & 3.6 Controls:** 600-point Plotly curve with zoom/pan resampling, colorblind-safe Okabe-Ito overlays, exact tangent line, 3-point `div2` parabola, style selectors, and `requestAnimationFrame` convergence animation.
- **3.4 Error Estimation & Convergence:** Log-log error vs. $h$ plot ($10^{-1}$ to $10^{-14}$), truncation + round-off decomposition, $O(h)$ / $O(h^2)$ reference lines, and theoretical/empirical optimal $h^*$ recommendations.
- **3.5 Validation:** Whitelisted `math.js` AST parser, symbolic exact derivative comparison, singularity/domain checks, and 130+ automated unit and UI tests.
- **3.7 Result Presentation:** Results table with precision control, **Best** method highlight, relative-error confidence badges, and a **Performance** tab with observed order fits and cross-example benchmarking.
- **3.8 Export & Sharing:** PNG/SVG plot downloads, CSV/JSON exports, substituted **Copy LaTeX**, and URL permalinks.
- **3.9 Documentation & Tutorial:** Interactive `/tutorial` walkthrough with conceptual stencil animations and common pitfalls, plus `/examples` with curated math examples, practical applications, and tabulated `(x, y)` datasets.
- **3.10 Extensibility:** Method registry (`src/lib/numerical/registry.js`), `calculator-config.json` import/export (`src/lib/config.js`), and `/api/differentiate` REST endpoint.

---

## Screenshots

- `docs/screenshots/calculator-main.png` — Main calculator workspace with secant overlays and results table *(placeholder)*
- `docs/screenshots/error-convergence.png` — Log-log V-curve error analysis and decomposition *(placeholder)*
- `docs/screenshots/tutorial-animation.png` — Interactive tutorial and conceptual stencil animation *(placeholder)*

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
