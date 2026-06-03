/* ============================================================
   model.js  —  The "AI": a multi-class Perceptron (Rosenblatt, 1958)
   ------------------------------------------------------------
   This file has ZERO knowledge of the webpage. It is pure math.
   You could copy it into any project. Everything about *drawing*
   and *buttons* lives in app.js instead.

   The idea in one line:
     For each digit we keep a list of weights (one per pixel).
     To guess, we score every digit and pick the highest.
     To learn, we nudge weights toward right answers, away from wrong.
   ============================================================ */

class Perceptron {
  /**
   * @param {number} nInputs   how many pixels (9 for a 3x3 grid)
   * @param {number} nOutputs  how many classes (10 for digits 0–9)
   * @param {number} learningRate  how big each correction step is
   */
  constructor(nInputs = 9, nOutputs = 10, learningRate = 1) {
    this.nInputs = nInputs;
    this.nOutputs = nOutputs;
    this.lr = learningRate;
    this.reset();
  }

  /** Start over knowing nothing: every weight is 0. */
  reset() {
    // weights[d] = [bias, w0, w1, ... w8]  (length nInputs + 1)
    this.weights = Array.from(
      { length: this.nOutputs },
      () => new Array(this.nInputs + 1).fill(0)
    );
  }

  /**
   * Turn the grid into numbers the math can use.
   * A lit pixel = +1, a dark pixel = -1. The leading 1 is the "bias"
   * (a weight that is always on, letting a neuron lean yes/no overall).
   * Using -1 for dark pixels matters: it lets "this pixel should be OFF"
   * carry just as much information as "this pixel should be ON".
   */
  encode(pixels) {
    console.log("encode", pixels)
    return [1, ...pixels.map((on) => (on ? 1 : -1))];
  }

  /** One neuron's opinion: multiply each input by its weight and sum. */
  score(digit, x) {
    let sum = 0;
    for (let i = 0; i < x.length; i++) sum += this.weights[digit][i] * x[i];
    return sum;
  }

  /** All ten scores for the current drawing. */
  scores(pixels) {
    const x = this.encode(pixels);
    console.log("scores ", x)
    return this.weights.map((_, d) => this.score(d, x));
  }

  /** Digits sorted most-confident first — used for the guessing loop. */
  ranking(pixels) {
    console.log('ranking>>', pixels)
    const s = this.scores(pixels);
    console.log('ranking', s)
    return [...s.keys()].sort((a, b) => s[b] - s[a]);
  }

  /** The single best guess. */
  predict(pixels) {
    return this.ranking(pixels)[0];
  }

  /**
   * THE LEARNING RULE.
   * Move the correct neuron's weights toward this pattern (+1),
   * and every neuron that guessed wrong this round away from it (-1).
   * This single line is what makes the machine improve.
   */
  learn(correctDigit, wrongDigits, pixels) {
    const x = this.encode(pixels);
    this._nudge(correctDigit, +1, x);
    for (const w of wrongDigits) this._nudge(w, -1, x);
  }

  _nudge(digit, sign, x) {
    for (let i = 0; i < x.length; i++) {
      this.weights[digit][i] += sign * this.lr * x[i];
    }
  }

  /* ---- saving / loading so training survives a refresh ---- */
  toJSON() {
    return { weights: this.weights };
  }
  loadFrom(data) {
    if (data && Array.isArray(data.weights)) this.weights = data.weights;
  }
}
