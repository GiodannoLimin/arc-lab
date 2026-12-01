# Rebound-inclusive experiment

Run the clean-shot experiment first. The separate experimental rebound search uses its saved court, launch position, release height, error parameters and seed. Each run records one angular velocity vector, the exact physical solver options, both random seeds, sample size, trial count and elapsed compute time. The body is an ideal sphere. The [collision model](REBOUND_MODEL.md) defines the assumed material coefficients, time step and geometric tolerances.

The clean baseline uses conservative continuous clearance of the whole ball. The rebound objective uses the rigid-body scoring tracker and counts a completed above-to-below passage. The solver shares translation, continuous collision detection, spin impulses and scoring logic with playback. It omits orientation animation and trajectory recording because sphere contact is invariant to orientation. Simulation stops once the basket is verified or the first floor contact makes scoring impossible. The default step is still 1/240 s, the maximum duration is 40 s and conservative advancement still allows 512 iterations per step. An animation that reaches a solver limit after first touching the floor keeps its limit indicator and has a known scoring outcome. The clean baseline can disagree with the physical swish classification near numerical tolerances.

## Search and independent evaluation

- The search includes the analytical minimum-speed and saved best-found clean strategy. At 34° through 74° in steps of 5°, it tries five speed offsets (−0.24, 0, +0.24, +0.48, +0.72 m/s) around the centered target speed at each angle and three aims (−0.50°, 0°, +0.50°). Intended speeds use the app's 40 m/s upper limit. That cap does not clip the actual release distribution.
- The search refines its best candidate with angle offsets ±1.5°, speed offsets ±0.08 m/s and aim offsets ±0.20°, using the Cartesian product including zero and excluding the already evaluated center. This brings the typical total to 163 evaluations. Ties retain the earlier candidate. The search maximizes confirmed baskets and covers a restricted neighborhood.
- Each evaluated candidate uses 64–512 draws with common random numbers, derived from the saved seed XOR `0x85ebca6b`. The final three strategies share 256–2,048 fresh trials derived from seed XOR `0xc2b2ae35`. The independent stream is also distinct from the clean experiment streams. The final comparison applies both scoring definitions to every held-out release.
- Releases with angle outside the open interval (0°, 90°), nonpositive speed or invalid geometry are retained as failed attempts for both objectives. Normal variables are drawn without clipping or resampling. These scientific eligibility limits apply to the statistical experiment. The interactive physics sandbox has a wider launch range.

## Interpret the result

The six mutually exclusive outcomes are physical clean swish, rim-assisted basket, backboard-assisted basket, resolved miss, unresolved and invalid release. Backboard-assisted takes precedence if both rim and board were contacted before scoring. A complete basket is counted once.

If `S` of `N` trials confirmed a basket and `U` were unresolved, the reported confirmed rate is `S/N`. Its 95% Wilson interval describes sampling noise for the confirmed-basket event. The interval from `S/N` to `(S+U)/N` gives the sample endpoints assuming respectively that none or all of the unresolved trials scored. These endpoints reflect unresolved classification. The Wilson interval and the unresolved endpoints address different questions.

Paired comparisons compute the difference using the frequency of wins and losses on corresponding release errors. They subtract the two Wilson intervals for these discordances, using 97.5% nominal coverage for each marginal interval by a Bonferroni adjustment. This yields a conservative approximate interval with nominal 95% coverage for each pair, conditional on this model. Paired unresolved endpoints apply pessimistic and optimistic classifications to the unresolved trials of each strategy. Search/selection error, numerical uncertainty and real-world model error require separate evaluation. Near-grazing and repeated rim contacts can be sensitive to the step size or contact tolerances.

## Executed verification

The targeted 21-test run passed. Seven new tests covered playback versus score-only agreement across 256 combinations of shots, courts and spin, continuation past floor contact, exact within-step apex, outcome accounting, search and holdout reproducibility, deterministic ties at zero release uncertainty, and exclusion of excessive intended speed near a targeting asymptote.

On this arm64 Mac with Node 24, the default 128-search/512-validation run evaluated 22,400 trials in 2.37 s. A separate 512-release comparison at 59° / 9.0915 m/s using the same seed and geometry took 1,281 ms with the previous full playback path, 673 ms with the updated playback path and 53 ms in the score-only solver. All 512 outcomes agreed across those three implementations. The same cases also agreed at 1/480 s (96 ms). These are local timings and a limited numerical comparison. The browser uses a cancellable worker and performance varies with device and shot geometry.

Example with seed 42, 6.75 m FIBA shot, 2 m release height, zero spin and default error settings:

| Strategy | Angle | Speed (m/s) | Legacy clean | Confirmed baskets (95% Wilson) | Physical swish / rim / board / miss / unresolved / invalid |
|---|---:|---:|---:|---:|---|
| Minimum speed | 49.38° | 8.787 | 48/512 | 28.32% (24.59–32.37%) | 48 / 87 / 10 / 364 / 3 / 0 |
| Best found for clean shots | 59.00° | 9.091 | 93/512 | 31.84% (27.95–35.99%) | 93 / 56 / 14 / 348 / 1 / 0 |
| Best found including rebounds | 57.50° | 9.091 | 73/512 | 36.13% (32.09–40.38%) | 73 / 64 / 48 / 324 / 3 / 0 |

All three intended aims were 0°. Compared with the best-found clean strategy, the observed rebound strategy gain was 4.30 percentage points and the approximate paired interval was −4.21 to +12.72 points. The validation sample does not resolve a difference between those two strategies. The separate 10,000-shot clean analysis still has its original seed, holdout and trial count. These outcomes describe model calculations.
