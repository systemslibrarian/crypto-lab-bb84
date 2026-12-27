import starter from '../python/starters/error_rate.py?raw';
import solution from '../python/solutions/error_rate.py?raw';
import { mountScenarioPanel } from './challenge/panel';
import { createErrorRateGame } from './challenge/error-rate';

export function mountBb84Challenge(panel: HTMLElement): void {
  mountScenarioPanel(panel, {
    lab: 'bb84',
    level: 'Advanced',
    goal: 'Predict how many of their bits Alice and Bob will find different when Eve intercepts a part of the photons, and whether they abort.',
    intro:
      'In the simulation above, Eve touches every photon or none. Here she takes only a part of them, and the channel makes mistakes of its own. You write the formula that turns her share and the noise into an error rate. Then the lab sends 40000 photons for each of the six runs, and Alice and Bob compare their bits.',
    rules:
      'Every game has a new threshold and 6 new runs. At least 2 of them end with an abort and at least 2 do not. You win a game when all 6 predictions are right. Guessing wins fewer than 1 game in 1000. A right formula does not lose by bad luck: the measured rate is more than 0.02 away from the true one less than once in a hundred million runs. An exception, a wrong return type or a timeout stops the run as an error, and an error is never counted as a win.',
    exercise: {
      id: 'error-rate',
      label: 'Turn Eve’s share into an error rate',
      description:
        'There are six runs. In each run Alice sends 40000 photons to Bob, Eve intercepts a given share of them, and the channel flips some of Bob’s bits. Alice and Bob keep the photons for which their bases match and compare all of those bits. Your program must predict the part of the bits that differ, which is called the QBER.',
      inputHint:
        'Return a list of 6 numbers from 0 to 1, in the order of the runs. Write 0.25 for 25 percent.',
      apiHint:
        'def predict(scenario) -> list[float]. Call scenario.info() with nothing between the parentheses. It returns a dictionary with "photons", "threshold", "tolerance" and "runs". Each run has "eve_share", the part of the photons that Eve intercepts, and "noise", the chance that the channel flips the bit that Bob reads. Both are numbers from 0 to 1. Alice and Bob abort when the error rate is at the threshold or above it.',
      explanation:
        'The success rate is the percentage of fresh games for which all your predictions were right. It shows that your formula describes this Eve, who measures and sends on. It does not show how well Alice and Bob would notice another attack, and it does not show that a key is secret when they go on.',
      card: {
        construction:
          'Eve measures an intercepted photon in a random basis. When it is Alice’s basis, she reads the right bit. When it is the other basis, she reads a random bit. She then sends Bob a new photon with the bit that she read, in the basis that she used. Bob also measures in a random basis, and only the photons for which Alice and Bob used the same basis are kept.',
        game: 'Eve intercepts exactly the given share of the photons. After Bob’s measurement the channel flips his bit with the given chance, for all photons. The lab compares every bit that was kept, about 20000 in each run. Your prediction is right when it is at most 0.02 away from the measured rate and leads to the same decision, abort or go on.',
        budget: 'Reading the facts is free, and you may do it up to 8 times. You get one list of answers per game.',
        predict:
          'Suppose that Eve intercepts every photon and there is no noise. For how many of the kept photons does she choose the wrong basis, and for how many of those does Bob end up with the wrong bit?',
        notes: [
          'Eve’s choice and the noise are independent of each other.',
          'A bit that is flipped twice is right again.',
          'A high error rate does not prove that Eve was there. Look for a run without her that still aborts.',
        ],
        links: [
          { href: 'https://doi.org/10.1016/j.tcs.2014.05.025', label: 'Bennett and Brassard: the BB84 protocol' },
          { href: 'https://doi.org/10.1103/PhysRevA.71.062301', label: 'Curty and Lütkenhaus: intercept-resend attacks on BB84' },
        ],
      },
      starter,
      solution,
      solutionTitle: 'One half of one half, and then the noise.',
      prediction: 'Every fresh game is won: 100% success.',
      solutionExplanation:
        'Eve chooses the wrong basis for half of the photons that she intercepts. Bob then reads a random bit, and a random bit is wrong only half of the time. So a quarter of her share becomes errors. The noise flips bits too. A bit is wrong at the end when exactly one of the two happened, so the program adds "Eve’s error without a flip by the noise" and "a flip by the noise without Eve’s error". A program that takes one half in place of one quarter is wrong in every game. Adding the two rates also fails, because it counts the bits that were flipped twice.',
      createGame: () => createErrorRateGame(),
    },
    returnShape:
      'In this lab, <code>predict(scenario)</code> returns a list of 6 numbers, for example <code>return [0.05, 0.12, 0.25, 0.08, 0.2, 0.1]</code>.',
    classroom: {
      steps: [
        'Run the starter without changing it. For one run, work out on paper how many of 1000 kept photons Eve intercepted, for how many she chose the wrong basis, and how many bits are wrong.',
        'Predict all six rates and decisions of one game before you change the program.',
        'Finish the program and compare your measured success with your prediction.',
        'Change the solution so that it adds the two rates. Find the run with the largest mistake and explain it.',
        'Eve wants to stay below a threshold of 11 percent on a channel without noise. Work out the largest share that she can intercept, and say what she learns.',
      ],
      handIn: 'Hand in your program, the exported results and your answers to the last two steps.',
    },
  });
}
