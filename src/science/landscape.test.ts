import { test } from "node:test";
import assert from "node:assert/strict";
import { buildLandscape } from "./landscape";
import {
  experiment,
  estimate,
  normals,
  perturb,
  type Config,
} from "./statistics";
import { requiredSpeed } from "./physics";
import { classifyRebound } from "./rebounds";

const config: Config = {
  shot: {
    angle: 52,
    speed: requiredSpeed(6.75, 2, 52),
    distance: 6.75,
    height: 2,
    aim: 0,
    bearing: 0,
  },
  league: "FIBA",
  samples: 10000,
  seed: 42,
  errors: { angle: 1.5, speed: 0.12, aim: 0.6, correlation: 0.42 },
};
const result = experiment(config);
const angularVelocity = { x: 0, y: 0, z: 0 };

test("clean landscape cells are actual fixed-aim estimates with traceable times, samples and progress", () => {
  const progress: number[] = [];
  const map = buildLandscape(
    { result, aim: 0.35, objective: "clean", angularVelocity },
    (done, total) => {
      assert.equal(total, 525);
      progress.push(done);
    },
  );
  assert.equal(map.cells.length, map.angles.length * map.speeds.length);
  assert.deepEqual(
    progress,
    map.speeds.map((_, i) => (i + 1) * map.angles.length),
  );
  assert.notEqual(map.seed, config.seed);
  assert.notEqual(map.seed, (config.seed ^ 0x9e3779b9) >>> 0);
  for (const index of [0, 242, 524]) {
    const cell = map.cells[index];
    const angle = map.angles[index % map.angles.length];
    const speed = map.speeds[Math.floor(index / map.angles.length)];
    const shot = { ...config.shot, angle, speed, aim: 0.35 };
    assert.deepEqual(cell, estimate(shot, config, normals(cell.n, map.seed)));
  }
  assert.ok(map.cells.some((cell) => cell.p > 0.05));
  assert.throws(() =>
    buildLandscape({
      result,
      aim: Infinity,
      objective: "clean",
      angularVelocity,
    }),
  );
});

test("physical landscape counts each confirmed basket once and separates unresolved trials", () => {
  const map = buildLandscape({
    result,
    aim: 0,
    objective: "rebounds",
    angularVelocity,
  });
  const cell = map.cells.reduce((best, next) =>
    next.p > best.p ? next : best,
  );
  const noise = normals(cell.n, map.seed);
  let confirmed = 0,
    unresolved = 0;
  for (let i = 0; i < cell.n; i++) {
    const actual = perturb(
      { ...config.shot, angle: cell.angle, speed: cell.speed, aim: cell.aim },
      config.errors,
      noise,
      i,
    );
    const outcome = classifyRebound(actual, config.league, { angularVelocity });
    if (outcome === "Unresolved") unresolved++;
    else if (outcome !== "Miss") confirmed++;
  }
  assert.equal(cell.hits, confirmed);
  assert.equal(cell.unresolved, unresolved);
  assert.equal(cell.upperProbability, (confirmed + unresolved) / cell.n);
  assert.ok(
    map.cells.every(
      (c) => c.p <= c.upperProbability! && c.upperProbability! <= 1,
    ),
  );
});
