# BB84 Python kit

This kit plays the same game as the
[Challenge on the page](https://systemslibrarian.github.io/crypto-lab-bb84/#challenge),
on your own computer. You need Python 3.10 or newer. There is nothing to install.

## Start here

1. Open `starters/error_rate.py` and read it. It prints the six runs of each game.
2. Run it. It says that no bit is ever wrong, so it wins no games yet.

   ```sh
   python3 run_game.py starters/error_rate.py
   ```

3. Replace the TODO by your own formula.

On Windows, type `py` instead of `python3`.

## The exercise

Alice sends photons to Bob in six separate runs. In each run Eve intercepts a part of the photons, and
the channel adds some noise. Alice and Bob keep the photons for which their bases match, and compare
all of those bits. Which part of the bits will be different?

`scenario.info()` returns a dictionary:

| Name | Value |
| --- | --- |
| `photons` | how many photons Alice sends in each run, always 40000 |
| `threshold` | Alice and Bob abort when the error rate is this high or higher, from 0.08 to 0.16 |
| `tolerance` | how far your prediction may be from the measured rate, always 0.02 |
| `runs` | a list of six runs, each with `eve_share` and `noise` |

`eve_share` is the part of the photons that Eve intercepts, from 0 to 1. She measures each of them in a
random basis and sends Bob a new photon in the state that she read. `noise` is the chance that the
channel flips the bit that Bob reads.

`predict(scenario)` must return a list of six error rates from 0 to 1, in the order of the runs. Write
0.25 for 25 percent.

A prediction is right when it is at most 0.02 away from the measured error rate, and when it gives the
same decision: both rates reach the threshold, or both stay below it. You win a game when all six
predictions are right. At least two runs end with an abort and at least two do not.

A right formula practically never loses by bad luck. About 20000 bits are compared in each run, so a
measured rate is usually within 0.003 of the true one and more than 0.02 away less than once in a
hundred million runs. No true rate is closer to the threshold than 0.025.

You may call `scenario.info()` up to 8 times per game. `run_game.py` prints what happened in each
game, then your success rate with a 95% interval. Add `--trials 20` to play more games.

As on the page, your program runs in its own Python process and gets only the methods of the scenario.
The measurement runs only after your answer is in. Your program may use 4 seconds for each game. An
error, a broken rule or more time than that ends the whole run, and the stopped game is not a win and
not a loss.

## One difference from the page

The page draws its random numbers photon by photon. This kit keeps one bit for each photon in large
Python numbers and handles all the photons of a run together. Every photon still gets its own random
bases and its own random bits, so the error rates are the same.

## What is in the kit

- `starters/`: the program for you to finish.
- `solutions/`: a worked answer. Try it yourself first.
- `oracle.py`: the drawing of the game and the simulation.
- `run_game.py`: plays the games and counts the wins.
- `labkit/`: the frame of the game, the separate process and small helper functions. You do not need
  to read it.
- `tests/` and `fixtures/`: checks for the kit itself. Run them with
  `python3 -m unittest discover -s tests`.
