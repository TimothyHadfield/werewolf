# Computer strength (2026-12-01, short pass cut off by a usage reset)

1. **Perfect** here means equilibrium play in a hidden-role game with talk (mixed strategies over claims, votes, kills). Not solved; not reachable exactly. On a phone, the practical ceiling is exact Bayesian wolf odds (already in `wolfOdds`) plus well-mixed bluffing.
2. **Method this pass:** arena first (`node tests/arena.js [games]`: new "smart" brain on one team vs the frozen baseline `tests/baseline-engine.js` on the other, both ways, 6/8/10 players, paired seeds; old-vs-old equals itself by construction). Tuned one parameter: smart wolves' early fake Seer claim rate 20% -> 6% per wolf per day.
3. Sources: no web research done this pass (time).
4. **Measured** (400 games per cell, 1200 per side, Ultimate rules): old/old village 81.3% +-2.2. New wolves vs old village: village 72.4% +-2.5, so wolf wins 18.7% -> 27.6% (+8.8 pts). New village vs old wolves: no change. Tried and rejected: smart Doctor guards the most trusted (-0.9), Doctor guards self (+0.3), fake rate 55% (wolves -11.6), 0% (+11.8 but breaks the "wolves sometimes claim first" rule).
5. **Next step:** village side (seer claim timing, vote reasoning from claim order), wolf kill targeting the likely Doctor/Seer from night results, then a small ISMCTS over votes with determinizations from `wolfOdds`.
