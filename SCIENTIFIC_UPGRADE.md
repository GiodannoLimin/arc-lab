# ArcLab scientific upgrade

This guide covers ArcLab v1.1.0. See the [release notes](RELEASE_NOTES.md) and the [public laboratory](https://giodannolimin.github.io/arc-lab/).

## Run and review

In this project directory, use a standalone Node.js runtime (22.12+), then run:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the URL printed by Vite, normally http://127.0.0.1:5173/. WebGL is required for the court. `pnpm test` runs all tests. `pnpm build` produces the local build. `BASE_PATH=/arc-lab/ pnpm build` checks compatibility with the existing GitHub Pages project path.

1. **Watch a shot.** Adjust the release and use the toolbar below the court to play it. The first-flight metrics show apex, time to first contact, and descent angle at the rim center height when the ball reaches that height before contacting a surface. Use Advanced laboratory → Shot for the full launch and spin controls.
2. **Add human error.** Try zero variation, then increase each standard deviation independently. The same seed yields the same standardized draws while you change the model parameters. Expand **Ensemble display and crossing plot** to change the count, inspect a release, and see descending hoop-plane crossings before contact. Choose Side or Overhead in the camera menu. Advanced View retains the original outcome-balanced examples and can use the current release or a saved strategy as the ensemble’s nominal shot.
3. **Compare results.** Run the clean-shot experiment. View held-out intervals and the angle/speed difference. Compare in 3D, run the original sequential replay, or open full Results for the angle profile, sensitivity and JSON export. Geometry and error-setting changes mark the saved study as outdated.
4. **Explore probability landscape.** Compute a fixed-aim slice. Select a cell by clicking or by focusing the plot and using the arrow keys. Try the exact angle, speed and aim on the court. The physical slice also restores its simulated spin when loading a cell.
5. **Rebound scoring experiment.** Run the separate bounded physical search. Inspect the three strategies’ confirmed baskets, legacy clean rates, outcome composition and unresolved sample bounds, and compare either selected strategy with minimum speed in synchronized 3D. Use the search and validation budget selectors to trade turnaround time for statistical precision. Both worker studies support cancellation.
6. **The science.** Read six KaTeX chapters covering flight, the minimum-speed derivation, finite-ball clearance, collisions, uncertainty and verification. Change the angle in the flight figure and the correlation in the release scatter. Try portrait and landscape presentation modes from the court for screen recording.

## Changelog

- Reworked the three guided stages to focus on projectile mechanics, release variability, and the strategy comparison. The ordinary controls start at 20–75° and 4–18 m/s. The advanced solver retains 0–360° and 0–40 m/s.
- Added a seeded, unfiltered trajectory ensemble with a highlighted nominal path, 12–72 draws, sample inspection, visibility settings and a finite-ball hoop-crossing plot. These paths use the same release transform and clean predicate as the optimizer and end at first contact. Invalid releases retain their sample slots but have no displayed path. The preview uses a seed derived with XOR `0xb12f47c3`.
- Added rectangular angle–speed landscapes for both scoring definitions. Each of the 21 × 25 cells is a direct estimate at its center. The color is constant per cell. The aim is fixed and labeled, while the separate optimization searches over aim. The gold curve shows the speed that targets the hoop center at zero aim, and hollow markers project strategies with different aims onto the slice. Grids use common random numbers from seed XOR `0x4e3a186b`, separate from strategy selection and validation. Each clean cell uses 10,000 draws and each physical cell uses 128. The latter uses one fixed spin and shows its unresolved counts and sample bounds.
- Added a headless rebound objective with separate search and holdout streams, paired intervals, and six mutually exclusive outcome categories. It stops evaluation after a confirmed basket or a floor contact that makes future scoring ineligible. The playback and scoring paths share the same collision calculation. See [REBOUND_EXPERIMENT.md](REBOUND_EXPERIMENT.md).
- Added reduced graphics load by lowering render resolution and disabling shadows. The operating system’s reduced-motion setting makes camera changes immediate. Updated the scene lighting and made the comparison and outcome layouts readable on narrow screens.
- Export now includes the computed landscape and rebound study alongside the clean-shot result, when those analyses have been run.

## Executed validation

| Check | Result |
|---|---|
| Existing test baseline | 47 passed |
| Upgrade test suite | 59 passed, including 12 new tests |
| TypeScript and production bundle | Passed, including the GitHub Pages base path |
| Independent analytical validation | 48 optimization cases and 720 RK4 checks. Maximum position disagreement about 2.08 × 10⁻¹² m |
| Rebound solver consistency | 256 regression cases agreed between the score-only and playback paths. A separate 512-release benchmark also agreed at both 1/240 s and 1/480 s |
| Browser checks | Guided steps, advanced 360° and 40 m/s, ensemble selection and cameras, keyboard cell selection, cancellation, both landscape objectives, rebound validation, synchronized playback, presentation controls, and interactive correlation figure. Tested at 1280 × 720 and 390 × 844 |

Independent scientific and software reviewers checked the solver, sample streams and estimator. Software review also inspected rendered screenshots. Corrections included making guided errors drive the visible ensemble, clarifying what a rim-height descent measures, guarding against obsolete worker responses, confirming that loading a strategy returns to court, and keeping the heatmap controls and selection visible on smaller layouts.

## Observed performance and example results

On the local Mac at the default seed and release settings, browser compute time was about 1.1 s for the clean map (5.25 million trials), 5.3 s for the physical map (67,200 trials), and 2.0 s for the rebound experiment (22,400 trials). These timings are individual observations. Device and shot geometry affect runtime. The headless solver benchmark in [REBOUND_EXPERIMENT.md](REBOUND_EXPERIMENT.md) reduced a 512-shot run from about 1,281 ms in the prior full playback solver to 53 ms with classification only. The main JavaScript bundle grew from approximately 343 to 350 kB gzip. Vite still warns about the size of the minified 3D bundle.

With 10,000 held-out clean trials per strategy, the original default result reproduced exactly: 8.17% for minimum speed and 16.15% for the best-found clean strategy. A separate run with 512 paired rebound validation trials confirmed 28.32%, 31.84% and 36.13% for minimum speed, best clean and best rebound, respectively. The approximate paired interval for the rebound strategy over best clean was −4.21 to +12.72 percentage points. Those results leave the rebound advantage inconclusive at this budget.

## Known limitations

- Release variance and collision coefficients are illustrative. Air drag, aerodynamic spin forces, elastic deformation and net dynamics remain outside the model. The numerical tests check implementation behavior and repeatability. Empirical accuracy would require measured releases and impacts.
- Both optimizers search bounded candidate sets. The best observed heatmap cell is exploratory and can differ from the independent validation ranking. Physical cells have particularly wide sampling intervals when confirmed baskets are rare or samples are few.
- Unresolved sample endpoints express what would happen under extreme classifications of the unfinished trials. Confidence intervals address Monte Carlo sampling. They answer different questions and neither accounts for model error.
- The ensemble is a small unfiltered draw for visualization. Hoop-plane plots include only crossings reached before contact. The radius-subtracted circle is a geometric guide. The full scoring test also checks approach and exit clearance.
- Sensitivity retains the original fixed-strategy scaling of the release standard deviations together. The advanced controls can rerun individual scenarios. There is no automatic multidimensional sensitivity sweep or global optimizer.
- Synchronized visuals compare strategies in pairs with the minimum-speed release. The outcome study compares all three on matched held-out trials. Recording layouts support external screen capture.
