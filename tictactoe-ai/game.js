"use strict";

const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];
const PLAYER = "○";
const AI = "×";
const MISTAKE_RATE = { easy: 1, normal: 0.3, hard: 0 };

let board, over, nodes;
const $ = (id) => document.getElementById(id);
const stats = loadStats();

function loadStats() {
  try {
    return JSON.parse(localStorage.getItem("ttt-stats")) || { win: 0, draw: 0, lose: 0 };
  } catch {
    return { win: 0, draw: 0, lose: 0 };
  }
}
function saveStats() {
  try { localStorage.setItem("ttt-stats", JSON.stringify(stats)); } catch { /* 保存できない環境では無視 */ }
}

function winnerLine(b) {
  for (const line of LINES) {
    const [a, c, d] = line;
    if (b[a] && b[a] === b[c] && b[a] === b[d]) return line;
  }
  return null;
}
const emptyCells = (b) => b.flatMap((v, i) => (v ? [] : [i]));

// ミニマックス法 + αβ枝刈り。深く勝つほど高評価、遅く負けるほど高評価にする
function minimax(b, depth, isAI, alpha, beta) {
  nodes++;
  const line = winnerLine(b);
  if (line) return b[line[0]] === AI ? 10 - depth : depth - 10;
  const moves = emptyCells(b);
  if (moves.length === 0) return 0;

  if (isAI) {
    let best = -Infinity;
    for (const m of moves) {
      b[m] = AI;
      best = Math.max(best, minimax(b, depth + 1, false, alpha, beta));
      b[m] = null;
      alpha = Math.max(alpha, best);
      if (beta <= alpha) break;
    }
    return best;
  }
  let best = Infinity;
  for (const m of moves) {
    b[m] = PLAYER;
    best = Math.min(best, minimax(b, depth + 1, true, alpha, beta));
    b[m] = null;
    beta = Math.min(beta, best);
    if (beta <= alpha) break;
  }
  return best;
}

function bestMove(b) {
  let bestScore = -Infinity;
  let moves = [];
  for (const m of emptyCells(b)) {
    b[m] = AI;
    const score = minimax(b, 1, false, -Infinity, Infinity);
    b[m] = null;
    if (score > bestScore) { bestScore = score; moves = [m]; }
    else if (score === bestScore) moves.push(m);
  }
  return moves[Math.floor(Math.random() * moves.length)];
}

function aiMove() {
  const level = $("level").value;
  nodes = 0;
  const cells = emptyCells(board);
  let move;
  if (Math.random() < MISTAKE_RATE[level]) {
    move = cells[Math.floor(Math.random() * cells.length)];
    $("ai-info").textContent = "AIの探索: ランダムに選択";
  } else {
    move = bestMove(board);
    $("ai-info").textContent = `AIの探索: ${nodes.toLocaleString()} ノードを読みました`;
  }
  place(move, AI);
}

function place(i, mark) {
  board[i] = mark;
  render();
  const line = winnerLine(board);
  if (line) return finish(mark === PLAYER ? "win" : "lose", line);
  if (emptyCells(board).length === 0) return finish("draw");
  if (mark === PLAYER) {
    $("status").textContent = "AIが考え中…";
    setTimeout(aiMove, 350);
  } else {
    $("status").textContent = "あなたの番です（○）";
  }
}

function finish(result, line) {
  over = true;
  stats[result]++;
  saveStats();
  render(line);
  $("status").textContent =
    result === "win" ? "あなたの勝ち！" : result === "lose" ? "AIの勝ち…" : "引き分け";
}

function render(winLine) {
  const el = $("board");
  el.innerHTML = "";
  board.forEach((v, i) => {
    const b = document.createElement("button");
    b.className = "cell" + (v === AI ? " ai" : "") + (winLine && winLine.includes(i) ? " win" : "");
    b.textContent = v || "";
    b.disabled = over || !!v;
    b.setAttribute("aria-label", `マス${i + 1} ${v || "空"}`);
    b.onclick = () => { if (!over && !board[i]) place(i, PLAYER); };
    el.appendChild(b);
  });
  $("win").textContent = stats.win;
  $("draw").textContent = stats.draw;
  $("lose").textContent = stats.lose;
}

function newGame() {
  board = Array(9).fill(null);
  over = false;
  render();
  if ($("first").value === "ai") {
    $("status").textContent = "AIが考え中…";
    setTimeout(aiMove, 350);
  } else {
    $("status").textContent = "あなたの番です（○）";
  }
}

$("reset").onclick = newGame;
$("level").onchange = newGame;
$("first").onchange = newGame;
$("clear").onclick = () => {
  stats.win = stats.draw = stats.lose = 0;
  saveStats();
  render();
};
newGame();
