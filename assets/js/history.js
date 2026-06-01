const summaryWinsEl = document.getElementById("summaryWins");
const summaryFailsEl = document.getElementById("summaryFails");
const summaryWinRateEl = document.getElementById("summaryWinRate");
const summaryTotalEl = document.getElementById("summaryTotal");
const historyTableBodyEl = document.getElementById("historyTableBody");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");

function formatPlayedAt(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function renderSummary() {
  const { wins, fails, total, winRate } = GameHistory.getSummary();

  summaryWinsEl.textContent = String(wins);
  summaryFailsEl.textContent = String(fails);
  summaryWinRateEl.textContent = `${winRate}%`;
  summaryTotalEl.textContent = String(total);
}

function renderTable() {
  const records = GameHistory.getAll();

  if (records.length === 0) {
    historyTableBodyEl.innerHTML = `
      <tr>
        <td colspan="6" class="history-table__empty">No games recorded yet. Play a match on the game page.</td>
      </tr>
    `;
    return;
  }

  historyTableBodyEl.innerHTML = records
    .map((record) => {
      const isWin = record.result === "win";
      const resultLabel = isWin ? "Win" : "Fail";
      const badgeClass = isWin
        ? "history-badge history-badge--win"
        : "history-badge history-badge--fail";

      return `
        <tr>
          <td><span class="${badgeClass}">${resultLabel}</span></td>
          <td>${escapeHtml(record.levelName || record.levelId || "—")}</td>
          <td>${record.score ?? 0}</td>
          <td>${record.targetScore ?? "—"}</td>
          <td>${record.movesLeft ?? "—"}</td>
          <td>${formatPlayedAt(record.playedAt)}</td>
        </tr>
      `;
    })
    .join("");
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderHistoryPage() {
  renderSummary();
  renderTable();
}

clearHistoryBtn.addEventListener("click", () => {
  const confirmed = window.confirm("Clear all win and fail history?");
  if (!confirmed) return;

  GameHistory.clear();
  renderHistoryPage();
});

renderHistoryPage();
