"""Checks for the take-home kit. Run from the kit's folder: python3 -m unittest discover -s tests"""

import json
import math
import unittest
from collections import Counter

from kit_checks import ROOT, FrameChecks, oracle, run_game

GAMES = json.loads((ROOT / "fixtures" / "error_rates.json").read_text(encoding="utf-8"))["games"]

# What a hurried student may write instead of the right formula.
CARELESS = {
    "every wrong guess of Eve gives an error": lambda share, noise: share / 2 * (1 - noise) + (1 - share / 2) * noise,
    "the noise is forgotten": lambda share, noise: share / 4,
    "the two error rates are simply added": lambda share, noise: share / 4 + noise,
}


class BB84Tests(FrameChecks, unittest.TestCase):
    EXERCISE = "error-rate"
    SOLUTION = STARTER = "error_rate.py"
    # This program forgets that Bob's random bit is right half of the time.
    CONTROL = ("* 1 / 2 * 1 / 2", "* 1 / 2")
    WRONG_ITEMS = ("0.25", None, True, [0.25], {"rate": 0.25})

    def wrong(self, answer):
        return answer + 0.06

    def test_games_worked_out_by_hand_are_reproduced(self):
        for one in GAMES:
            dealt = one["threshold"], [{"eve_share": run["eve_share"], "noise": run["noise"]} for run in one["runs"]]
            predicted = self.program()(run_game.open_oracle(oracle.create_game(self.EXERCISE, dealt))[0])
            for run, prediction, outcome in zip(one["runs"], predicted, oracle.replay(*dealt), strict=True):
                with self.subTest(run["why"]):
                    self.assertAlmostEqual(prediction, run["rate"], 12)
                    self.assertAlmostEqual(oracle.true_rate(run["eve_share"], run["noise"]), run["rate"], 12)
                    self.assertLess(abs(outcome.answer - run["rate"]), 0.02)
                    self.assertEqual("so they abort" in outcome.why, run["abort"])
            self.assertTrue(oracle.create_game(self.EXERCISE, dealt).finish([run["rate"] for run in one["runs"]]).won)

    def test_both_parts_of_the_rule_count(self):
        rules = oracle.rules_for(0.11)
        for prediction, measured, right in ((0.25, 0.2699, True), (0.25, 0.2701, False), (0.109, 0.112, False),
                                            (0.11, 0.112, True), (0.09, 0.1099, True), (-1, 0.05, False), (25, 0.25, False)):
            self.assertEqual(rules.agrees(prediction, measured), right, (prediction, measured))

    def test_every_game_can_be_won_and_catches_each_careless_formula(self):
        decisions = Counter()
        for _ in range(1500):
            threshold, runs = oracle.draw_runs()
            self.assertIn(round(threshold * 100), oracle.THRESHOLDS)
            pairs = [(run["eve_share"], run["noise"]) for run in runs]
            self.assertEqual(len(set(pairs)), oracle.RUNS)
            rates = [oracle.true_rate(*pair) for pair in pairs]
            # 0.0034 is more than one standard deviation of a measured rate, in every run.
            spread = 0.0034
            self.assertTrue(all(math.sqrt(rate * (1 - rate) / 19_000) < spread for rate in rates))
            self.assertTrue(all(abs(rate - threshold) > 7 * spread for rate in rates))
            for name, formula in CARELESS.items():
                far = max(abs(formula(*pair) - rate) for pair, rate in zip(pairs, rates))
                self.assertGreater(far, oracle.TOLERANCE + 5.8 * spread, name)
            decisions[tuple(rate >= threshold for rate in rates)] += 1
        # C(6,2) + C(6,3) + C(6,4) = 50 lists of decisions, 30 games each on average.
        self.assertEqual(len(decisions), 50)

    def test_the_random_helpers(self):
        self.assertEqual(oracle.where(0b1100, 0b1010, 0b0101) & 0b1111, 0b1001)
        self.assertEqual(oracle.happens(0, 1000), 0)
        for chance in (0.01, 0.12, 0.5):
            count = 400_000
            self.assertLess(abs(oracle.happens(chance, count).bit_count() / count - chance), 0.005)
        kept, wrong = oracle.send(100_000, False, 0)
        self.assertEqual(wrong, 0)
        self.assertLess(abs(kept - 50_000), 1_100)


if __name__ == "__main__":
    unittest.main()
