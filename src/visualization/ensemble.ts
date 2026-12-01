import {
  at,
  cleanShot,
  COURTS,
  crossing,
  firstContact,
  G,
  initial,
  WIRE,
  type League,
  type Shot,
  type Vec,
} from "../science/physics";
import { normals, perturb, type Errors } from "../science/statistics";

export type EnsemblePath = {
  shot: Shot;
  points: [number, number, number][];
  success: boolean;
  valid: boolean;
  crossing: Vec | null;
};

export function trajectoryEnsemble(
  nominal: Shot,
  errors: Errors,
  league: League,
  seed: number,
  count: number,
): EnsemblePath[] {
  const z = normals(count, seed);
  return Array.from({ length: count }, (_, i) => {
    const shot = perturb(nominal, errors, z, i);
    const valid = shot.angle > 0 && shot.angle < 90 && shot.speed > 0;
    const success = cleanShot(shot, league);
    const end = valid ? firstContact(shot, league).time : 0;
    const t = valid ? crossing(shot, COURTS[league].height - WIRE) : null;
    return {
      shot,
      success,
      valid,
      crossing: t !== null && t <= end ? at(shot, t) : null,
      points: valid
        ? Array.from({ length: 49 }, (_, j) => {
            const p = at(shot, (j * end) / 48);
            return [p.x, p.y, p.z];
          })
        : [],
    };
  });
}

export function firstFlightMetrics(
  shot: Shot,
  league: League,
  contact: number,
) {
  const { p, v } = initial(shot);
  const t = Math.max(0, Math.min(v.y / G, contact));
  const crossingTime = crossing(shot, COURTS[league].height - WIRE);
  return {
    apex: p.y + v.y * t - (G * t * t) / 2,
    time: contact,
    entry:
      crossingTime !== null && crossingTime <= contact
        ? (Math.atan2(G * crossingTime - v.y, Math.hypot(v.x, v.z)) * 180) /
          Math.PI
        : null,
  };
}
