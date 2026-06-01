const ROWS = 10;
const COLS = 10;
const GEM_TYPES = 6;
// Types 0–5 map to assets/tiles: red, yellow, green, blue, brown, orange
const GEM_TILE_NAMES = ["red", "yellow", "green", "blue", "brown", "orange"];
const BASE_SCORE = 10;

const LEVELS = [
  { id: "easy", name: "Kiwi Beginner", moves: 30, targetScore: 2000 },
  { id: "medium", name: "Silver Fern Challenge", moves: 25, targetScore: 3500 },
  { id: "hard", name: "Aotearoa Master", moves: 20, targetScore: 5000 },
];

const boardEl = document.getElementById("board");
const boardWrapEl = document.getElementById("boardWrap");
const boardFxEl = document.getElementById("boardFx");
const scoreEl = document.getElementById("score");
const targetScoreEl = document.getElementById("targetScore");
const movesEl = document.getElementById("moves");
const levelNameEl = document.getElementById("levelName");
const messageEl = document.getElementById("message");
const actionBtn = document.getElementById("actionBtn");
const gameEl = document.querySelector(".game");
const gameResultEl = document.getElementById("gameResult");
const gameResultFxEl = document.getElementById("gameResultFx");
let fireworksIntervalId = null;
let bombIntervalId = null;
const gameResultIconEl = document.getElementById("gameResultIcon");
const gameResultLabelEl = document.getElementById("gameResultLabel");
const gameResultTitleEl = document.getElementById("gameResultTitle");
const gameResultDetailEl = document.getElementById("gameResultDetail");

let grid = [];
let score = 0;
let movesLeft = LEVELS[0].moves;
let currentLevelIndex = 0;
let gamePhase = "idle";
let dragStart = null;
let isAnimating = false;
let isLocked = false;
const MIN_DRAG = 20;
const DRAG_PREVIEW_RATIO = 0.35;
const SNAP_BACK_MS = 150;
const ANIM_SWAP_MS = 150;
const INVALID_PAUSE_MS = 80;
const ANIM_SHAKE_MS = 120;
const ANIM_MATCH_FLASH_MS = 80;
const ANIM_BREAK_MS = 220;
const ANIM_FALL_MS = 280;
const ANIM_REFILL_MS = 300;
const ANIM_GAP_MS = 50;
const WIN_ADVANCE_DELAY_MS = 1400;
let cellStepCache = null;

function setAnimating(value) {
  isAnimating = value;
  boardEl.classList.toggle("board--locked", value || isLocked);
}

function canPlay() {
  return gamePhase === "playing" && !isAnimating && !isLocked;
}

function updateActionButton() {
  const isStart = gamePhase === "idle";
  actionBtn.textContent = isStart ? "Start" : "Restart";
  actionBtn.classList.toggle("btn--start", isStart);
  actionBtn.classList.toggle("btn--restart", !isStart);
}

function clearBoardFx() {
  boardWrapEl.classList.remove(
    "fx-start",
    "fx-success",
    "fx-failure",
    "fx-success--hold",
    "fx-failure--hold"
  );
  messageEl.classList.remove("game__message--success", "game__message--failure");
}

function clearGameResult() {
  if (!gameResultEl) return;

  if (fireworksIntervalId != null) {
    clearInterval(fireworksIntervalId);
    fireworksIntervalId = null;
  }

  if (bombIntervalId != null) {
    clearInterval(bombIntervalId);
    bombIntervalId = null;
  }

  if (gameResultFxEl) gameResultFxEl.innerHTML = "";

  gameResultEl.hidden = true;
  gameResultEl.classList.remove("game-result--win", "game-result--fail", "is-visible");
  gameEl?.classList.remove("game--won", "game--lost");
  boardWrapEl.classList.remove(
    "board-wrap--won",
    "board-wrap--lost",
    "board-wrap--bomb-hit",
    "board-wrap--bomb-pulse"
  );
  actionBtn.classList.remove("btn--end-pulse");
}

const FIREWORK_COLORS = [
  "#ffd43b",
  "#ff922b",
  "#ff6b6b",
  "#69db7c",
  "#4dabf7",
  "#da77f2",
  "#fff",
];

function spawnFireworkBurst(fxEl, leftPct, topPct, delay = 0) {
  const burst = document.createElement("div");
  burst.className = "firework-burst";
  burst.style.left = `${leftPct}%`;
  burst.style.top = `${topPct}%`;
  burst.style.setProperty("--burst-delay", `${delay}s`);

  const core = document.createElement("span");
  core.className = "firework-burst__core";
  burst.appendChild(core);

  const sparkCount = 14 + Math.floor(Math.random() * 8);
  for (let i = 0; i < sparkCount; i++) {
    const spark = document.createElement("span");
    spark.className = "firework-spark";
    const angle = (360 / sparkCount) * i + Math.random() * 18;
    const dist = 36 + Math.random() * 52;
    spark.style.setProperty("--angle", `${angle}deg`);
    spark.style.setProperty("--dist", `${dist}px`);
    spark.style.setProperty(
      "--color",
      FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)]
    );
    spark.style.setProperty("--spark-delay", `${delay + Math.random() * 0.08}s`);
    burst.appendChild(spark);
  }

  const trailCount = 6;
  for (let i = 0; i < trailCount; i++) {
    const trail = document.createElement("span");
    trail.className = "firework-trail";
    trail.style.setProperty("--trail-x", `${(Math.random() - 0.5) * 30}px`);
    trail.style.setProperty("--trail-delay", `${delay}s`);
    trail.style.setProperty(
      "--color",
      FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)]
    );
    burst.appendChild(trail);
  }

  fxEl.appendChild(burst);

  setTimeout(() => {
    if (burst.isConnected) burst.remove();
  }, 1200);
}

function launchFireworksRound() {
  if (!gameResultFxEl || gamePhase !== "won") return;

  const burstCount = 3 + Math.floor(Math.random() * 3);
  for (let i = 0; i < burstCount; i++) {
    spawnFireworkBurst(
      gameResultFxEl,
      8 + Math.random() * 84,
      6 + Math.random() * 58,
      Math.random() * 0.2
    );
  }
}

function spawnFireworks() {
  if (!gameResultFxEl) return;

  gameResultFxEl.innerHTML = "";
  launchFireworksRound();
  fireworksIntervalId = setInterval(launchFireworksRound, 720);
}

function triggerBombBoardHit() {
  boardWrapEl.classList.remove("board-wrap--bomb-hit");
  void boardWrapEl.offsetWidth;
  boardWrapEl.classList.add("board-wrap--bomb-hit");
}

function spawnBombBurst(fxEl, leftPct = 50, topPct = 50) {
  const explosion = document.createElement("div");
  explosion.className = "bomb-explosion";
  explosion.style.left = `${leftPct}%`;
  explosion.style.top = `${topPct}%`;

  const screenFlash = document.createElement("div");
  screenFlash.className = "bomb-explosion__screen-flash";
  explosion.appendChild(screenFlash);

  const bomb = document.createElement("div");
  bomb.className = "bomb-explosion__bomb";
  bomb.textContent = "💣";
  explosion.appendChild(bomb);

  const flash = document.createElement("div");
  flash.className = "bomb-explosion__flash";
  explosion.appendChild(flash);

  const shock = document.createElement("div");
  shock.className = "bomb-explosion__shock";
  explosion.appendChild(shock);

  for (let i = 0; i < 4; i++) {
    const ring = document.createElement("div");
    ring.className = "bomb-explosion__ring";
    ring.style.setProperty("--ring-delay", `${0.05 + i * 0.09}s`);
    explosion.appendChild(ring);
  }

  const sparkCount = 24;
  for (let i = 0; i < sparkCount; i++) {
    const spark = document.createElement("span");
    spark.className = "bomb-explosion__spark";
    const angle = (360 / sparkCount) * i + Math.random() * 12;
    const len = 28 + Math.random() * 55;
    spark.style.setProperty("--angle", `${angle}deg`);
    spark.style.setProperty("--len", `${len}px`);
    spark.style.setProperty("--delay", `${0.12 + Math.random() * 0.15}s`);
    explosion.appendChild(spark);
  }

  const debrisColors = ["#ff6b35", "#ffd43b", "#e8590c", "#868e96", "#495057", "#fab005"];
  const debrisCount = 36;

  for (let i = 0; i < debrisCount; i++) {
    const debris = document.createElement("span");
    debris.className = "bomb-explosion__debris";
    const angle = Math.random() * 360;
    const dist = 40 + Math.random() * 110;
    const size = 6 + Math.random() * 12;
    const w = size * (0.6 + Math.random() * 0.8);
    const h = size * (0.5 + Math.random() * 0.7);
    debris.style.setProperty("--angle", `${angle}deg`);
    debris.style.setProperty("--dist", `${dist}px`);
    debris.style.setProperty("--fall", `${20 + Math.random() * 55}px`);
    debris.style.setProperty("--delay", `${0.08 + Math.random() * 0.18}s`);
    debris.style.setProperty("--w", `${w}px`);
    debris.style.setProperty("--h", `${h}px`);
    debris.style.setProperty("--rot", `${Math.random() * 540 - 270}deg`);
    debris.style.setProperty(
      "--color",
      debrisColors[Math.floor(Math.random() * debrisColors.length)]
    );
    explosion.appendChild(debris);
  }

  for (let i = 0; i < 14; i++) {
    const smoke = document.createElement("span");
    smoke.className = "bomb-explosion__smoke";
    const angle = Math.random() * 360;
    const drift = (Math.random() - 0.5) * 70;
    const rise = 50 + Math.random() * 90;
    const size = 36 + Math.random() * 48;
    smoke.style.setProperty("--angle", `${angle}deg`);
    smoke.style.setProperty("--drift", `${drift}px`);
    smoke.style.setProperty("--rise", `${rise}px`);
    smoke.style.setProperty("--delay", `${0.2 + Math.random() * 0.35}s`);
    smoke.style.setProperty("--size", `${size}px`);
    explosion.appendChild(smoke);
  }

  fxEl.appendChild(explosion);

  setTimeout(() => {
    if (explosion.isConnected) explosion.remove();
  }, 2200);
}

function launchBombRound() {
  if (!gameResultFxEl || gamePhase !== "lost") return;

  spawnBombBurst(
    gameResultFxEl,
    22 + Math.random() * 56,
    22 + Math.random() * 56
  );

  if (Math.random() > 0.45) {
    spawnBombBurst(
      gameResultFxEl,
      18 + Math.random() * 64,
      18 + Math.random() * 64
    );
  }

  triggerBombBoardHit();
}

function spawnBombExplosion() {
  if (!gameResultFxEl) return;

  gameResultFxEl.innerHTML = "";
  boardWrapEl.classList.add("board-wrap--bomb-pulse");

  launchBombRound();
  bombIntervalId = setInterval(launchBombRound, 900);
}

function showGameResult(type, { label, title, detail }) {
  if (!gameResultEl) return;

  clearGameResult();

  gameResultEl.hidden = false;
  gameResultEl.classList.add("is-visible");
  gameResultEl.classList.toggle("game-result--win", type === "win");
  gameResultEl.classList.toggle("game-result--fail", type === "fail");

  gameResultIconEl.textContent = type === "win" ? "★" : "💣";
  gameResultLabelEl.textContent = label;
  gameResultTitleEl.textContent = title;
  gameResultDetailEl.textContent = detail;

  if (type === "win") {
    gameEl?.classList.add("game--won");
    boardWrapEl.classList.add("board-wrap--won");
    spawnFireworks();
  } else {
    gameEl?.classList.add("game--lost");
    boardWrapEl.classList.add("board-wrap--lost");
    spawnBombExplosion();
  }

  actionBtn.classList.add("btn--end-pulse");
}

async function playStartAnimation() {
  clearBoardFx();
  boardWrapEl.classList.add("fx-start");
  boardWrapEl.classList.add("is-playing");
  boardEl.classList.remove("board--preview");

  renderBoard();
  await new Promise((r) => requestAnimationFrame(r));
  await new Promise((r) => requestAnimationFrame(r));

  const cells = boardEl.querySelectorAll(".cell:not(.cell--empty)");
  cells.forEach((el, i) => {
    const col = i % COLS;
    const row = Math.floor(i / COLS);
    el.style.animationDelay = `${col * 28 + row * 18}ms`;
    el.classList.add("cell--start-in");
  });

  await wait(750);

  cells.forEach((el) => {
    el.classList.remove("cell--start-in");
    el.style.animationDelay = "";
  });

  boardWrapEl.classList.remove("fx-start");
}

async function playSuccessAnimation() {
  boardWrapEl.classList.remove("fx-failure", "fx-failure--hold");
  boardWrapEl.classList.add("fx-success", "fx-success--hold");
  messageEl.classList.add("game__message--success");
  await wait(1600);
}

async function playFailureAnimation() {
  boardWrapEl.classList.remove("fx-success", "fx-success--hold");
  boardWrapEl.classList.add("fx-failure", "fx-failure--hold");
  messageEl.classList.add("game__message--failure");
  await wait(1400);
}

function cellKey(row, col) {
  return `${row},${col}`;
}

function parseKey(key) {
  const [row, col] = key.split(",").map(Number);
  return { row, col };
}

function createsMatchAt(board, row, col, type) {
  return (
    (col >= 2 &&
      board[row][col - 1]?.type === type &&
      board[row][col - 2]?.type === type) ||
    (row >= 2 &&
      board[row - 1][col]?.type === type &&
      board[row - 2][col]?.type === type)
  );
}

function wouldCreateMatchAnywhere(board, row, col, type) {
  const t = type;

  const left1 = board[row]?.[col - 1]?.type;
  const left2 = board[row]?.[col - 2]?.type;
  const right1 = board[row]?.[col + 1]?.type;
  const right2 = board[row]?.[col + 2]?.type;

  const up1 = board[row - 1]?.[col]?.type;
  const up2 = board[row - 2]?.[col]?.type;
  const down1 = board[row + 1]?.[col]?.type;
  const down2 = board[row + 2]?.[col]?.type;

  const horizontal =
    (left1 === t && left2 === t) ||
    (right1 === t && right2 === t) ||
    (left1 === t && right1 === t);

  const vertical =
    (up1 === t && up2 === t) ||
    (down1 === t && down2 === t) ||
    (up1 === t && down1 === t);

  return horizontal || vertical;
}

function randomGemType(row, col) {
  let type;
  do {
    type = Math.floor(Math.random() * GEM_TYPES);
  } while (wouldCreateMatchAnywhere(grid, row, col, type));
  return type;
}

function makeCell(type, special = null) {
  return { type, special };
}

function fillBoardRandom() {
  grid = Array.from({ length: ROWS }, () => Array(COLS));

  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      grid[row][col] = makeCell(randomGemType(row, col));
    }
  }
}

function buildStartingBoard() {
  fillBoardRandom();
  shuffleBoardUntilPlayable();
}

function hasPossibleMove() {
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      if (grid[row][col]?.type == null) continue;

      const neighbors = [
        { row, col: col + 1 },
        { row: row + 1, col },
      ];

      for (const neighbor of neighbors) {
        if (
          neighbor.row >= ROWS ||
          neighbor.col >= COLS ||
          grid[neighbor.row][neighbor.col]?.type == null
        ) {
          continue;
        }

        swapCells({ row, col }, neighbor);
        const createsMatch = findMatchGroups().matched.size > 0;
        swapCells({ row, col }, neighbor);

        if (createsMatch) return true;
      }
    }
  }

  return false;
}

function shuffleBoard() {
  const types = [];

  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      if (grid[row][col]?.type != null) {
        types.push(grid[row][col].type);
      }
    }
  }

  for (let i = types.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [types[i], types[j]] = [types[j], types[i]];
  }

  let index = 0;
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      if (grid[row][col]?.type != null) {
        grid[row][col] = makeCell(types[index++]);
      }
    }
  }
}

function shuffleBoardUntilPlayable(maxAttempts = 500) {
  if (!hasAnyMatches() && hasPossibleMove()) return;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    shuffleBoard();
    if (!hasAnyMatches() && hasPossibleMove()) return;
  }

  // Fallback: rebuild from scratch if shuffle could not find a valid state.
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    fillBoardRandom();
    if (!hasAnyMatches() && hasPossibleMove()) return;
  }
}

async function ensurePlayableBoard() {
  if (!hasAnyMatches() && hasPossibleMove()) return;

  const showShuffleMessage = gamePhase === "playing";
  if (showShuffleMessage) {
    showMessage("No valid moves — shuffling board…");
  }

  shuffleBoardUntilPlayable();
  invalidateCellStep();
  renderBoard();

  if (showShuffleMessage) {
    await wait(450);
    showMessage("", false);
  }
}

function getCurrentLevel() {
  return LEVELS[currentLevelIndex];
}

function applyLevel(index) {
  currentLevelIndex = index;
  const level = LEVELS[index];
  movesLeft = level.moves;
}

function updateLevelButtons() {
  document.querySelectorAll(".level-btn").forEach((btn) => {
    const index = Number(btn.dataset.level);
    btn.classList.toggle("level-btn--active", index === currentLevelIndex);
  });
}

function updateHud() {
  const level = getCurrentLevel();
  levelNameEl.textContent = level.name;
  scoreEl.textContent = score;
  targetScoreEl.textContent = level.targetScore;
  movesEl.textContent = movesLeft;
}

function showMessage(text, show = true) {
  messageEl.textContent = text;
  messageEl.hidden = !show;
}

function swapCells(a, b) {
  const tmp = grid[a.row][a.col];
  grid[a.row][a.col] = grid[b.row][b.col];
  grid[b.row][b.col] = tmp;
}

function findMatchGroups() {
  const matched = new Set();
  const groups = [];

  for (let row = 0; row < ROWS; row++) {
    let count = 1;
    for (let col = 1; col <= COLS; col++) {
      const cur = col < COLS ? grid[row][col] : null;
      const prev = grid[row][col - 1];
      if (
        col < COLS &&
        cur?.type != null &&
        prev?.type != null &&
        cur.type === prev.type
      ) {
        count++;
      } else {
        if (count >= 3 && prev?.type != null) {
          const cells = [];
          for (let c = col - count; c < col; c++) {
            cells.push({ row, col: c });
            matched.add(cellKey(row, c));
          }
          groups.push({
            cells,
            length: count,
            orientation: "h",
            type: prev.type,
          });
        }
        count = 1;
      }
    }
  }

  for (let col = 0; col < COLS; col++) {
    let count = 1;
    for (let row = 1; row <= ROWS; row++) {
      const cur = row < ROWS ? grid[row][col] : null;
      const prev = grid[row - 1][col];
      if (
        row < ROWS &&
        cur?.type != null &&
        prev?.type != null &&
        cur.type === prev.type
      ) {
        count++;
      } else {
        if (count >= 3 && prev?.type != null) {
          const cells = [];
          for (let r = row - count; r < row; r++) {
            cells.push({ row: r, col });
            matched.add(cellKey(r, col));
          }
          groups.push({
            cells,
            length: count,
            orientation: "v",
            type: prev.type,
          });
        }
        count = 1;
      }
    }
  }

  return { matched, groups };
}

function findLTCells(groups) {
  const hKeys = new Set();
  const vKeys = new Set();

  for (const g of groups) {
    for (const c of g.cells) {
      const key = cellKey(c.row, c.col);
      if (g.orientation === "h") hKeys.add(key);
      else vKeys.add(key);
    }
  }

  const lt = [];
  for (const key of hKeys) {
    if (vKeys.has(key)) lt.push(parseKey(key));
  }
  return lt;
}

const SPECIAL_PRIORITY = { bomb: 4, rainbow: 3, row: 2, col: 2 };

function pickSpawnCell(group, swapCells) {
  for (const s of swapCells) {
    if (group.cells.some((c) => c.row === s.row && c.col === s.col)) return s;
  }
  return group.cells[Math.floor(group.cells.length / 2)];
}

function planSpecials(groups, swapCells, ltCells) {
  const ltSet = new Set(ltCells.map((c) => cellKey(c.row, c.col)));
  const planned = new Map();

  for (const g of groups) {
    const spawn = pickSpawnCell(g, swapCells);
    const key = cellKey(spawn.row, spawn.col);
    let special = null;

    if (ltSet.has(key)) special = "bomb";
    else if (g.length >= 6) special = "bomb";
    else if (g.length >= 5) special = "rainbow";
    else if (g.length >= 4) special = g.orientation === "h" ? "row" : "col";

    if (!special) continue;

    const existing = planned.get(key);
    if (
      !existing ||
      (SPECIAL_PRIORITY[special] || 0) > (SPECIAL_PRIORITY[existing.special] || 0)
    ) {
      planned.set(key, {
        row: spawn.row,
        col: spawn.col,
        special,
        type: g.type,
      });
    }
  }

  return [...planned.values()];
}

function getSpecialExpansion(row, col, cell) {
  const keys = new Set();

  if (cell.special === "row") {
    for (let c = 0; c < COLS; c++) keys.add(cellKey(row, c));
  } else if (cell.special === "col") {
    for (let r = 0; r < ROWS; r++) keys.add(cellKey(r, col));
  } else if (cell.special === "bomb") {
    for (let r = row - 1; r <= row + 1; r++) {
      for (let c = col - 1; c <= col + 1; c++) {
        if (r >= 0 && r < ROWS && c >= 0 && c < COLS) keys.add(cellKey(r, c));
      }
    }
  } else if (cell.special === "rainbow") {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (grid[r][c]?.type === cell.type) keys.add(cellKey(r, c));
      }
    }
  }

  return keys;
}

function expandClearSet(initial) {
  const set = new Set(initial);
  let changed = true;

  while (changed) {
    changed = false;
    for (const key of [...set]) {
      const { row, col } = parseKey(key);
      const cell = grid[row][col];
      if (!cell?.special) continue;

      for (const k of getSpecialExpansion(row, col, cell)) {
        if (!set.has(k)) {
          set.add(k);
          changed = true;
        }
      }
    }
  }

  return set;
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function invalidateCellStep() {
  cellStepCache = null;
}

function getCellStep() {
  if (cellStepCache) return cellStepCache;

  // Compute exact pixel offsets between adjacent grid cells (avoids rounding drift).
  const first = boardEl.querySelector(`[data-row="0"][data-col="0"]`);
  const xNext = boardEl.querySelector(`[data-row="0"][data-col="1"]`);
  const yNext = boardEl.querySelector(`[data-row="1"][data-col="0"]`);

  if (first && xNext && yNext) {
    const r0 = first.getBoundingClientRect();
    const rX = xNext.getBoundingClientRect();
    const rY = yNext.getBoundingClientRect();
    cellStepCache = { x: rX.left - r0.left, y: rY.top - r0.top };
  } else {
    // Fallback (should rarely trigger, but keeps behavior safe).
    const gap = parseFloat(getComputedStyle(boardEl).gap) || 4;
    const sample = boardEl.querySelector(".cell");
    if (sample) {
      const rect = sample.getBoundingClientRect();
      cellStepCache = { x: rect.width + gap, y: rect.height + gap };
    } else {
      const rect = boardEl.getBoundingClientRect();
      const inner = rect.width - 20;
      const size = (inner - gap * (COLS - 1)) / COLS;
      cellStepCache = { x: size + gap, y: size + gap };
    }
  }

  return cellStepCache;
}

function getCellEl(row, col) {
  return boardEl.querySelector(`[data-row="${row}"][data-col="${col}"]`);
}

function clearCellMotion(el) {
  if (!el) return;
  el.classList.remove(
    "cell--animating",
    "cell--dragging",
    "cell--drag-preview",
    "cell--matched",
    "cell--matched-hint",
    "cell--matched-line",
    "cell--matched-big",
    "cell--falling",
    "cell--new",
    "cell--invalid"
  );
  el.style.transition = "";
  el.style.transform = "";
  el.style.opacity = "";
  el.style.animationDelay = "";
  el.style.removeProperty("--drop-offset");
}

function getClampedDragOffset(dx, dy) {
  const step = getCellStep();
  let ax = 0;
  let ay = 0;

  if (Math.abs(dx) >= Math.abs(dy)) {
    ax = Math.max(-step.x, Math.min(step.x, dx));
  } else {
    ay = Math.max(-step.y, Math.min(step.y, dy));
  }

  return { ax, ay };
}

function getNeighborFromOffset(row, col, ax, ay) {
  if (Math.abs(ax) >= Math.abs(ay)) {
    if (ax > 0) return { row, col: col + 1 };
    if (ax < 0) return { row, col: col - 1 };
  } else {
    if (ay > 0) return { row: row + 1, col };
    if (ay < 0) return { row: row - 1, col };
  }
  return null;
}

function clearDragPreview(drag) {
  if (drag?.neighborEl) {
    clearCellMotion(drag.neighborEl);
    drag.neighborEl = null;
  }
}

function updateDragVisual(e) {
  if (!dragStart) return;

  const dx = e.clientX - dragStart.x;
  const dy = e.clientY - dragStart.y;
  const { ax, ay } = getClampedDragOffset(dx, dy);

  dragStart.el.style.transition = "none";
  dragStart.el.style.transform = `translate(${ax}px, ${ay}px)`;

  const neighbor = getNeighborFromOffset(dragStart.row, dragStart.col, ax, ay);

  if (
    !neighbor ||
    neighbor.row < 0 ||
    neighbor.row >= ROWS ||
    neighbor.col < 0 ||
    neighbor.col >= COLS
  ) {
    clearDragPreview(dragStart);
    return;
  }

  const neighborEl = getCellEl(neighbor.row, neighbor.col);
  if (!neighborEl || neighborEl === dragStart.el) {
    clearDragPreview(dragStart);
    return;
  }

  if (dragStart.neighborEl !== neighborEl) {
    clearDragPreview(dragStart);
    dragStart.neighborEl = neighborEl;
    neighborEl.classList.add("cell--drag-preview");
  }

  neighborEl.style.transition = "none";
  neighborEl.style.transform = `translate(${-ax * DRAG_PREVIEW_RATIO}px, ${-ay * DRAG_PREVIEW_RATIO}px)`;
}

async function animateSwap(r1, c1, r2, c2) {
  const el1 = getCellEl(r1, c1);
  const el2 = getCellEl(r2, c2);
  if (!el1 || !el2) return;

  const step = getCellStep();
  const dx = (c2 - c1) * step.x;
  const dy = (r2 - r1) * step.y;

  el1.classList.add("cell--animating");
  el2.classList.add("cell--animating");
  el1.style.transition = `transform ${ANIM_SWAP_MS}ms ease`;
  el2.style.transition = `transform ${ANIM_SWAP_MS}ms ease`;
  el1.style.transform = `translate(${dx}px, ${dy}px)`;
  el2.style.transform = `translate(${-dx}px, ${-dy}px)`;

  await wait(ANIM_SWAP_MS);

  clearCellMotion(el1);
  clearCellMotion(el2);
}

async function shakeCells(r1, c1, r2, c2) {
  const el1 = getCellEl(r1, c1);
  const el2 = getCellEl(r2, c2);

  el1?.classList.add("cell--invalid");
  el2?.classList.add("cell--invalid");
  await wait(ANIM_SHAKE_MS);
  el1?.classList.remove("cell--invalid");
  el2?.classList.remove("cell--invalid");
}

function spawnSparks(row, col) {
  const el = getCellEl(row, col);
  if (!el) return;

  const cellRect = el.getBoundingClientRect();
  const boardRect = boardEl.getBoundingClientRect();
  const cx = cellRect.left - boardRect.left + cellRect.width / 2;
  const cy = cellRect.top - boardRect.top + cellRect.height / 2;

  for (let i = 0; i < 6; i++) {
    const spark = document.createElement("div");
    spark.className = "spark";
    const angle = (Math.PI * 2 * i) / 6 + Math.random() * 0.5;
    const dist = 14 + Math.random() * 18;
    spark.style.left = `${cx}px`;
    spark.style.top = `${cy}px`;
    spark.style.setProperty("--sx", `${Math.cos(angle) * dist}px`);
    spark.style.setProperty("--sy", `${Math.sin(angle) * dist}px`);
    boardEl.appendChild(spark);
    spark.addEventListener("animationend", () => spark.remove());
  }
}

async function animateClear(clearSet, groups) {
  const keys = [...clearSet];
  if (keys.length === 0) return;

  const maxLen = Math.max(...groups.map((g) => g.length), 3);

  for (const key of keys) {
    const { row, col } = parseKey(key);
    getCellEl(row, col)?.classList.add("cell--matched-hint");
  }

  await wait(ANIM_MATCH_FLASH_MS);

  for (const key of keys) {
    const { row, col } = parseKey(key);
    const el = getCellEl(row, col);
    if (!el) continue;

    el.classList.remove("cell--matched-hint");
    el.classList.add("cell--matched");
    if (maxLen >= 5) el.classList.add("cell--matched-big");
    else if (maxLen >= 4) el.classList.add("cell--matched-line");

    spawnSparks(row, col);
  }

  await wait(maxLen >= 5 ? 260 : ANIM_BREAK_MS);
}

function prepareDropEntries(moves, step, { delayMode }) {
  const entries = [];

  for (const move of moves) {
    const toCol = move.toCol ?? move.col;
    const el = getCellEl(move.toRow, toCol);
    if (!el) continue;

    const offsetX = (move.fromCol - toCol) * step.x;
    const offsetY = (move.fromRow - move.toRow) * step.y;
    const delay =
      delayMode === "spawn"
        ? (ROWS - move.toRow) * 18
        : Math.max(0, move.toRow - move.fromRow) * 24;
    const duration = delayMode === "spawn" ? ANIM_REFILL_MS : ANIM_FALL_MS;

    el.classList.add("cell--animating", "cell--falling");
    el.style.transition = "none";
    el.style.transform = `translate3d(${offsetX}px, ${offsetY}px, 0)`;
    el.style.opacity = "0";
    entries.push({ el, delay, duration });
  }

  return entries;
}

async function animateGravityAndRefill(fallMoves, spawns) {
  if (fallMoves.length === 0 && spawns.length === 0) return;

  invalidateCellStep();
  renderBoard();

  const step = getCellStep();
  const entries = [
    ...prepareDropEntries(fallMoves, step, { delayMode: "fall" }),
    ...prepareDropEntries(spawns, step, { delayMode: "spawn" }),
  ];

  if (entries.length === 0) return;

  // Force layout so the browser paints starting offsets before we animate.
  boardEl.offsetHeight;

  await new Promise((resolve) => requestAnimationFrame(resolve));

  let maxDelay = 0;
  for (const { el, delay, duration } of entries) {
    maxDelay = Math.max(maxDelay, delay);
    const easing = duration === ANIM_REFILL_MS ? "ease-out" : "cubic-bezier(0.33, 1, 0.68, 1)";
    el.style.transition = `transform ${duration}ms ${easing} ${delay}ms`;
    el.style.transform = "translate3d(0px, 0px, 0)";
    if (delay === 0) {
      el.style.opacity = "1";
    } else {
      setTimeout(() => {
        // Only make visible when this specific movement begins.
        el.style.opacity = "1";
      }, delay);
    }
  }

  await wait(Math.max(ANIM_FALL_MS, ANIM_REFILL_MS) + maxDelay + 50);

  for (const { el } of entries) {
    clearCellMotion(el);
  }
}

function showScorePopup(points, combo) {
  const popup = document.createElement("div");
  popup.className = "score-popup";
  if (combo > 1) popup.classList.add("score-popup--combo");
  popup.textContent = combo > 1 ? `+${points} Combo x${combo}` : `+${points}`;
  boardEl.appendChild(popup);
  popup.addEventListener("animationend", () => popup.remove());
}

function applyGravityWithMoves() {
  const moves = [];

  for (let col = 0; col < COLS; col++) {
    const pieces = [];

    // Collect from bottom -> top so gravity keeps order.
    for (let row = ROWS - 1; row >= 0; row--) {
      if (grid[row][col]?.type != null) {
        pieces.push({ cell: grid[row][col], fromRow: row });
      }
    }

    let writeRow = ROWS - 1;
    for (const piece of pieces) {
      if (piece.fromRow !== writeRow) {
        moves.push({
          fromRow: piece.fromRow,
          fromCol: col,
          toRow: writeRow,
          toCol: col,
        });
      }
      grid[writeRow][col] = piece.cell;
      writeRow--;
    }

    for (let row = writeRow; row >= 0; row--) {
      grid[row][col] = null;
    }
  }

  return moves;
}

function refillBoardWithMoves() {
  const spawns = [];

  for (let col = 0; col < COLS; col++) {
    for (let row = 0; row < ROWS; row++) {
      if (grid[row][col]?.type == null) {
        grid[row][col] = makeCell(randomGemType(row, col));
        spawns.push({
          fromRow: row - ROWS,
          fromCol: col,
          toRow: row,
          toCol: col,
        });
      }
    }
  }

  return spawns;
}

function scoreForGroup(length, comboMultiplier) {
  if (length >= 5) return 100 * comboMultiplier;
  if (length === 4) return 60 * comboMultiplier;
  return length * BASE_SCORE * comboMultiplier;
}

function addScoreForGroups(groups, comboMultiplier) {
  let points = 0;
  for (const g of groups) {
    points += scoreForGroup(g.length, comboMultiplier);
  }
  score += points;
  showScorePopup(points, comboMultiplier);
}

async function resolveBoard(swapCells) {
  let combo = 1;

  while (true) {
    const { matched, groups } = findMatchGroups();
    if (matched.size === 0) break;

    addScoreForGroups(groups, combo);
    updateHud();

    // Matched specials expand: row/col line, bomb 3x3, rainbow all of that color.
    let clearSet = expandClearSet(matched);

    // Also allow special creation during cascade steps (combo > 1).
    const specialsToPlace = planSpecials(groups, swapCells, findLTCells(groups));

    for (const sp of specialsToPlace) {
      clearSet.delete(cellKey(sp.row, sp.col));
    }

    await animateClear(clearSet, groups);

    for (const key of clearSet) {
      const { row, col } = parseKey(key);
      grid[row][col] = null;
    }

    for (const sp of specialsToPlace) {
      grid[sp.row][sp.col] = makeCell(sp.type, sp.special);
    }

    await wait(ANIM_GAP_MS);

    const fallMoves = applyGravityWithMoves();
    const spawns = refillBoardWithMoves();
    await animateGravityAndRefill(fallMoves, spawns);

    combo++;
  }

  renderBoard();
  await ensurePlayableBoard();
}

function hasAnyMatches() {
  return findMatchGroups().matched.size > 0;
}

async function runSwapAttempt(r1, c1, r2, c2, { skipSwapAnim = false } = {}) {
  if (!canPlay()) return false;
  if (r2 < 0 || r2 >= ROWS || c2 < 0 || c2 >= COLS) return false;

  const a = { row: r1, col: c1 };
  const b = { row: r2, col: c2 };

  setAnimating(true);

  if (!skipSwapAnim) {
    await animateSwap(r1, c1, r2, c2);
  }

  swapCells(a, b);
  renderBoard();

  if (!hasAnyMatches()) {
    await wait(INVALID_PAUSE_MS);
    await animateSwap(r1, c1, r2, c2);
    swapCells(a, b);
    renderBoard();
    await shakeCells(r1, c1, r2, c2);
    setAnimating(false);
    return false;
  }

  movesLeft--;
  await resolveBoard([a, b]);
  updateHud();
  await checkGameEnd();
  setAnimating(false);
  renderBoard();
  return true;
}

async function snapBackDrag(drag) {
  clearDragPreview(drag);
  const el = drag.el;
  const neighbor = drag.neighborEl;

  if (el) {
    el.style.transition = `transform ${SNAP_BACK_MS}ms ease`;
    el.style.transform = "";
  }
  if (neighbor) {
    neighbor.style.transition = `transform ${SNAP_BACK_MS}ms ease`;
    neighbor.style.transform = "";
  }

  await wait(SNAP_BACK_MS);
  clearCellMotion(el);
  clearCellMotion(neighbor);
}

async function finishDragToSwap(start, targetRow, targetCol) {
  const { row: r1, col: c1, el: el1 } = start;
  const r2 = targetRow;
  const c2 = targetCol;

  if (r2 < 0 || r2 >= ROWS || c2 < 0 || c2 >= COLS) {
    await snapBackDrag(start);
    return;
  }

  const step = getCellStep();
  const fullDx = (c2 - c1) * step.x;
  const fullDy = (r2 - r1) * step.y;
  const el2 = getCellEl(r2, c2);

  clearDragPreview(start);

  if (el1) {
    el1.classList.add("cell--animating");
    el1.style.transition = `transform ${ANIM_SWAP_MS}ms ease`;
    el1.style.transform = `translate(${fullDx}px, ${fullDy}px)`;
  }
  if (el2) {
    el2.classList.add("cell--animating");
    el2.style.transition = `transform ${ANIM_SWAP_MS}ms ease`;
    el2.style.transform = `translate(${-fullDx}px, ${-fullDy}px)`;
  }

  await wait(ANIM_SWAP_MS);
  clearCellMotion(el1);
  clearCellMotion(el2);

  await runSwapAttempt(r1, c1, r2, c2, { skipSwapAnim: true });
}

function endDragListeners() {
  window.removeEventListener("pointermove", onPointerMoveWindow);
  window.removeEventListener("pointerup", onPointerUpWindow);
  window.removeEventListener("pointercancel", onPointerCancel);
}

function clearDragState() {
  if (dragStart) {
    clearDragPreview(dragStart);
    clearCellMotion(dragStart.el);
  }
  dragStart = null;
  endDragListeners();
  boardEl.classList.remove("board--dragging");
}

function onPointerDown(row, col, e) {
  if (!canPlay() || dragStart || grid[row][col]?.type == null) return;

  const el = e.currentTarget;
  e.preventDefault();
  el.setPointerCapture(e.pointerId);

  dragStart = {
    row,
    col,
    x: e.clientX,
    y: e.clientY,
    el,
    pointerId: e.pointerId,
    neighborEl: null,
  };

  el.classList.add("cell--dragging");
  boardEl.classList.add("board--dragging");

  window.addEventListener("pointermove", onPointerMoveWindow);
  window.addEventListener("pointerup", onPointerUpWindow);
  window.addEventListener("pointercancel", onPointerCancel);
}

function onPointerMoveWindow(e) {
  if (!dragStart || e.pointerId !== dragStart.pointerId) return;
  e.preventDefault();
  updateDragVisual(e);
}

function onPointerUpWindow(e) {
  if (!dragStart || e.pointerId !== dragStart.pointerId) return;

  const start = dragStart;
  dragStart = null;
  endDragListeners();
  boardEl.classList.remove("board--dragging");

  if (start.el && start.el.hasPointerCapture(e.pointerId)) {
    start.el.releasePointerCapture(e.pointerId);
  }

  start.el.classList.remove("cell--dragging");

  const dx = e.clientX - start.x;
  const dy = e.clientY - start.y;

  if (Math.abs(dx) < MIN_DRAG && Math.abs(dy) < MIN_DRAG) {
    void snapBackDrag(start);
    return;
  }

  let targetRow = start.row;
  let targetCol = start.col;

  if (Math.abs(dx) > Math.abs(dy)) {
    targetCol += dx > 0 ? 1 : -1;
  } else {
    targetRow += dy > 0 ? 1 : -1;
  }

  void finishDragToSwap(start, targetRow, targetCol);
}

function onPointerCancel(e) {
  if (!dragStart || e.pointerId !== dragStart.pointerId) return;

  const start = dragStart;
  dragStart = null;
  endDragListeners();
  boardEl.classList.remove("board--dragging");

  if (start.el?.hasPointerCapture(e.pointerId)) {
    start.el.releasePointerCapture(e.pointerId);
  }

  start.el?.classList.remove("cell--dragging");
  void snapBackDrag(start);
}

async function checkGameEnd() {
  if (gamePhase !== "playing") return;

  const level = getCurrentLevel();

  if (score >= level.targetScore) {
    gamePhase = "won";
    isLocked = true;
    setAnimating(false);
    boardEl.classList.add("board--locked");
    updateActionButton();
    if (typeof GameHistory !== "undefined") {
      GameHistory.save({
        result: "win",
        levelId: level.id,
        levelName: level.name,
        score,
        targetScore: level.targetScore,
        movesLeft,
      });
    }

    const nextLevelIndex = currentLevelIndex + 1;
    const hasNextLevel = nextLevelIndex < LEVELS.length;
    const nextLevel = hasNextLevel ? LEVELS[nextLevelIndex] : null;

    showMessage("", false);
    showGameResult("win", {
      label: "Victory",
      title: "Level Complete!",
      detail: hasNextLevel
        ? `${level.name} — ${score} / ${level.targetScore}. Next: ${nextLevel.name}…`
        : `${level.name} — ${score} / ${level.targetScore}. All levels complete!`,
    });
    await playSuccessAnimation();

    if (hasNextLevel) {
      await wait(WIN_ADVANCE_DELAY_MS);
      clearGameResult();
      boardEl.classList.remove("board--locked");
      gamePhase = "idle";
      await startGame(nextLevelIndex);
    }

    return;
  }

  if (movesLeft <= 0) {
    gamePhase = "lost";
    isLocked = true;
    setAnimating(false);
    boardEl.classList.add("board--locked");
    updateActionButton();
    if (typeof GameHistory !== "undefined") {
      GameHistory.save({
        result: "fail",
        levelId: level.id,
        levelName: level.name,
        score,
        targetScore: level.targetScore,
        movesLeft,
      });
    }
    showMessage("", false);
    showGameResult("fail", {
      label: "Defeat",
      title: "Out of Moves",
      detail: `Score ${score} — need ${level.targetScore} to win`,
    });
    await playFailureAnimation();
  }
}

function getCellClasses(cell) {
  if (!cell || cell.type == null) return "cell cell--empty";
  let cls = `cell cell--${cell.type}`;
  if (cell.special === "row") cls += " cell--special-row";
  if (cell.special === "col") cls += " cell--special-col";
  if (cell.special === "bomb") cls += " cell--special-bomb";
  if (cell.special === "rainbow") cls += " cell--special-rainbow";
  return cls;
}

function renderBoard() {
  boardEl.innerHTML = "";

  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const cell = grid[row][col];
      const el = document.createElement("div");
      el.className = getCellClasses(cell);
      el.dataset.row = row;
      el.dataset.col = col;
      if (cell?.type != null) {
        el.dataset.gem = cell.type;
        el.dataset.tile = GEM_TILE_NAMES[cell.type];
      }

      if (cell?.type != null) {
        el.addEventListener("pointerdown", (e) => onPointerDown(row, col, e));
      }

      boardEl.appendChild(el);
    }
  }
}

function setupIdleState(levelIndex = currentLevelIndex) {
  applyLevel(levelIndex);
  score = 0;
  gamePhase = "idle";
  clearDragState();
  clearBoardFx();
  clearGameResult();
  isLocked = true;
  isAnimating = false;

  buildStartingBoard();
  invalidateCellStep();
  updateLevelButtons();
  updateHud();
  updateActionButton();
  renderBoard();

  boardWrapEl.classList.remove("is-playing");
  boardEl.classList.add("board--preview");
  boardEl.classList.add("board--locked");
  showMessage("Press Start to play");
}

async function startGame(levelIndex = currentLevelIndex) {
  applyLevel(levelIndex);
  score = 0;
  clearDragState();
  clearBoardFx();
  clearGameResult();
  isLocked = true;
  isAnimating = true;
  boardEl.classList.add("board--locked");

  buildStartingBoard();
  invalidateCellStep();
  updateLevelButtons();
  updateHud();
  showMessage("", false);

  await playStartAnimation();

  gamePhase = "playing";
  isLocked = false;
  isAnimating = false;
  boardEl.classList.remove("board--locked");
  updateActionButton();
}

async function handleActionClick() {
  if (isAnimating) return;

  if (gamePhase === "idle") {
    await startGame(currentLevelIndex);
    return;
  }

  await startGame(currentLevelIndex);
}

actionBtn.addEventListener("click", () => {
  void handleActionClick();
});

document.querySelectorAll(".level-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (isAnimating) return;
    setupIdleState(Number(btn.dataset.level));
  });
});

window.addEventListener("resize", invalidateCellStep);

setupIdleState(0);
