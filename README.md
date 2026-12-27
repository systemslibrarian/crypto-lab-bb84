# crypto-lab-bb84

## What It Is

Browser-based simulation of the BB84 Quantum Key Distribution protocol (Bennett & Brassard, 1984). BB84 is the first quantum key distribution protocol — Wiesner's [*Conjugate coding*](https://doi.org/10.1145/1008908.1008920) (ACM SIGACT News 15(1), 1983), which proposed unforgeable quantum banknotes rather than key exchange, is earlier quantum cryptography — and one of a family of QKD key-exchange methods (E91, B92 and others followed) whose security proofs use quantum physics rather than computational hardness assumptions, under specified device and authenticated-channel models. The main demo simulates six steps classically: photon preparation, measurement, basis sifting, QBER error estimation, SHA-256 key derivation (an illustrative stand-in for privacy amplification), and AES-256-GCM encryption. Its full intercept-resend Eve produces about 25% QBER on an ideal noiseless channel; that number is not a universal eavesdropping signature.

The main run deliberately leaves out **information reconciliation** (error correction) and shows the result. Alice and Bob each derive their own key from their own bits, and step 6 encrypts under Alice's key and decrypts under Bob's — so whenever noise or an undetected Eve flipped a retained bit, the two keys differ and AES-GCM's tag check refuses the message. At the default 256 photons and 1% noise that happens in roughly half of runs (measured over 300 simulated runs); set noise to 0% and run without Eve and the keys agree every time. That failure is the lesson: sifting plus illustrative hashing alone does not give you a shared key over a real channel. The optional post-processing experiment below lets you explore an explicitly limited repair after the main run.

## When to Use It

The animation represents individual photons. Practical decoy-state BB84 can use
weak coherent laser pulses at different intensities and photon detectors. See
[Ma et al., *Practical decoy state for quantum key distribution*, §II](https://doi.org/10.1103/PhysRevA.72.012326).

- **Understanding QKD vs. post-quantum cryptography** — QKD can make information-theoretic secrecy claims under a specified security proof, while ML-KEM/ML-DSA rely on computational assumptions; the browser simulation itself proves neither claim
- **Teaching no-cloning and measurement disturbance** — no universal perfect copier can duplicate every arbitrary unknown quantum state. This does not rule out approximate cloning, entangling interactions or storage. This lab's *intercept-resend* Eve measures in a guessed basis; a wrong guess can disturb Bob's result
- **Seeing QBER-based eavesdropper detection** — run with and without Eve to compare error rates directly
- **Comparing security models** — the built-in table contrasts RSA, ECDSA, AES-256, ML-KEM, and BB84 side by side
- **Do NOT use as a production QKD implementation** — this simulates the protocol classically using `crypto.getRandomValues`, not actual photons or quantum hardware

## Live Demo

**[systemslibrarian.github.io/crypto-lab-bb84](https://systemslibrarian.github.io/crypto-lab-bb84/)**

Run the BB84 protocol with or without an eavesdropper (Eve) and watch photons animate through the quantum channel in real time. Adjust the number of photons (64–512), channel noise rate, and QBER detection threshold with sliders. After key exchange completes, the demo automatically encrypts a user-supplied message with AES-256-GCM under Alice's derived key and attempts to decrypt it under Bob's — a round trip that only succeeds when the two keys really are identical.

Alice and Bob sample sifted positions uniformly without replacement for the error check. They keep the unselected positions in their original order. When no bits are sacrificed for comparison, the observed error rate is undefined. The lesson stops before key derivation. With a nonempty sample, the displayed QBER is the fraction of compared bits that differ.

The retained-key length varies with the sampled bases; 16–128 retained bits is the expectation across the 64–512-photon settings, not a hard range. The SHA-256 output is 256 bits wide and has at most the smaller of 256 and the actual retained-bit count in entropy, potentially less given Eve's information. Hashing does not create secrecy. This step is illustrative key derivation, not proven QKD privacy amplification: the lab does not estimate conditional min-entropy or choose an extractor output length from a finite-key security bound. See [Renner and König, *Universally composable privacy amplification against quantum adversaries*](https://arxiv.org/abs/quant-ph/0403133).

To make the protocol's mechanics legible rather than decorative, the demo also shows:

1. **A polarization decoder** next to the channel that maps each photon's line angle to its (basis, bit) — and you can click any landed photon to freeze and read exactly what Alice encoded on it (e.g. "bit 1, ⊕ basis, 90°").
2. **A live per-photon sifting table** — Alice's bit, Alice's basis, Bob's independently-chosen basis, and the KEEP/DISCARD outcome — highlighting each column as its photon lands, so the ~50% survival rate reads as a coin-flip consequence rather than a magic number.
3. **Inline Eve annotations**: on an Eve run, each wrong-basis interception is captioned at the moment it happens ("Eve guessed ⊗, Alice used ⊕ → rotated"), and a running tally ties those interceptions to the QBER climbing toward ~25%.
4. **A per-step caption** above the channel that narrates the step in progress in plain language, and **a minimap** of every photon's outcome (kept / discarded / errored) so the sampled detail views reconcile with the aggregate counters.
5. **A key-derivation visual** comparing the retained-bit count with the 256-bit SHA-256 output width, while stating the entropy upper bound and the absence of a privacy-amplification security analysis.

Below them, the [Challenge](#challenge-how-many-bits-will-differ) asks for a Python program that predicts the error rate of six key exchanges.

Two optional experiments below the main panels extend the lesson without changing the six-step run:

1. **Public post-processing:** after an accepted run, Alice announces a three-bit Hamming syndrome per seven retained bits. Bob corrects at most one error in each block. An independent public random linear 16-bit tag checks agreement (a mismatched string has tag-collision probability `2^-16`), and a second independent public Toeplitz seed extracts only a length allowed by an **assumed** pre-disclosure lower bound on `H_min(Alice's retained bits | Eve)`. The display subtracts every syndrome and tag bit and a `ceil(2 log2(1/ε))` margin, with `ε = 1/16`; a negative budget becomes zero. The assumed bound starts at zero because the simulation cannot derive it from QBER. More than one error per block can miscorrect, the tag can collide, and this is **not** a finite-key proof. No extracted output is promoted to the AES-256 message step.
2. **Message ordering:** compare Bob confirming receipt before Alice reveals bases with a deliberately flawed schedule revealing bases first. Under the shown attack model (Eve can delay and store qubits, read bases, then forward), exhaustive enumeration of the ideal four-state intercept-resend model yields 0% induced QBER and complete sifted-bit knowledge for Eve in the flawed schedule. In the receipt-first schedule the simple full intercept-resend Eve knows half the positions with certainty, guesses correctly on 75%, and causes 25% QBER. This is a classical attack-model exercise, not an assertion that correct ordering alone proves BB84 secure.

The post-processing model illustrates Renner and König, [*Universally composable privacy amplification against quantum adversaries*](https://arxiv.org/abs/quant-ph/0403133) (TCC 2005), where a public two-universal hash is analyzed with quantum side information. For a fuller extractor exercise, see [Quantum Entropy](https://systemslibrarian.github.io/crypto-lab-quantum-entropy/). The ordering exercise follows Vidick and Wehner, [*Introduction to Quantum Cryptography*](https://doi.org/10.1017/9781009026208) (2023), §8.1.2.

## Challenge: How Many Bits Will Differ?

The [Challenge panel](https://systemslibrarian.github.io/crypto-lab-bb84/#challenge) lets students write and run Python in the page. It has one exercise, at advanced level.

| The program receives | It must return |
| --- | --- |
| a threshold and six key exchanges, each with the share of the photons that Eve intercepts and the noise of the channel | a list of six numbers from 0 to 1: the error rate (QBER) that Alice and Bob measure in each run |

A game is won only when all answers agree with the lab. The lab computes no outcome before it has the answers. It then sends 40,000 photons in each run with the same protocol code as the exhibits, and Alice and Bob compare every bit that they kept. A prediction is right when it is at most 0.02 from the measured rate and leads to the same decision, abort or go on.

| Program | Predicted wins | Why |
| --- | --- | --- |
| The worked solution | every game | Eve picks the wrong basis half of the time, and then Bob's bit is wrong half of the time. Two flips cancel, so the noise is combined with this and not added. |
| The starter, which answers 0 for every run | none | In every game at least two runs end with an abort. |
| A program that uses half of Eve's share, and not a quarter | none | Every game has a run with much interception, where this is far too high. |
| The best guess from the threshold alone | less than 1 in 1,000 | At least two runs abort and at least two do not, and every rate has to be close. |

The page counts wins over 10 to 20 fresh games and shows the success rate with a 95% interval. An exception, a wrong return type or a timeout stops the run as an error and is never counted as a win. A right formula does not lose by bad luck: 0.02 is six standard deviations of the measured rate.

The rules of the game are in `src/challenge/error-rate.ts`. Python runs in the browser with Pyodide, which is served from this site and is loaded only after the first run.

**Python kit.** The panel links to `bb84-python-kit.zip`, which plays the same game on your own computer. It needs Python 3.10 or newer and nothing else. Its source is in [`python/`](python/), with its own [README](python/README.md).

## What Can Go Wrong

- **Unauthenticated classical channel:** BB84 needs an authenticated public channel for basis reconciliation; without authentication an active attacker can mount a man-in-the-middle on the sifting step.
- **Channel noise vs. eavesdropping:** real QBER mixes natural noise with any eavesdropping, so the detection threshold trades false alarms against missed detection.
- **Hardware side channels:** real photon sources leak — multi-photon pulses enable photon-number-splitting attacks, and detector-blinding attacks have broken deployed QKD links.
- **Classical post-processing still matters:** error correction and privacy amplification must be done correctly, or the final key is not secret even when the QBER looks fine. The main run hashes unreconciled bits and has no finite-key privacy-amplification proof. The optional small-code exercise assumes its entropy bound instead of estimating one, and its extracted bits are never used for the AES message. Retained-bit disagreement in the main run can leave Alice and Bob with different AES keys.
- **Early basis announcement:** if the protocol lets an attacker delay quantum delivery until after Alice reveals her bases, a quantum-memory Eve in this model learns the sifted bits without inducing QBER. The optional timeline compares that flaw with receipt-first ordering; authentication and timing assumptions still matter.
- **This is a classical simulation:** it models the protocol with a CSPRNG, not real quantum states, so it cannot provide the physical security guarantees of true QKD hardware.

## Real-World Usage

- Commercial QKD systems are sold by vendors such as ID Quantique and Toshiba for point-to-point fiber links.
- Metropolitan QKD testbed networks have been deployed to connect data centers and government sites.
- Satellite QKD has been demonstrated, most notably by China's Micius satellite for long-distance key distribution.
- QKD is positioned as a niche complement to — not a replacement for — post-quantum cryptography, since it requires dedicated hardware and an authenticated channel.

## How to Run Locally

```bash
git clone https://github.com/systemslibrarian/crypto-lab-bb84
cd crypto-lab-bb84
npm install
npm run dev      # start the dev server
npm test         # run the Python kit, Challenge, protocol + crypto unit tests
npm run build    # type-check and produce a production build
```

The Challenge adds:

- 11 unit tests: scenarios worked out by hand and run with the lab's own code, the win and lose check, fresh scenarios, and every refused answer.
- 15 tests of the Python kit, which run with `npm test` and need only Python 3.10 or newer.
- 13 browser tests that run real Python in the page, with an axe check of the finished panel at three widths.
- `npm run test:challenge-mutations`, which makes 5 deliberate mistakes in the rules, one at a time, and requires a named test to fail for each. The record is `mutation-evidence-challenge.json`.


---

*Part of the [Crypto Lab](https://crypto-lab.systemslibrarian.dev/) suite.*

*"So whether you eat or drink or whatever you do, do it all for the glory of God." — 1 Corinthians 10:31*

## Further reading

<!-- BEGIN GENERATED FURTHER READING -->

The research papers and specifications behind this lab: where each construction comes from, the attacks and analyses that test it, and the standards it follows. Each note says what that source adds to this lab.

- **BB84 journal edition.** Charles H. Bennett, Gilles Brassard. Quantum cryptography: Public key distribution and coin tossing. Theoretical Computer Science 560, 2014, pp. 7-11. [doi:10.1016/j.tcs.2014.05.025](https://doi.org/10.1016/j.tcs.2014.05.025). The 2014 journal edition of Bennett and Brassard’s paper. This DOI identifies that edition, rather than the 1984 conference publication.
- **Intercept-resend attacks on BB84.** Marcos Curty, Norbert Lütkenhaus. Intercept-resend attacks in the Bennett-Brassard 1984 quantum-key-distribution protocol with weak coherent pulses. Physical Review A 71, 062301, 2005. [doi:10.1103/PhysRevA.71.062301](https://doi.org/10.1103/PhysRevA.71.062301). Studies intercept-resend attacks, the attack this lab’s Eve runs, against BB84 sent with weak laser pulses, and uses them to bound the error rate and signal loss that any future security proof or protocol could tolerate.
- **Entanglement-based QKD comparison.** Artur K. Ekert. Quantum cryptography based on Bell’s theorem. Physical Review Letters 67, pp. 661–663, 1991. [doi:10.1103/PhysRevLett.67.661](https://doi.org/10.1103/PhysRevLett.67.661). Ekert’s original entanglement-based QKD construction is a comparison to BB84’s prepare-and-measure design. It is a different protocol, not a proof of this simulator’s implementation.
- **Two-state QKD comparison.** Charles H. Bennett. Quantum cryptography using any two nonorthogonal states. Physical Review Letters 68, pp. 3121–3124, 1992. [doi:10.1103/PhysRevLett.68.3121](https://doi.org/10.1103/PhysRevLett.68.3121). The original B92 construction is the two-state QKD comparison named in the lab’s protocol-family context. It is distinct from BB84’s four-state preparation and sifting.
- **BB84 security-proof model.** Peter W. Shor, John Preskill. Simple Proof of Security of the BB84 Quantum Key Distribution Protocol. Physical Review Letters 85, pp. 441–444, 2000. [doi:10.1103/PhysRevLett.85.441](https://doi.org/10.1103/PhysRevLett.85.441). A primary security proof for BB84 under its stated authenticated-channel and postprocessing model. The simulator’s illustrative SHA-256 derivation does not implement or inherit the complete proof’s postprocessing guarantees.
- **Privacy amplification.** Charles H. Bennett, Gilles Brassard, Claude Crépeau, Ueli M. Maurer. Generalized privacy amplification. IEEE Transactions on Information Theory 41(6), pp. 1915–1923, 1995. [doi:10.1109/18.476316](https://doi.org/10.1109/18.476316). Shows how two parties distil a secret key, over a public channel, from shared bits that an eavesdropper partly knows: the step that this lab’s SHA-256 derivation only stands in for and that the optional post-processing experiment illustrates with a public Toeplitz seed.
- **Photon-number-splitting attack.** Norbert Lütkenhaus, Mika Jahma. Quantum key distribution with realistic states: photon-number statistics in the photon-number splitting attack. New Journal of Physics 4, 44, 2002. [doi:10.1088/1367-2630/4/1/344](https://doi.org/10.1088/1367-2630/4/1/344). Names the photon-number-splitting attack on weak laser pulses as an eavesdropper’s most powerful tool against practical BB84, and shows that, in the relevant parameter regime, the attack can be extended to preserve the Poissonian photon-number distribution that the source and a lossy channel would produce. This lab’s animation sends ideal single photons, so it does not show this attack.
- **Detector-blinding attack.** Lars Lydersen, Carlos Wiechers, Christoffer Wittmann, Dominique Elser, Johannes Skaar, Vadim Makarov. Thermal blinding of gated detectors in quantum cryptography. Optics Express 18(26), 27938, 2010. [doi:10.1364/OE.18.027938](https://doi.org/10.1364/OE.18.027938). Blinds the photodiode detectors of a commercial QKD system by heating them with bright light and then triggers them at will, the kind of implementation attack that can read the key without raising the QBER this lab uses to detect Eve.

<!-- END GENERATED FURTHER READING -->

## Related demos

<!-- BEGIN GENERATED RELATED DEMOS -->

- [E91](https://systemslibrarian.github.io/crypto-lab-e91/)
- [Quantum Entropy](https://systemslibrarian.github.io/crypto-lab-quantum-entropy/)
- [Shor](https://systemslibrarian.github.io/crypto-lab-shor/)
- [Key Exchange](https://systemslibrarian.github.io/crypto-lab-key-exchange/)
- [Kyber Vault](https://systemslibrarian.github.io/crypto-lab-kyber-vault/)

<!-- END GENERATED RELATED DEMOS -->

The page and these two lists share `src/reading.json` and `src/related.json`. Run `npm run reading:write` in the application directory after editing either; the build runs `npm run reading:check`. [The verification record](docs/doi-verification.json) records bibliographic metadata and editions. Existing cryptographic code and dated research claims are unchanged.
