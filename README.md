# perceptron

A hands-on rebuild of the first machine that could learn to see.

---

## Architecture

- **10 neurons** — one per digit (0–9)
- **10 weights per neuron** — 1 bias + 9 pixel opinions
- **Total memory** — 100 numbers. That is the entire brain.

```
neuron[digit][0]    → bias (default lean before seeing any pixels)
neuron[digit][1–9]  → opinion on each of the 9 pixels
```

---

## Inference

Input: 9 pixels (ON = +1, OFF = −1) + 1 bias dummy (always = 1)

```
score = (1 × w0) + (p0 × w1) + (p1 × w2) + ... + (p8 × w9)
```

Run this for all 10 neurons. Highest score = the guess.

---

## Why 9 pixels is not enough

Each pixel is ON or OFF → 2 choices × 9 pixels = **2⁹ = 512 possible drawings.**

For 10 digits to never collide, each needs a unique region in those 512 slots.
Real digits share pixel patterns (1 and 7 look similar, 0 and 8 look similar).
Collisions are mathematically unavoidable at this resolution.

| Grid | Pixels | Combinations |
|------|--------|-------------|
| 3×3  | 9      | 512 ← this project |
| 4×4  | 16     | 65,536 |
| 28×28 | 784   | 2^784 (MNIST standard) |

**The 3×3 limit is intentional** — you feel the collision, you understand why scale matters.
