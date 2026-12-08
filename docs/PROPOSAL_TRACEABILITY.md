# Proposal Traceability Matrix (Sections 3.1–3.10)

| Proposal Section & Feature | Status | Implementation Files | Test Coverage |
| :--- | :--- | :--- | :--- |
| **3.1** Function input panel with math notation | Implemented | `src/components/InputPanel.jsx`, `src/lib/numerical/parser.js` | `compute.test.js` |
| **3.1** Interactive coordinate plane for point selection | Implemented | `src/components/FunctionPlot.jsx` (`onClick`) | — |
| **3.1** Adjustable parameter controls ($h$, methods) | Implemented | `src/components/InputPanel.jsx`, `src/store/useCalcStore.js` | `ui.smoke.test.jsx` |
| **3.1** Responsive desktop & tablet design | Implemented | `src/components/CalculatorShell.jsx`, `src/components/Header.jsx` | Manual check at 768px / 1024px |
| **3.2** Forward, Backward, Central, Div1, Div2 | Implemented | `src/lib/numerical/registry.js`, `methods.js`, `compute.js` | `compute.test.js`, `registry.test.js`, `reference-integration.test.js` |
| **3.3** Dynamic plotting with zoom and pan | Implemented | `src/components/FunctionPlot.jsx`, `PlotlyChart.jsx` | — |
| **3.3** Animated tangent/secant construction | Implemented | `src/components/AnimationControls.jsx`, `FunctionPlot.jsx` | — |
| **3.3** Visual sampling points & comparative overlays | Implemented | `src/components/FunctionPlot.jsx` | — |
| **3.4** Real-time absolute & relative error display | Implemented | `src/components/ResultsTable.jsx`, `src/lib/numerical/compute.js` | `compute.test.js`, `ui.smoke.test.jsx` |
| **3.4** Log-log error vs. step size plot & bounds | Implemented | `src/components/ErrorPlot.jsx`, `errorAnalysis.js`, `errorSeries.js` | `errorAnalysis.test.js` |
| **3.4** Optimal step size recommendation | Implemented | `src/lib/numerical/analyzeError.js`, `ErrorPlot.jsx` | `errorAnalysis.test.js` |
| **3.5** Symbolic comparison & unit tests | Implemented | `src/lib/numerical/compute.js`, `derivatives.js` | `compute.test.js`, `reference-check.test.js` |
| **3.5** Boundary, undefined & discontinuity handling | Implemented | `src/lib/numerical/compute.js`, `tabulated.js`, `parser.js` | `compute.test.js`, `tabulated.test.js` |
| **3.6** Sliders, toggles, style selectors, speed controls | Implemented | `InputPanel.jsx`, `FunctionPlot.jsx`, `AnimationControls.jsx` | `ui.smoke.test.jsx` |
| **3.7** Tabular display with precision & confidence | Implemented | `src/components/ResultsTable.jsx` | `ui.smoke.test.jsx` |
| **3.7** Method performance statistics | Implemented | `src/lib/numerical/performance.js`, `PerformancePanel.jsx` | `performance.test.js`, `ui.smoke.test.jsx` |
| **3.8** PNG/SVG, CSV/JSON, LaTeX, Permalinks | Implemented | `src/lib/exportUtils.js`, `permalink.js`, `PermalinkBar.jsx` | `ui.smoke.test.jsx` |
| **3.9** Interactive walkthrough, examples, pitfalls, animations | Implemented | `TutorialWalkthrough.jsx`, `StencilAnimation.jsx`, `src/components/examples/*` | `stencilFrames.test.js`, `ui.smoke.test.jsx` |
| **3.10** Plugin architecture (method registry) | Partial | Core/engine/API use `src/lib/numerical/registry.js`; `contracts.js`, `theme.js`, `permalink.js`, and UI components remain hard-coded to the 5 built-ins (UI integration and sandboxed runtime loading are future work) | `registry.test.js` |
| **3.10** Programmatic API | Implemented | `src/app/api/differentiate/route.js`, `src/lib/rateLimit.js` | `api.test.js` |
| **3.10** Configuration file support | Implemented | `src/lib/config.js`, `src/components/ConfigBar.jsx` | `config.test.js`, `ui.smoke.test.jsx` |
| **3.10** User-contributed method repository | Not implemented | Documented as future work in `docs/EXTENSIBILITY.md` | — |
