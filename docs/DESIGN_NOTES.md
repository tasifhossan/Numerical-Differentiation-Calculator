# Design Notes — Phase 17 Visual Redesign

## 1. Visual Concept: Graph Paper & Ink

The application is designed around a scientific lab notebook / math textbook aesthetic rather than a generic SaaS dashboard. The **Figure** (`FunctionPlot` and `ErrorPlot`) is the visual centerpiece, while controls and tables serve as quiet, hairline-ruled supporting structure.

---

## 2. Final Design Tokens

### Light Mode (Archival Paper & Carbon Ink)
| Token | Hex | Role |
| :--- | :--- | :--- |
| `--bg-canvas` | `#F7F6F2` | Warm archival paper background |
| `--bg-surface` | `#FDFCF9` | Crisp figure sheet |
| `--bg-elevated` | `#EFECE4` | Muted rule / recessed well |
| `--text-primary` | `#14191F` | Deep carbon ink |
| `--text-secondary` | `#464E59` | Secondary prose |
| `--text-muted` | `#626B78` | Captions & axis ticks (~4.9:1 on `#F7F6F2`) |
| `--accent-primary` | `#005A8D` | Cobalt drafting-pen ink |
| `--border-subtle` | `#DFDBD0` | Hairline rule |
| `--border-strong` | `#C5BFB0` | Figure & table rules |

### Dark Mode (Slateboard & Chalk)
| Token | Hex | Role |
| :--- | :--- | :--- |
| `--bg-canvas` | `#11151C` | Deep slateboard background |
| `--bg-surface` | `#171C26` | Chalk figure sheet |
| `--bg-elevated` | `#202736` | Recessed well |
| `--text-primary` | `#EDF0F5` | Chalk ink |
| `--text-secondary` | `#B8C1CE` | Secondary prose |
| `--text-muted` | `#8B95A5` | Captions & axis ticks (~5.5:1 on `#171C26`) |
| `--accent-primary` | `#56B4E9` | Sky chalk accent |
| `--border-subtle` | `#262E3D` | Hairline rule |
| `--border-strong` | `#384459` | Figure & table rules |

### Method Colors & Dashes
Preserved from the **Okabe-Ito** colorblind-safe palette (`forward` `#0072B2`/`#56B4E9` solid, `backward` `#D55E00`/`#F07C24` dash, `central` `#009E73`/`#2ED3A6` dot, `div1` `#CC79A7`/`#E397C3` dashdot, `div2` `#B87A00`/`#E69F00` longdash).

---

## 3. Typography & Scale

- **Headings (`--font-serif`):** `Newsreader` (self-hosted via `next/font/google`) for editorial mathematical headings (`text-2xl`, `text-xl`, `text-lg`).
- **UI & Tables (`--font-sans`):** `IBM Plex Sans` with `font-variant-numeric: tabular-nums` on all numeric columns, sliders, and readouts so digits align cleanly without using monospace for labels.
- **Expressions & Code (`--font-mono`):** `IBM Plex Mono` reserved for mathematical input expressions (`sin(x)`), IDs (`EX-01`, `DS-01`), and URLs.
- **Prose Measure:** `.prose-measure` constrains body explanations to `68ch` with `line-height: 1.65`.

---

## 4. What Was Removed from the Audit & Why

1. **Decorative `f'(x)` square badge in `Header.jsx`:** Replaced with plain serif title typography and underline active navigation.
2. **Uniform `rounded-xl shadow-sm` card boxes:** Replaced sidebar, results tabs, examples list, and pitfalls with hairline rules (`border-t`, `border-b`, `border-r`), reserving a crisp frame (`border-border-strong bg-surface`) for the hero plots.
3. **Tracked ALL-CAPS eyebrow labels (`uppercase tracking-wider`):** Replaced with sentence-case labels (`Parameters`, `Function f(x)`, `Evaluation point x₀`, `Step size h`, `Methods`).
4. **Middle-dot meta strings and `→` button arrows:** Replaced with plain punctuation and clean button labels (`Open in Calculator`).
5. **Floating HUD overlay inside `FunctionPlot`:** Moved the live `h` and `|err|` readout to a clean figure caption below the plot so it never obscures the curve.
6. **Plotly figure styling:** Added `IBM Plex Sans` typography, cross-hair spikes (`showspikes`), math-style italic axis titles (`<i>x</i>`, `<i>f</i>(<i>x</i>)`), token-matched hover labels, and direct line annotations (`exact tangent` and active method names).

---

## 5. Known Rough Edges

- Automated headless screenshots (`docs/screenshots/before/` and `after/`) were not captured in this terminal pass; `docs/screenshots/` remains ready for manual captures.
- Plotly's internal SVG canvas tooltips remain hover-driven; keyboard users can read the exact same values in `ResultsTable`, `PerformancePanel`, and `StencilAnimation`'s live text caption.

---

## 6. Phase 18 Changes

- **Collision-aware plot labels (`src/lib/plotLabels.js`):** Added `placeDirectLineLabels()` and `estimateYBounds()` to stagger secant/tangent annotations along each line, offset perpendicular to the line, and drop labels that would overlap or leave plot bounds (falling back to the interactive legend). Applied to `FunctionPlot`, Tutorial embedded plots, `StencilAnimation`, and `DatasetsSection`.
- **Formula & caption overflow fixes:** Moved `with error O(h)` / `O(h²)` out of the KaTeX formula block into a caption beneath in `TutorialWalkthrough.jsx` and wrapped `div2` using `\begin{aligned}` so formulas do not clip or scroll horizontally. In `StencilAnimation.jsx`, gave the KaTeX formula its own full-width row above the `tabular-nums` frame readout.
- **Zero uppercase/tracking tells & nested boxes:** Removed all `uppercase` and `tracking-wide`/`tracking-wider` classes across `src/` (`CalculatorShell`, `FunctionPlot`, `AnimationControls`, `DatasetsSection`, `PerformancePanel`). Converted `AnimationControls` and the `FunctionPlot` legend to plain inline rows separated by hairlines.
- **Heading & notation consistency (`src/lib/typography.js`):** Centralized `HEADING_CLASSES` (`pageTitle`, `section`, `subsection`, `label`) so all section headings use `Newsreader` serif. Standardized UI prose to `O(h²)` and `x₀`.
- **Ruled layouts for Datasets, Applications & Examples:** Replaced bordered card grids in `DatasetsSection` and `ApplicationsSection` with hairline-ruled lists (`lg+` two-column text-left / values-right inside each application), added `title` tooltips on `"—"` relative error cells in `DatasetsSection`, and sorted `ExampleCard` method chips in canonical order (`forward`, `backward`, `central`, `div1`, `div2`).
