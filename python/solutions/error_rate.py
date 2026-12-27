def predict(scenario) -> list[float]:
    answers = []
    for run in scenario.info()["runs"]:
        # Eve guesses the wrong basis for half of the photons that she intercepts. Bob then reads
        # a random bit, and a random bit is wrong only half of the time.
        eve = run["eve_share"] * 1 / 2 * 1 / 2
        noise = run["noise"]
        # The channel can flip a bit too. A bit that is flipped twice is right again, so count
        # the bits that are flipped exactly once: by Eve alone, or by the channel alone.
        answers.append(eve * (1 - noise) + (1 - eve) * noise)
    return answers
