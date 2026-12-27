"""The BB84 game: six key exchanges, an eavesdropper, and a noisy channel.

Your job is to predict the error rate that Alice and Bob measure in each exchange.

This file is a separate Python version of the game on the page. It follows every photon, as the
page does. To be fast, it keeps one bit for each photon inside large Python numbers, so that one
operation such as `alice ^ bob` handles all the photons of an exchange together.
"""

import secrets

from labkit.scenario import Game, Outcome, Round, Rules, draw_answers

EXERCISES = ("error-rate",)
RUNS = 6
LEAST = 2           # at least this many runs reach the threshold, and at least this many stay below it
PHOTONS = 40_000    # in each run; about half of them are kept after the bases are compared
TOLERANCE = 0.02    # how far a prediction may be from the measured error rate
GAP = 0.025         # no true error rate is closer to the threshold than this
THRESHOLDS = range(8, 17)               # in percent
SHARES, NOISES = range(101), range(13)  # in percent
SHAPE = "the error rate as a number from 0 to 1, for example 0.25."


# ---------- The rules ----------

def rules_for(threshold):
    """A prediction is right when it is close to the measured rate and leads to the same decision."""

    def read(item, place):
        if isinstance(item, bool) or not isinstance(item, (int, float)):
            raise TypeError(f"Item {place} of your list is not a number. Return {SHAPE}")
        return float(item)

    def agrees(prediction, measured):
        return abs(prediction - measured) <= TOLERANCE and (prediction >= threshold) == (measured >= threshold)

    def say(prediction):
        return f"an error rate of {prediction:.4f}, so that Alice and Bob {'abort' if prediction >= threshold else 'go on'}"

    return Rules("run", f"each is {SHAPE}", read, agrees, say)


# ---------- Drawing the runs ----------

def true_rate(share, noise):
    """The long-run error rate. It is used only to choose the runs, never to judge a prediction."""
    # A bit ends up wrong when exactly one of two things happens: Eve's flip or the channel's flip.
    eve = share / 4
    return eve * (1 - noise) + (1 - eve) * noise


ALL_RUNS = [(share / 100, noise / 100) for share in SHARES for noise in NOISES]


def is_heavy(share, noise):
    """A run with much of both. Here every careless formula is far from the truth."""
    return share >= 0.8 and noise >= 0.1


def draw_runs():
    """Draw the decisions first, then runs that have them. One run of each game is a heavy one."""
    threshold = secrets.choice(THRESHOLDS) / 100
    aborts = draw_answers(RUNS, LEAST)
    heavy_place = secrets.choice([place for place, abort in enumerate(aborts) if abort])
    runs = []
    for place, abort in enumerate(aborts):
        fitting = [one for one in ALL_RUNS if one not in runs
                   and abs(true_rate(*one) - threshold) >= GAP - 1e-9
                   and (true_rate(*one) >= threshold) == abort
                   and (place != heavy_place or is_heavy(*one))]
        runs.append(secrets.choice(fitting))
    return threshold, [{"eve_share": share, "noise": noise} for share, noise in runs]


# ---------- Sending the photons ----------

def where(mask, yes, no):
    """For each photon: the bit from `yes` where the mask has a 1, and the bit from `no` where it has a 0."""
    return (mask & yes) | (~mask & no)


def happens(chance, count):
    """For each photon: 1 with this chance. It reads the chance as a binary fraction of 32 digits."""
    digits, result = round(chance * 2**32), 0
    for place in range(32):
        coin = secrets.randbits(count)
        result = coin | result if digits >> place & 1 else coin & result
    return result


def send(count, eve_is_there, noise):
    """Send photons from Alice to Bob. Return how many bits they compare and how many differ."""
    alice_bit, alice_basis, bob_basis = (secrets.randbits(count) for _ in range(3))
    bit, basis = alice_bit, alice_basis  # what is on its way to Bob
    if eve_is_there:
        eve_basis = secrets.randbits(count)
        # In the wrong basis Eve reads a random bit. She sends on what she read, in her own basis.
        bit, basis = where(eve_basis ^ alice_basis, secrets.randbits(count), alice_bit), eve_basis
    # In a basis that does not fit the arriving photon, Bob reads a random bit too.
    bob_bit = where(bob_basis ^ basis, secrets.randbits(count), bit) ^ happens(noise, count)
    kept = ~(alice_basis ^ bob_basis) & (2**count - 1)  # only the photons for which their bases match
    return kept.bit_count(), (kept & (alice_bit ^ bob_bit)).bit_count()


def replay(threshold, runs):
    """Play every run and let Alice and Bob compare all the bits that they kept."""
    outcomes = []
    for run in runs:
        taken = round(PHOTONS * run["eve_share"])  # Eve intercepts exactly this many photons
        with_eve, without = send(taken, True, run["noise"]), send(PHOTONS - taken, False, run["noise"])
        compared, wrong = with_eve[0] + without[0], with_eve[1] + without[1]
        rate = wrong / compared
        decision = (f"at or above the threshold of {threshold:.0%}, so they abort" if rate >= threshold
                    else f"below the threshold of {threshold:.0%}, so they go on")
        outcomes.append(Outcome(rate, f"Alice and Bob compared {compared} bits and {wrong} of them differed. "
                                      f"That is an error rate of {rate:.4f}, {decision}."))
    return outcomes


def create_game(exercise, dealt=None):
    if exercise not in EXERCISES:
        raise ValueError(f"choose one of: {', '.join(EXERCISES)}")
    threshold, runs = dealt or draw_runs()
    info = {"photons": PHOTONS, "threshold": threshold, "tolerance": TOLERANCE, "runs": runs}
    names = [f"run {number}" for number in range(1, len(runs) + 1)]
    return Game(rules_for(threshold), Round(info, names, lambda: replay(threshold, runs)))
