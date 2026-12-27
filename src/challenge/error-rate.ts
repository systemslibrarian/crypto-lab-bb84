/**
 * Challenge game: predict the error rate that Alice and Bob measure.
 *
 * Every game has a threshold and six key exchanges. In each, Eve intercepts a share of the photons
 * and the channel adds noise. The student predicts the QBER of each run. Then the lab sends every
 * photon with the protocol code of the page, and Alice and Bob compare all the bits that they kept.
 */
import type { StudentGame } from 'crypto-lab-hidden-bit/experiments';

import { runBB84 } from '../bb84';
import { createScenarioGame, drawAnswers, pick, randomBelow, type Outcome, type ScenarioRules } from './scenario-game';

export const RUNS = 6;
/** At least this many runs reach the threshold, and at least this many stay below it. */
export const LEAST = 2;
/** Photons in each run. About half of them are kept after the bases are compared. */
export const PHOTONS = 40_000;
/** How far a prediction may be from the measured error rate: six standard deviations or more. */
export const TOLERANCE = 0.02;
/** No true error rate is closer to the threshold than this. */
export const GAP = 0.025;

export interface Run { readonly eve_share: number; readonly noise: number }
export interface Dealt { readonly threshold: number; readonly runs: readonly Run[] }

const SHAPE = 'the error rate as a number from 0 to 1, for example 0.25.';
const percent = (rate: number): string => `${Math.round(rate * 100)}%`;

/** A prediction is right when it is close to the measured rate and leads to the same decision. */
export function rulesFor(threshold: number): ScenarioRules<number> {
  return {
    exercise: 'error-rate',
    noun: 'run',
    shape: `each is ${SHAPE}`,
    read(item, place) {
      if (typeof item !== 'number' || !Number.isFinite(item)) throw new Error(`Item ${place} of your list is not a number. Return ${SHAPE}`);
      return item;
    },
    agrees: (prediction, measured) =>
      Math.abs(prediction - measured) <= TOLERANCE && prediction >= threshold === measured >= threshold,
    say: (rate) => `an error rate of ${rate.toFixed(4)}, so that Alice and Bob ${rate >= threshold ? 'abort' : 'go on'}`,
    toWire: (rate) => rate,
  };
}

/* ---------- Drawing the runs ---------- */

/** The long-run error rate. It is used only to choose the runs, never to judge a prediction. */
export function trueRate({ eve_share, noise }: Run): number {
  // A bit ends up wrong when exactly one of two things happens: Eve's flip or the channel's flip.
  const eve = eve_share / 4;
  return eve * (1 - noise) + (1 - eve) * noise;
}

/** What three careless formulas say. Each must be far from the truth in every game. */
export const carelessRates = ({ eve_share, noise }: Run): Record<string, number> => ({
  everyWrongGuessIsAnError: trueRate({ eve_share: 2 * eve_share, noise }),
  forgetsTheNoise: eve_share / 4,
  addsBothRates: eve_share / 4 + noise,
});

const ALL_RUNS: readonly Run[] = Array.from({ length: 101 * 13 }, (_, place) => ({ eve_share: Math.floor(place / 13) / 100, noise: (place % 13) / 100 }));
/** A run with much of both. Here every careless formula is far from the truth. */
const isHeavy = (run: Run): boolean => run.eve_share >= 0.8 && run.noise >= 0.1;

/** Draw the decisions first, then runs that have them. One run of each game is a heavy one. */
export function drawRuns(): Dealt {
  const threshold = (8 + randomBelow(9)) / 100;
  const aborts = drawAnswers(RUNS, LEAST);
  const heavyPlace = pick([...aborts.keys()].filter((place) => aborts[place]));
  const runs: Run[] = [];
  aborts.forEach((abort, place) => {
    runs.push(pick(ALL_RUNS.filter((run) => !runs.includes(run)
      && Math.abs(trueRate(run) - threshold) >= GAP - 1e-9
      && trueRate(run) >= threshold === abort
      && (place !== heavyPlace || isHeavy(run)))));
  });
  return { threshold, runs };
}

/* ---------- Running it ---------- */

/** Send all the photons of one run and let Alice and Bob compare every bit that they kept. */
export async function measure({ eve_share, noise }: Run, threshold: number): Promise<Outcome<number>> {
  const taken = Math.round(PHOTONS * eve_share);
  let compared = 0;
  let different = 0;
  // The protocol code knows only "Eve on every photon" or "no Eve", so a run is sent in two parts.
  for (const [photons, eveIsThere] of [[taken, true], [PHOTONS - taken, false]] as const) {
    if (photons === 0) continue;
    const part = await runBB84(photons, eveIsThere, noise, threshold, 1);
    compared += part.sacrificedBits;
    different += Math.round((part.qber ?? 0) * part.sacrificedBits);
  }
  const rate = different / compared;
  const decision = rate >= threshold
    ? `at or above the threshold of ${percent(threshold)}, so they abort`
    : `below the threshold of ${percent(threshold)}, so they go on`;
  return {
    answer: rate,
    why: `Alice and Bob compared ${compared} bits and ${different} of them differed. That is an error rate of ${rate.toFixed(4)}, ${decision}.`,
    evidence: { compared_bits: compared, different_bits: different, intercepted_photons: taken, decision: rate >= threshold ? 'abort' : 'go on' },
  };
}

/** One fresh game for the browser Challenge. */
export function createErrorRateGame({ threshold, runs }: Dealt = drawRuns()): StudentGame<number[]> {
  return createScenarioGame(rulesFor(threshold), {
    info: { photons: PHOTONS, threshold, tolerance: TOLERANCE, runs: runs.map((run) => ({ ...run })) },
    names: runs.map((_, place) => `run ${place + 1}`),
    run: async () => {
      const outcomes: Outcome<number>[] = [];
      for (const run of runs) outcomes.push(await measure(run, threshold));
      return outcomes;
    },
  });
}
