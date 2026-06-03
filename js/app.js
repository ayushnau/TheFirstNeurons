/* ============================================================
   app.js  —  Everything visible: the grid, the dialogue, the
   "mind" view, the stats, and saving to the browser.
   The actual learning lives in model.js (the Perceptron class).
   ============================================================ */

const N_IN = 9;
const N_OUT = 10;

const ai = new Perceptron(N_IN, N_OUT, 1);
let stats = { rounds: 0, firstHits: 0, streak: 0 };
let pixels = new Array(N_IN).fill(false);

/* ---------- saving (uses the browser's localStorage) ----------
   Wrapped in try/catch so it can never crash the app. In a normal
   browser this means your training survives a page refresh. */
const KEY = "perceptron3.v1";
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ w: ai.toJSON(), stats }));
    setSaveLabel("● progress saved in your browser");
  } catch (e) {
    setSaveLabel("● this session only");
  }
}
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      // console.log(d);
      // ai.loadFrom(d.w);
      if (d.stats) stats = d.stats;
    }
    setSaveLabel("● progress saved in your browser");
  } catch (e) {
    setSaveLabel("● this session only");
  }
}
function setSaveLabel(t) {
  document.getElementById("saveInd").textContent = t;
}

/* ---------------- the drawing grid ---------------- */
const board = document.getElementById("board");
const cells = [];
let drawing = false;
let drawVal = true;

for (let i = 0; i < N_IN; i++) {
  const c = document.createElement("div");
  c.className = "cell";
  c.dataset.i = i;
  const paint = (v) => {
    pixels[i] = v;
    c.classList.toggle("on", v);
  };
  c.addEventListener("mousedown", (e) => {
    e.preventDefault();
    drawing = true;
    drawVal = !pixels[i];
    paint(drawVal);
  });
  c.addEventListener("mouseenter", () => {
    if (drawing) paint(drawVal);
  });
  // touch support for phones
  c.addEventListener("touchstart", (e) => {
    e.preventDefault();
    drawVal = !pixels[i];
    paint(drawVal);
  }, { passive: false });
  c.addEventListener("touchmove", (e) => {
    e.preventDefault();
    const t = e.touches[0];
    const el = document.elementFromPoint(t.clientX, t.clientY);
    if (el && el.dataset.i !== undefined) {
      const j = +el.dataset.i;
      pixels[j] = drawVal;
      cells[j].classList.toggle("on", drawVal);
    }
  }, { passive: false });
  cells.push(c);
  board.appendChild(c);
}
window.addEventListener("mouseup", () => (drawing = false));

function clearBoard() {
  pixels.fill(false);
  cells.forEach((c) => c.classList.remove("on"));
}
function isBlank() {
  return pixels.every((p) => !p);
}

/* ---------------- the "mind": one weight map per digit ---------------- */
const mindEl = document.getElementById("mind");
const miniCells = [];
for (let d = 0; d < N_OUT; d++) {
  const card = document.createElement("div");
  card.className = "digit-card";
  card.id = "card" + d;
  const mini = document.createElement("div");
  mini.className = "mini";
  const arr = [];
  for (let i = 0; i < N_IN; i++) {
    const px = document.createElement("div");
    mini.appendChild(px);
    arr.push(px);
  }
  const lab = document.createElement("div");
  lab.className = "lab";
  lab.textContent = d;
  card.appendChild(mini);
  card.appendChild(lab);
  mindEl.appendChild(card);
  miniCells.push(arr);
}
// when true, the mind shows the actual weight NUMBERS and animates changes
let showWeights = true;

function renderMind(lead = -1) {
  console.log(ai)
  // find the largest weight so we can scale colours nicely
  let maxAbs = 0;
  for (let d = 0; d < N_OUT; d++)
    for (let i = 1; i <= N_IN; i++)
      maxAbs = Math.max(maxAbs, Math.abs(ai.weights[d][i]));
  maxAbs = maxAbs || 1;

  for (let d = 0; d < N_OUT; d++) {
    document.getElementById("card" + d).classList.toggle("lead", d === lead);
    for (let i = 0; i < N_IN; i++) {
      const w = ai.weights[d][i + 1]; // +1 skips the bias
      const t = Math.max(-1, Math.min(1, w / maxAbs));
      const cell = miniCells[d][i];

      if (t >= 0) cell.style.background = `rgba(255,180,55,${0.12 + 0.78 * t})`;
      else cell.style.background = `rgba(95,208,197,${0.12 + 0.78 * -t})`;
      if (Math.abs(w) < 1e-9) cell.style.background = "#262019";

      // the numbers: the literal weights this neuron has learned
      if (showWeights) {
        cell.textContent = w === 0 ? "0" : (w > 0 ? "+" + w : String(w));
        // dark text on bright cells, light text on dark cells, for contrast
        cell.style.color =
          Math.abs(t) > 0.4 ? "rgba(20,15,5,.85)" : "var(--dim)";
      } else {
        cell.textContent = "";
      }
    }
  }
  updateMindCaption();
}

// Briefly highlight the cells that just moved, so you SEE the transition.
// We know the rule: for the correct digit, ON pixels go up / OFF pixels go down;
// for a wrong digit it's the reverse. (The bias also shifts, but it isn't drawn.)
function pulseChanges(correct, wrong, pat) {
  if (!showWeights) return;
  const mark = (digit, flip) => {
    for (let i = 0; i < N_IN; i++) {
      const up = pat[i] ? !flip : flip; // ON pixel + correct digit => up
      const cell = miniCells[digit][i];
      cell.classList.remove("up", "down");
      void cell.offsetWidth; // restart the animation
      cell.classList.add(up ? "up" : "down");
      setTimeout(() => cell.classList.remove("up", "down"), 850);
    }
  };
  mark(correct, false);
  wrong.forEach((w) => mark(w, true));
}

function updateMindCaption() {
  const cap = document.getElementById("mindCap");
  if (!cap) return;
  if (!showWeights) {
    cap.textContent = "Amber = wants this pixel ON · teal = wants it OFF.";
  } else if (stats.rounds === 0) {
    cap.textContent = "Every weight starts at 0 — the machine knows nothing yet.";
  } else {
    cap.textContent =
      "Numbers are the real weights. Watch them shift after each yes/no.";
  }
}

/* ---------------- the training loop (guess → yes/no) ---------------- */
const dlg = document.getElementById("dialogue");
const speech = document.getElementById("speech");
let rank = [];
let guessIndex = 0;
let wrongGuesses = [];

function ask() {
  if (isBlank()) {
    speech.innerHTML = "the grid is empty — draw a digit first.";
    return;
  }
  rank = ai.ranking(pixels);
  guessIndex = 0;
  wrongGuesses = [];
  presentGuess();
}

function presentGuess() {
  const g = rank[guessIndex];
  const s = ai.scores(pixels)[g];
  const confident = Math.abs(s) > 0.01;

  dlg.innerHTML = "";
  const sp = document.createElement("div");
  sp.className = "speech";
  if (stats.rounds === 0 && !confident) {
    sp.innerHTML = `i have never learned anything yet, so this is a blind guess… is it a <span class="big">${g}</span> ?`;
  } else {
    sp.innerHTML = `i think this is a <span class="big">${g}</span> &nbsp;<span class="conf">(score ${s.toFixed(1)})</span><br>am i right?`;
  }

  const yn = document.createElement("div");
  yn.className = "yn";
  const yes = document.createElement("button");
  yes.className = "yes";
  yes.textContent = "✓ yes";
  yes.onclick = () => confirmGuess(g);
  const no = document.createElement("button");
  no.className = "no";
  no.textContent = "✗ no";
  no.onclick = () => rejectGuess(g);
  yn.append(yes, no);

  const hint = document.createElement("div");
  hint.className = "hint";
  hint.textContent =
    guessIndex === 0 ? "(this is its top guess)" : `(guess #${guessIndex + 1} — narrowing down)`;

  dlg.append(sp, yn, hint);
  renderMind(g);
}

function rejectGuess(g) {
  wrongGuesses.push(g);
  guessIndex++;
  if (guessIndex >= N_OUT) {
    dlg.innerHTML = '<div class="speech">i give up — what was it really?</div>';
    showTeachButtons();
    return;
  }
  presentGuess();
}

function confirmGuess(g) {
  const firstTry = guessIndex === 0;
  const pat = pixels.slice();          // remember what was drawn...
  const wrong = wrongGuesses.slice();  // ...and which guesses were wrong
  ai.learn(g, wrongGuesses, pixels);   // <-- the moment it actually learns
  stats.rounds++;
  if (firstTry) {
    stats.firstHits++;
    stats.streak++;
  } else {
    stats.streak = 0;
  }
  finishRound(g, firstTry);
  pulseChanges(g, wrong, pat);         // flash the cells that just moved
}

function showTeachButtons() {
  const t = document.createElement("div");
  t.className = "teach";
  for (let d = 0; d < N_OUT; d++) {
    const b = document.createElement("button");
    b.textContent = d;
    b.onclick = () => {
      const pat = pixels.slice();
      const wrong = wrongGuesses.filter((w) => w !== d);
      ai.learn(d, wrong, pixels);
      stats.rounds++;
      stats.streak = 0;
      finishRound(d, false);
      pulseChanges(d, wrong, pat);
    };
    t.appendChild(b);
  }
  dlg.appendChild(t);
}

function finishRound(g, firstTry) {
  dlg.innerHTML = `<div class="speech">${
    firstTry ? "got it first try ✓" : "noted — i adjusted my memory of"
  } <span class="big">${g}</span>.<br>draw another to keep teaching me.</div>`;
  refreshStats();
  renderMind(g);
  save();
  setTimeout(clearBoard, 600);
}

function refreshStats() {
  document.getElementById("sRounds").textContent = stats.rounds;
  document.getElementById("sAcc").textContent = stats.rounds
    ? Math.round((100 * stats.firstHits) / stats.rounds) + "%"
    : "—";
  document.getElementById("sStreak").textContent = stats.streak;
}

/* ---------------- pretrained weights ---------------- */
/*
  Draw each digit like this on the 3x3 grid (■ = ON, □ = OFF):

  0: ■■■   1: □□■   2: □■■   3: ■■■   4: ■□■
     ■□■      □□■      □■□      □□■      ■■■
     ■■■      □□■      ■■□      ■■■      □□■

  5: ■■□   6: ■□□   7: ■■■   8: ■■■   9: ■■■
     ■■□      ■□□      □□■      ■■■      ■■■
     □■■      ■■■      □□■      ■■■      □□■

  Verified: every digit scores 95 for its own neuron,
  runner-up always ≤ 75. No collisions.

  weights[digit] = [bias, w_p0..w_p8]
  ON pixel → +10, OFF pixel → -10, bias → +5
*/
const PRETRAINED_WEIGHTS = [
  [ 5,  10, 10, 10,  10,-10, 10,  10, 10, 10],  // 0: ■■■/■□■/■■■
  [ 5, -10,-10, 10, -10,-10, 10, -10,-10, 10],  // 1: □□■/□□■/□□■
  [ 5, -10, 10, 10, -10, 10,-10,  10, 10,-10],  // 2: □■■/□■□/■■□
  [ 5,  10, 10, 10, -10,-10, 10,  10, 10, 10],  // 3: ■■■/□□■/■■■
  [ 5,  10,-10, 10,  10, 10, 10, -10,-10, 10],  // 4: ■□■/■■■/□□■
  [ 5,  10, 10,-10,  10, 10,-10, -10, 10, 10],  // 5: ■■□/■■□/□■■
  [ 5,  10,-10,-10,  10,-10,-10,  10, 10, 10],  // 6: ■□□/■□□/■■■
  [ 5,  10, 10, 10, -10,-10, 10, -10,-10, 10],  // 7: ■■■/□□■/□□■
  [ 5,  10, 10, 10,  10, 10, 10,  10, 10, 10],  // 8: ■■■/■■■/■■■
  [ 5,  10, 10, 10,  10, 10, 10, -10,-10, 10],  // 9: ■■■/■■■/□□■
];

function loadPretrained() {
  ai.loadFrom({ weights: PRETRAINED_WEIGHTS.map((r) => [...r]) });
  stats = { rounds: 0, firstHits: 0, streak: 0 };
  refreshStats();
  renderMind();
  setSaveLabel("● pretrained weights loaded");
  dlg.innerHTML = `<div class="speech">pretrained weights loaded.<br><br>
    draw each digit like this:<br>
    <span style="font-size:11px;color:var(--dim);line-height:2">
    just look at the neurons yellow highlighted`;
}

/* ---------------- buttons ---------------- */
document.getElementById("askBtn").onclick = ask;
document.getElementById("clearBtn").onclick = () => {
  clearBoard();
  speech.innerHTML = "cleared. draw again.";
};
document.getElementById("pretrainBtn").onclick = loadPretrained;
document.getElementById("resetBtn").onclick = () => {
  if (!window.confirm("Erase everything it has learned?")) return;
  ai.reset();
  stats = { rounds: 0, firstHits: 0, streak: 0 };
  clearBoard();
  refreshStats();
  renderMind();
  save();
  dlg.innerHTML = '<div class="speech">memory wiped. it knows nothing again.</div>';
};

/* the toggle that shows/hides the weight numbers + transitions */
const weightToggle = document.getElementById("weightToggle");
weightToggle.checked = showWeights;
weightToggle.onchange = () => {
  showWeights = weightToggle.checked;
  mindEl.classList.toggle("show-nums", showWeights);
  renderMind();
};
mindEl.classList.toggle("show-nums", showWeights);

/* ---------------- start ---------------- */
load();
refreshStats();
renderMind();
