import { describe, expect, it } from 'vitest';

import fixture from '../../python/fixtures/error_rates.json';
import { GAP, LEAST, PHOTONS, RUNS, TOLERANCE, carelessRates, createErrorRateGame, drawRuns, measure, rulesFor, trueRate, type Dealt } from './error-rate';

/** Error rates worked out by hand. The Python kit reproduces the same file. */
const games = fixture.games as { threshold: number; runs: { eve_share: number; noise: number; rate: number; abort: boolean; why: string }[] }[];

/** A student's program, written again here from the rules of the game. */
const predict = ({ runs }: Pick<Dealt, 'runs'>, bobIsRightByLuck = true): number[] => runs.map(({ eve_share, noise }) => {
  const eve = eve_share * 0.5 * (bobIsRightByLuck ? 0.5 : 1);
  return eve + noise - 2 * eve * noise;
});

describe('Error rate Challenge', () => {
  it('measures every run that was worked out by hand, photon by photon', async () => {
    for (const { threshold, runs } of games) {
      for (const run of runs) {
        const { answer } = await measure(run, threshold);
        expect(Math.abs(answer - run.rate), run.why).toBeLessThan(TOLERANCE);
        expect(answer >= threshold, run.why).toBe(run.abort);
        expect(trueRate(run), run.why).toBeCloseTo(run.rate, 10);
      }
    }
  });

  it('gives the program the runs and nothing about the outcome', async () => {
    const dealt = { threshold: 0.11, runs: games[0]!.runs.map(({ eve_share, noise }) => ({ eve_share, noise })) };
    expect(await createErrorRateGame(dealt).oracles.info!(null)).toEqual({ photons: PHOTONS, tolerance: TOLERANCE, ...dealt });
  });

  it('is won in fresh games with a quarter of the share, and never with a half', async () => {
    for (let trial = 0; trial < 20; trial += 1) {
      const dealt = drawRuns();
      const game = createErrorRateGame(dealt);
      const info = await game.oracles.info!(null) as unknown as Dealt;
      expect(await game.finish(game.parseResult(predict(info)))).toMatchObject({ won: true, title: 'All 6 predictions are right' });
      const careless = createErrorRateGame(dealt);
      const lost = await careless.finish(careless.parseResult(predict(info, false)));
      expect(lost.won).toBe(false);
      expect(lost.detail).toMatch(/^Your program predicted an error rate of 0\.\d{4}, so that Alice and Bob (abort|go on)\. Alice and Bob compared \d+ bits/);
    }
  }, 30_000);

  it('draws rates far from the threshold, and a run that every careless formula gets wrong', () => {
    for (let draw = 0; draw < 400; draw += 1) {
      const { threshold, runs } = drawRuns();
      const rates = runs.map(trueRate);
      const aborts = rates.filter((rate) => rate >= threshold).length;
      expect(aborts >= LEAST && RUNS - aborts >= LEAST).toBe(true);
      expect(rates.every((rate) => Math.abs(rate - threshold) >= GAP - 1e-9)).toBe(true);
      expect(new Set(runs).size).toBe(RUNS);
      for (const rule of Object.keys(carelessRates(runs[0]!))) {
        // 0.02 of tolerance and another 0.02, six standard deviations, for the luck of the photons.
        expect(runs.some((run, place) => Math.abs(carelessRates(run)[rule]! - rates[place]!) >= 0.04 - 1e-9), rule).toBe(true);
      }
    }
  });

  it('asks for a close number and for the same decision, and refuses other items', () => {
    const { agrees, read } = rulesFor(0.11);
    expect(agrees(0.25, 0.2699)).toBe(true);
    expect(agrees(0.25, 0.2701)).toBe(false);
    expect(agrees(0.1099, 0.11)).toBe(false);
    expect(agrees(0.11, 0.1101)).toBe(true);
    for (const wrong of ['0.25', null, true, [0.25], Number.NaN]) expect(() => read(wrong, 3)).toThrow(/^Item 3 of your list is not a number\./);
  });
});
