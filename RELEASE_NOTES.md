# ArcLab v1.1.0 · Scientific upgrade

- Follow a guided experiment from a single trajectory to seeded release uncertainty and held-out strategy comparisons.
- Inspect trajectory ensembles and computed, fixed-aim angle–speed landscapes for clean shots and confirmed baskets.
- Run the experimental rebound search and compare three strategies on paired held-out draws. Results show assisted baskets, misses, unresolved rates, and sample bounds.
- Explore six Science chapters with interactive flight and covariance figures, and review shots in portrait or landscape presentation modes.

All 59 automated tests passed. The production build passed with the GitHub Pages base path. Local browser checks covered desktop and mobile layouts, the clean-shot worker, and the rebound experiment.

The default clean-shot study reproduced 8.17% for minimum speed and 16.15% for the best candidate found. In the separate rebound study, the paired interval for the rebound candidate against the clean-shot candidate included zero. Search grids are bounded. Release variability and collision coefficients are illustrative assumptions. Confidence intervals quantify simulation sampling variation. Physical landscape cells use 128 draws and unresolved trials are reported separately.

[Scientific upgrade and validation guide](SCIENTIFIC_UPGRADE.md) · [Rebound methodology](REBOUND_EXPERIMENT.md)
