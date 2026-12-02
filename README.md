# Chaos Lab

An interactive, browser-based rebuild of the original ASP.NET Chaos application. Explore the logistic and Ricker population models, inspect their trajectories, and compare nearby initial conditions.

[Open the live app](https://kumquatpye2.github.io/Chaos/) · [GitHub repository](https://github.com/KumquatPye2/Chaos)

No runtime dependencies, backend, account, database, or API keys are required. Experiments are computed on your device; importing a file does not upload it to a server.

## Run locally

Requires Node.js 22 or newer. There are no packages to download.

```sh
npm ci --ignore-scripts
npm run dev
```

Open <http://127.0.0.1:4175>. For a production preview:

```sh
npm run build
npm start
```

The preview server binds to loopback by default; `HOST` and `PORT` can be set in the environment. Use an HTTPS static host for production.

## Explore an experiment

- Choose a model and set growth rate **r**, initial population **x₀**, and cycle count. Ricker also uses carrying capacity **k**.
- **Run experiment** computes the trajectory. The growth-rate slider reruns automatically; number-field edits apply when you run.
- Enable **Compare a nearby start** to compute a second trajectory from **x₀ + Δ** using the same model and growth parameters.
- Inspect a cycle with the timeline. The time-series chart, selected return-map transition, and nearby table rows update together. At cycle 0, the return map highlights the first transition (0 to 1).
- The return map plots consecutive values (xₙ, xₙ₊₁) and samples at most 500 evenly spaced transitions for responsive rendering. The time-series plot and CSV retain every computed cycle.
- Save/open JSON parameters, export the full trajectory as CSV, or download the time-series plot as SVG or PNG. Saved parameters describe the last computed experiment, including when unsubmitted edits remain in the form.

The displayed range describes the original trajectory over the entire run. Final separation is the absolute difference between the two trajectories at the last computed cycle, regardless of which cycle you inspect. These finite plots illustrate behavior; they do not establish chaos or estimate a Lyapunov exponent.

### Models and supported ranges

| Model | Equation | Parameters |
| --- | --- | --- |
| Logistic | xₙ₊₁ = r xₙ (1 − xₙ) | 0 ≤ r ≤ 4; 0 ≤ x₀ ≤ 1 |
| Ricker | xₙ₊₁ = xₙ exp[r(1 − xₙ/k)] | 0 ≤ r ≤ 5; 0 ≤ x₀ ≤ 1,000,000; 0.000001 ≤ k ≤ 1,000,000 |

Both models support 1–5,000 cycles and comparison differences from 10⁻¹² to 0.1, provided the comparison start remains within the initial-value range. The initial value is included as cycle 0. The app preserves the original default parameters: logistic model, r = 3, k = 1, x₀ = 0.1, and 100 cycles.

The equations were taken directly from `Chaos.aspx.cs`. JavaScript uses double-precision arithmetic, whereas the original application used C# single-precision floats. Long trajectories in sensitive regimes can differ; the new version does not promise bit-for-bit reproduction of old charts.

## Validate and build

```sh
npm run check
npm test
npm run build
```

Ten tests cover the original equations, fixed points, boundary values, validation, comparison trajectories, reproducible JSON imports, CSV export, presets, and maximum runs. GitHub Actions validates pushes to `main` and pull requests.

The build uses an explicit allowlist and publishes only `public/` assets into `dist/`. It excludes the original C# source, ASP.NET configuration, WebChart DLL, generated chart cache, tests, and Git metadata. Asset paths are relative, so the app works at the GitHub Pages repository subpath.

## Deploy to GitHub Pages

1. In **Settings → Pages**, choose **GitHub Actions** as the source.
2. Open **Actions → Deploy GitHub Pages → Run workflow** on `main`.
3. The workflow checks, tests, builds, and publishes `dist/`. Its deployment environment contains the live URL.

Deployment is manual; CI alone does not publish changes. You can also upload `dist/` to another static host. No runtime environment variables are needed. `_headers` provides security headers on hosts supporting that file format; the HTML Content Security Policy also applies on GitHub Pages.

## Original application

`Chaos.aspx`, `Chaos.aspx.cs`, `web.config`, and `Bin/WebChart.dll` are retained for historical reference. Existing local `WebCharts/` images are preserved but ignored by Git, as are DLL refresh files containing development-machine paths. The old app requires ASP.NET Web Forms and its WebChart dependency; it is not part of the new deployment.

No license has been added. Ownership and licensing remain with the repository owner.
