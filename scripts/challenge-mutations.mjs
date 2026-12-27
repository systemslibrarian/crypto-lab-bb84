/**
 * One deliberate mistake per entry, in the code that decides who wins the Challenge.
 * check-challenge-mutations.mjs applies them one at a time and requires the named test to fail.
 */
export const sourceFile = 'src/challenge/error-rate.ts';
export const testFile = 'src/challenge';

const frame = 'src/challenge/scenario-game.ts';
const byHand = "measures every run that was worked out by hand, photon by photon";

export const mutations = [
  // The win and lose check.
  { name: 'a game with a wrong prediction is won', owner: 'is won only when every prediction is right', file: frame,
    before: 'won: right === cases.length',
    after: 'won: right >= cases.length - 1' },
  { name: 'a wrong prediction counts as right', owner: "asks for a close number and for the same decision, and refuses other items",
    before: "&& prediction >= threshold === measured >= threshold,",
    after: "&& true," },
  // The lab's own outcome.
  { name: "Eve is never on the line", owner: byHand,
    before: "runBB84(photons, eveIsThere, noise",
    after: "runBB84(photons, false, noise" },
  { name: "the channel adds no noise", owner: byHand,
    before: "eveIsThere, noise, threshold, 1)",
    after: "eveIsThere, 0, threshold, 1)" },
  { name: "only the photons that Eve took are counted", owner: byHand,
    before: "[PHOTONS - taken, false]",
    after: "[0, false]" },
];
