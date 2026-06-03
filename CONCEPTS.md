# Perceptron — Concepts for Revision

Everything learned while building this app. Simple. No fluff.

---

## 1. What this app is

A **Perceptron** (Rosenblatt, 1958) — literally one of the first machines that could learn.
You draw a digit. It guesses. You say yes/no. It adjusts. That is the complete training loop.

---

## 2. The structure

```
9 pixels (inputs)  →  10 neurons (one per digit)  →  pick highest score = guess
```

- **9 inputs** — each pixel is ON (+1) or OFF (-1)
- **10 neurons** — neuron 0 asks "is this a 0?", neuron 7 asks "is this a 7?" etc.
- **100 numbers total** — 10 neurons × 10 weights each. That is the entire brain.

---

## 3. What a neuron is

Not mysterious. Just a formula:

```
score = (1 × w0) + (p0 × w1) + (p1 × w2) + ... + (p8 × w9)
```

Multiply each pixel by the neuron's opinion of that pixel. Sum it all up. That is the score.

The neuron with the **highest score** is the guess.

---

## 4. The weights array

Each neuron stores 10 numbers:

```
neuron[7] = [ w0,  w1,  w2,  w3,  w4,  w5,  w6,  w7,  w8,  w9 ]
              ^     ^--------------------------------------------^
            bias        opinion on each of the 9 pixels
```

- `w0` = **bias** — the neuron's default lean before seeing any pixels
- `w1–w9` = opinion on each pixel (positive = expects it ON, negative = expects it OFF)

---

## 5. The bias (w0)

The `1` in `encode()` is a dummy pixel that is always ON:

```js
encode(pixels) {
  return [1, ...pixels.map(on => on ? 1 : -1)];
}
```

The `1` is just a trick so bias fits the same dot product formula.
`w0` accumulates the neuron's **overall history** — how often it was right or wrong across all rounds, regardless of specific pixels.

---

## 6. What kind of multiplication

**Dot product** (vector × vector → single number):

```
score = W · X

W = [w0, w1, ..., w9]   ← weight vector
X = [1,  p0, ..., p8]   ← input vector
```

For ALL 10 neurons at once it becomes **matrix × vector**:

```
W (10×10 matrix)  ·  X (10×1 vector)  =  scores (10×1 vector)
```

One matrix multiply → all 10 scores at once. This is the same operation GPT runs billions of times — just much bigger matrices.

---

## 7. The learning rule

When you say **YES** to digit `g`:

```
weights[g][i]     += +1 × pixel[i]   (push correct neuron toward this pattern)
weights[wrong][i] += -1 × pixel[i]   (push wrong neurons away from this pattern)
```

The bias (`w0`) gets nudged every round by `±1 × 1`.
After many rounds, bias reflects the overall track record of each digit.

```js
_nudge(digit, sign, x) {
  for (let i = 0; i < x.length; i++)
    this.weights[digit][i] += sign * lr * x[i];
}
```

---

## 8. Why 9 pixels is not enough

Each pixel is ON or OFF = 2 choices per pixel:

```
2^9 = 512 possible drawings
```

For 10 digits to never collide, each needs a unique region in 512 slots.
But real digits share pixel patterns — 1 and 7, 0 and 8 will always look similar at 3×3.

| Grid  | Pixels | Combinations  |
|-------|--------|---------------|
| 3×3   | 9      | 512 ← this app|
| 4×4   | 16     | 65,536        |
| 28×28 | 784    | 2^784 (MNIST) |

**The 3×3 limit is intentional.** You feel the collision. That's the lesson.

---

## 9. Scale vs Depth

Two separate ways to grow a neural network:

### Scale = wider (more neurons per layer)

```
More inputs    →  finer eyesight (9 px vs 784 px)
More neurons   →  more capacity to store patterns
```

Still ONE layer. One direct jump from pixels to answer.

### Depth = more layers stacked

```
pixels → [edges] → [shapes] → [digits] → answer
```

Each layer uses the previous layer's output as its input.
Layer 1 learns edges. Layer 2 learns shapes from edges. Layer 3 learns digits from shapes.

**Why depth works:**
Between each layer there is an activation function (ReLU — just sets negatives to 0).
Without it, stacking layers collapses back into one layer mathematically — pointless.
ReLU is what gives each new layer genuinely new learning capacity.

### This app vs deep networks

| This app              | Deep network           |
|-----------------------|------------------------|
| 1 layer               | Many layers            |
| No activation         | ReLU between layers    |
| 100 numbers           | Millions / billions    |
| Online yes/no training| Batch gradient descent |
| Linear boundary       | Curved, complex boundary|

**The core operation is identical:** multiply weights by inputs, sum up = dot product.
The difference is just depth and scale.

---

## 10. The app flow (end to end)

```
1. load()           restore weights from localStorage
2. User draws       pixels[] array gets updated (true/false)
3. ask()            ai.ranking(pixels) → sorted list of guesses
4. presentGuess()   shows top guess with yes/no buttons
5a. YES → confirmGuess()
      ai.learn(correct, wrongGuesses, pixels)   ← THE LEARNING MOMENT
      save() → localStorage
5b. NO  → rejectGuess()
      push to wrongGuesses, show next guess
      if all 10 exhausted → showTeachButtons() → user picks directly
6. finishRound()    refreshStats(), renderMind(), clearBoard()
```

---

## 11. The original vs this app

What you built IS the original. Rosenblatt's 1958 machine worked exactly like this.

Differences from modern AI:

| Original / This app          | Modern AI (GPT etc.)          |
|------------------------------|-------------------------------|
| 9 pixel inputs               | Millions of inputs            |
| 1 layer                      | Dozens to hundreds of layers  |
| Interactive yes/no training  | Massive labeled dataset       |
| Online learning (one at a time) | Batch gradient descent     |
| Linear decision boundary     | Curved, compositional         |
| Fails on 3×3 (too small)     | Generalises across variations |

The math inside every neuron is the same. Scale and depth is everything.

---

## 12. Models at a glance — neurons, layers, parameters

> MoE = Mixture of Experts: only a fraction of neurons activate per token (more efficient).
> "Active params" = what actually runs per forward pass in MoE models.

| Model (year) | Neurons per layer (approx) | Layers | Weights per neuron (≈ width) | Parameters |
|---|---|---|---|---|
| **Our app** | 10 | 1 | 10 | 100 |
| **MNIST MLP** (classic) | ~512 → 128 → 10 | 3 | ~720 avg | ~470K |
| **GPT-2 XL** (2019) | ~1,600 | 48 | 1,600 | 1.5B (dense) |
| **GPT-3** (2020) | ~12,288 | 96 | 12,288 | 175B (dense) |
| **GPT-4** (2023, est.) | not disclosed | ~120? | ~12,288+ | ~1.8T (unconfirmed) |
| **Llama 3.1 405B** (2024) | ~16,384 | 126 | 16,384 | 405B (dense) |
| **DeepSeek-V3 / R1** (2025) | MoE: 1 shared + 256 routed experts | 61 | 7,168 | 671B total / **37B active** |
| **Llama 4 Maverick** (2025) | MoE: 128 experts | — | ~5,120 | 400B total / **17B active** |
| **Llama 4 Behemoth** (2025, preview) | MoE: 16 experts | — | — | ~2T total / **288B active** |
| **Mistral 3 Large** (2025) | MoE | — | — | 675B total / **41B active** |
| **GPT-5 series** (2025–26) | not disclosed | not disclosed | not disclosed | not disclosed |
| **Claude Opus 4.x** (2025–26) | not disclosed | not disclosed | not disclosed | not disclosed |
| **Gemini 3** (2025–26) | not disclosed | not disclosed | not disclosed | not disclosed |

### Key jumps

```
Our app  →  MNIST        eyes:    9 pixels  →  784 pixels
MNIST    →  GPT-2        depth:   3 layers  →  48 layers
GPT-2    →  GPT-3        width:   1,600     →  12,288 neurons/layer
GPT-3    →  GPT-4        both wider + deeper + unknown tricks
GPT-3+   →  DeepSeek     switch:  dense     →  MoE (only 37B fire at once)
```

### Dense vs MoE

- **Dense** — every neuron runs on every token. Honest but expensive.
- **MoE** — thousands of "expert" neuron groups exist, but only a few activate per token. Same quality, fraction of the compute cost. Most frontier models from 2024 onward use this.
