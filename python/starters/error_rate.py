def predict(scenario) -> list[float]:
    info = scenario.info()
    print("Alice and Bob abort when the error rate is", info["threshold"], "or more.")

    answers = []
    for number, run in enumerate(info["runs"], 1):
        share = run["eve_share"]  # the part of the photons that Eve intercepts, from 0 to 1
        noise = run["noise"]      # the chance that the channel flips a bit of Bob
        print("run", number, "- Eve intercepts", share, "- noise", noise)
        # TODO: which part of the bits that Alice and Bob keep will be different?
        # For now this says that no bit is ever wrong.
        answers.append(0.0)

    return answers  # one error rate for each run, in the same order
