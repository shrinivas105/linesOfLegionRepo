// ui-renderer.js - Full Integrated Roman Strategy UI
class UIRenderer {
  constructor(app) {
    this.app = app;
  }

  /**
   * Renders the recent battle history badges and demotion warnings
   */
  renderBattleHistory(source) {
    const meritKey = `${source}_merit`;
    const currentMerit = this.app.legionMerits[meritKey] || 0;
    const legionInfo = Scoring.getLegionRank(currentMerit);
    const recentRanks = this.app.getRecentBattleRanks(source);
    const warning = Scoring.getDemotionWarning(legionInfo.title, recentRanks);

    if (recentRanks.length === 0) return '';

    const battleBadges = recentRanks.map(rank => {
      const letter = rank[0];
      const className = rank.toLowerCase();
      return `<div class="battle-badge ${className}">${letter}</div>`;
    }).join('');

    return `
      <div class="battle-history">
        <div class="battle-history-title">Last ${recentRanks.length} Battle${recentRanks.length > 1 ? 's' : ''}</div>
        <div class="battle-badges">${battleBadges}</div>
        ${warning ? `<div class="warning-message">⚔️ COMMANDER: ${warning}</div>` : ''}
      </div>
    `;
  }

  /**
   * Main Menu: Renders the Command Tablet with full Legion stats
   */
  renderMenu() {
    const masterMerit = this.app.legionMerits.master_merit || 0;
    const clubMerit = this.app.legionMerits.lichess_merit || 0;
    const masterLegion = Scoring.getLegionRank(masterMerit);
    const clubLegion = Scoring.getLegionRank(clubMerit);
    const masterBattleHistory = this.renderBattleHistory('master');
    const clubBattleHistory = this.renderBattleHistory('lichess');

    const authSection = this.app.auth.renderAuthSection();

    document.getElementById('app').innerHTML = `
      <div class="menu">
        <h1 class="menu-title">LINES OF THE LEGION</h1>
        <p class="menu-subtitle">
          Hold the line. Survive the opening drawn from history —
          until theory ends and true battle begins.
        </p>

        ${authSection}

        <div class="legion-container">
          <div class="legion-card masters">
            <div class="legion-header">🏆 Masters Legion</div>
            <div class="legion-status">
              <strong>${masterLegion.title}</strong> (${masterMerit} Glory) ${masterLegion.icon}
            </div>
            ${masterLegion.nextRank
              ? `<div class="legion-next">${masterLegion.title} → ${masterLegion.nextRank}: ${masterLegion.pointsNeeded} more</div>`
              : `<div class="legion-next">Highest rank achieved</div>`}
            <div class="rank-progress">
              ${masterLegion.rankOrder.map(r => `<div class="rank-step ${r === masterLegion.title ? 'active' : ''}">${r}</div>`).join('')}
            </div>
            ${masterBattleHistory}
          </div>

          <div class="legion-card club">
            <div class="legion-header">♟️ Club Legion</div>
            <div class="legion-status">
              <strong>${clubLegion.title}</strong> (${clubMerit} Glory) ${clubLegion.icon}
            </div>
            ${clubLegion.nextRank
              ? `<div class="legion-next">${clubLegion.title} → ${clubLegion.nextRank}: ${clubLegion.pointsNeeded} more</div>`
              : `<div class="legion-next">Highest rank achieved</div>`}
            <div class="rank-progress">
              ${clubLegion.rankOrder.map(r => `<div class="rank-step ${r === clubLegion.title ? 'active' : ''}">${r}</div>`).join('')}
            </div>
            ${clubBattleHistory}
          </div>

          <div style="margin-top:12px; font-family:'Cinzel'; color:var(--gold);">⚔️ Campaigns Led: ${this.app.gamesPlayed}</div>
        </div>

        <p class="menu-cta">Choose your campaign:</p>
        <div class="action-buttons">
          <button id="masterBtn" class="btn-tactical">🥷 Master</button>
          <button id="lichessBtn" class="btn-tactical">🤺 Club</button>
        </div>
        <button id="resetBtn" class="menu-btn reset">↺ Reset Progress</button>
      </div>
    `;

    document.getElementById('masterBtn').onclick = () => { this.haptic(); this.app.selectSource('master'); };
    document.getElementById('lichessBtn').onclick = () => { this.haptic(); this.app.selectSource('lichess'); };
    document.getElementById('resetBtn').onclick = () => this.app.resetStats();
  }

  /**
   * Color Selection: The Golden Sun vs The Iron Shadow
   */
  renderColorChoice() {
    document.getElementById('app').innerHTML = `
      <div class="menu">
        <h1 class="menu-title">CHOOSE SIDE</h1>
        <p class="menu-subtitle">Will you lead the Golden Sun or the Iron Shadow?</p>
        <div class="action-buttons">
          <button id="whiteBtn" class="btn-tactical" style="background:#f8f8f8; color:#222; flex:1;">White</button>
          <button id="blackBtn" class="btn-tactical" style="background:#1a1a1a; color:var(--gold); flex:1;">Black</button>
        </div>
      </div>
    `;
    document.getElementById('whiteBtn').onclick = () => { this.haptic(); this.app.selectColor('w'); };
    document.getElementById('blackBtn').onclick = () => { this.haptic(); this.app.selectColor('b'); };
  }

  /**
   * Game Container: Sets up the battlefield layout
   */
  renderGameContainer() {
    if (document.querySelector('.game-container')) return;
    document.getElementById('app').innerHTML = `
      <div class="game-container">
        <div class="board-wrapper" id="board"></div>
        <div class="info-line" id="gameCount">Scouting terrain...</div>
        <div id="endSummary" class="end-summary" style="display:none;"></div>
        <div id="theoryMessage" class="theory-message" style="display:none;"></div>
        <div class="action-buttons">
          <button class="btn-tactical" onclick="location.reload()">⚔️ Redeploy</button>
          <button class="btn-tactical" id="hintBtn">🦅 Seek Augury</button>
        </div>
      </div>
    `;
  }

  /**
   * Board Rendering: Draws the marble squares and metal pieces
   */
  renderBoard() {
    this.renderGameContainer();
    const board = this.app.game.board();
    const isFlipped = this.app.playerColor === 'b';
    const renderedBoard = isFlipped ? board.slice().reverse().map(r => r.slice().reverse()) : board;
    const isPlayerTurn = this.app.game.turn() === this.app.playerColor;

    const countEl = document.getElementById('gameCount');
    if (countEl) {
      countEl.textContent = this.app.gameCount > 0
        ? `Position reached ${this.app.gameCount.toLocaleString()} times in archives`
        : 'Unknown territory — hold the line.';
    }

    const hintBtn = document.getElementById('hintBtn');
    if (hintBtn) {
      hintBtn.disabled = !isPlayerTurn || this.app.hintUsed;
      hintBtn.textContent = this.app.hintUsed ? '✓ Augury Received' : '🦅 Seek Augury';
      hintBtn.onclick = isPlayerTurn && !this.app.hintUsed ? () => { this.haptic(20); this.app.getHints(); } : null;
    }

    const boardEl = document.getElementById('board');
    if (!boardEl) return;
    boardEl.innerHTML = '';

    renderedBoard.forEach((row, r) => {
      row.forEach((square, c) => {
        const actualRow = isFlipped ? 7 - r : r;
        const actualCol = isFlipped ? 7 - c : c;
        const sqName = 'abcdefgh'[actualCol] + (8 - actualRow);
        const isLight = (actualRow + actualCol) % 2 === 0;
        const isSelected = this.app.selected === sqName;
        const isLastMove = this.app.lastMove.from === sqName || this.app.lastMove.to === sqName;

        const div = document.createElement('div');
        div.className = `square ${isLight ? 'light' : 'dark'} ${isSelected ? 'selected' : ''} ${isLastMove ? 'last-move' : ''} ${!isPlayerTurn ? 'disabled' : ''}`;
        div.onclick = () => { this.haptic(5); this.app.handleClick(actualRow, actualCol); };

        if (square) {
          const img = document.createElement('img');
          img.src = this.app.pieceImages[square.color + square.type];
          img.className = 'piece';
          div.appendChild(img);
        }
        boardEl.appendChild(div);
      });
    });
  }

  /**
   * End Game: Renders the summary scroll and historical game archive
   */
  renderEndGameSummary(battleRank, moveQuality, displayEval, gamesToShow) {
    const summaryEl = document.getElementById('endSummary');
    const msgEl = document.getElementById('theoryMessage');

    // Rank change notifications (Promotions/Demotions)
    let rankChangeHtml = this.app.rankChangeMessage
      ? `<div class="warning-message" style="border-color: #ff4444;">${this.app.rankChangeMessage}</div>`
      : '';
    this.app.rankChangeMessage = null;

    summaryEl.innerHTML = `
      ${rankChangeHtml}
      <h3 style="font-family:'Cinzel'; color:var(--gold); margin-bottom:10px;">${battleRank.icon} ${battleRank.title}</h3>
      <div class="stats-grid">
        <div>Cohorts<br><strong>${this.app.playerMoves}</strong></div>
        <div>Quality<br><strong>${moveQuality}%</strong></div>
        <div>Eval<br><strong>${displayEval}</strong></div>
      </div>
      <div style="font-style:italic; color:#ccc; margin:10px 0;">"${battleRank.msg}"</div>
      <div class="rank-progress">
        ${['Levy', 'Hastatus', 'Principes', 'Triarius', 'Imperator'].map(r => `<div class="rank-step ${r === battleRank.title ? 'active' : ''}">${r}</div>`).join('')}
      </div>
    `;
    summaryEl.style.display = 'block';

    // FIXED: Theory message section uses the stabilized .theory-message class
    let html = `<div style="margin-top:10px; border-top:1px solid #444; padding-top:10px;">
                  <strong style="color:var(--gold); font-family:'Cinzel';">📜 Imperial Archives:</strong>
                </div>`;
    
    if (gamesToShow.length > 0) {
      gamesToShow.forEach((game, idx) => {
        const white = game.white?.name || 'Unknown';
        const black = game.black?.name || 'Unknown';
        const gameUrl = game.id ? `https://lichess.org/${game.id}` : '#';
        html += `<div class="game-list-item">
          <strong>${idx + 1}.</strong> ${white} vs ${black}<br>
          <a href="${gameUrl}" target="_blank">Review Scroll ↗</a>
        </div>`;
      });
    } else {
      html += '<div style="font-size:0.8rem; color:#888; margin-top:5px;">No historical records found.</div>';
    }
    
    msgEl.className = 'theory-message'; // Ensure the class is applied
    msgEl.innerHTML = html;
    msgEl.style.display = 'block';
    
    summaryEl.scrollIntoView({ behavior: 'smooth' });
  }

  /**
   * Utility: Trigger haptic feedback for mobile devices
   */
  haptic(ms = 15) {
    if (navigator.vibrate) navigator.vibrate(ms);
  }
}