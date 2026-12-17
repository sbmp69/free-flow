import './style.css';
import { LEVEL_PACKS, NODE_COLORS } from './constants/palette';
import { BoardCanvas } from './engine/boardCanvas';
import { generateLevel } from './engine/levelGenerator';
import { loadSaveData, persistSaveData, recordLevelWin, updateSettings } from './state/storage';
import { SaveData } from './types';
import { setFeedbackSettings } from './utils/feedback';
import { syncDailyNotifications } from './utils/notifications';
import { initAds, maybeShowInterstitial, showRewardedAd } from './utils/ads';

type Screen = 'home' | 'packs' | 'levels' | 'play' | 'settings';

let save: SaveData = loadSaveData();
setFeedbackSettings(save.settings.soundEnabled, save.settings.hapticsEnabled);
syncDailyNotifications(save.settings.notificationsEnabled);
initAds();

let currentScreen: Screen = 'home';
let selectedPackId = 1;
let selectedLevelNum = 1;
let isDailyMode = false;
let boardInstance: BoardCanvas | null = null;

const app = document.getElementById('app')!;

function getTodayStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getTotals(): { stars: number; crowns: number } {
  let stars = 0;
  let crowns = 0;
  for (const prog of Object.values(save.levels)) {
    if (prog.completed) stars++;
    if (prog.crown) crowns++;
  }
  return { stars, crowns };
}

function findNextUnplayed(): { packId: number; levelNum: number } {
  for (const pack of LEVEL_PACKS) {
    for (let i = 1; i <= pack.totalLevels; i++) {
      const id = `pack${pack.id}-${i}`;
      if (!save.levels[id]?.completed) {
        return { packId: pack.id, levelNum: i };
      }
    }
  }
  return { packId: 1, levelNum: 1 };
}

function cleanupBoard(): void {
  if (boardInstance) {
    boardInstance.destroy();
    boardInstance = null;
  }
}

function render(): void {
  cleanupBoard();
  if (currentScreen === 'home') renderHome();
  else if (currentScreen === 'packs') renderPacks();
  else if (currentScreen === 'levels') renderLevels();
  else if (currentScreen === 'play') renderPlay();
  else if (currentScreen === 'settings') renderSettings();
}

function renderHome(): void {
  const { stars, crowns } = getTotals();
  const today = getTodayStr();
  const dailyDone = Boolean(save.levels[`daily-${today}`]?.completed);

  const letters = [
    { ch: 'C', c: NODE_COLORS[0].hex },
    { ch: 'h', c: NODE_COLORS[1].hex },
    { ch: 'r', c: NODE_COLORS[2].hex },
    { ch: 'o', c: NODE_COLORS[3].hex },
    { ch: 'm', c: NODE_COLORS[4].hex },
    { ch: 'a', c: NODE_COLORS[5].hex },
    { ch: ' ', c: 'transparent' },
    { ch: 'F', c: NODE_COLORS[6].hex },
    { ch: 'l', c: NODE_COLORS[7].hex },
    { ch: 'o', c: NODE_COLORS[8].hex },
    { ch: 'w', c: NODE_COLORS[9].hex },
  ];

  app.innerHTML = `
    <div class="screen">
      <div class="home-hero">
        <img src="./logo.jpg" alt="Chroma Flow Logo" style="width:96px;height:96px;border-radius:24px;box-shadow:0 12px 28px rgba(15,23,42,0.12);border:1px solid #E2E8F0;" />
        <h1 class="wordmark">
          ${letters.map((l) => `<span style="color:${l.c}">${l.ch === ' ' ? '&nbsp;' : l.ch}</span>`).join('')}
        </h1>
        <p class="subtitle">GRID CONNECT • 1000 LEVELS</p>
        <div class="stats-pill">
          <span>⭐ ${stars} / 1000</span>
          <span>👑 ${crowns}</span>
          <span>💡 ${save.hints}</span>
        </div>

        <div class="menu-stack">
          <button id="btn-play" class="btn btn-primary">Play Next Level</button>
          <button id="btn-packs" class="btn btn-card">
            <span>Level Packs</span>
            <span class="badge">5 Packs</span>
          </button>
          <button id="btn-daily" class="btn btn-card">
            <span>Daily Challenge (8×8)</span>
            <span class="badge ${dailyDone ? 'badge-gold' : ''}">
              ${dailyDone ? '✓ Done' : `🔥 ${save.dailyStreak}d Streak`}
            </span>
          </button>
          <button id="btn-settings" class="btn btn-card">
            <span>Settings</span>
            <span class="badge">Audio &amp; Haptics</span>
          </button>
        </div>
      </div>
    </div>
  `;

  document.getElementById('btn-play')!.onclick = () => {
    const next = findNextUnplayed();
    selectedPackId = next.packId;
    selectedLevelNum = next.levelNum;
    isDailyMode = false;
    currentScreen = 'play';
    render();
  };

  document.getElementById('btn-packs')!.onclick = () => {
    currentScreen = 'packs';
    render();
  };

  document.getElementById('btn-daily')!.onclick = () => {
    isDailyMode = true;
    currentScreen = 'play';
    render();
  };

  document.getElementById('btn-settings')!.onclick = () => {
    currentScreen = 'settings';
    render();
  };
}

function renderPacks(): void {
  const cardsHtml = LEVEL_PACKS.map((pack) => {
    let completed = 0;
    let crowns = 0;
    for (let i = 1; i <= pack.totalLevels; i++) {
      const p = save.levels[`pack${pack.id}-${i}`];
      if (p?.completed) completed++;
      if (p?.crown) crowns++;
    }
    const pct = Math.round((completed / pack.totalLevels) * 100);
    return `
      <div class="pack-card" data-pack="${pack.id}">
        <div class="pack-top">
          <div>
            <div class="pack-name" style="color:${pack.accentHex}">${pack.name}</div>
            <div class="pack-sub">${pack.subtitle}</div>
          </div>
          <div style="text-align:right;font-weight:800;font-size:14px;">
            <div>${completed} / ${pack.totalLevels} ⭐</div>
            <div style="font-size:12px;color:#D97706;">👑 ${crowns}</div>
          </div>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width:${pct}%;background:${pack.accentHex}"></div>
        </div>
      </div>
    `;
  }).join('');

  app.innerHTML = `
    <div class="screen">
      <div class="header">
        <button id="btn-back" class="icon-btn">←</button>
        <div class="header-title">Level Packs</div>
        <div style="width:40px"></div>
      </div>
      <div class="scroll-list">${cardsHtml}</div>
    </div>
  `;

  document.getElementById('btn-back')!.onclick = () => {
    currentScreen = 'home';
    render();
  };

  document.querySelectorAll('.pack-card').forEach((el) => {
    el.addEventListener('click', () => {
      selectedPackId = Number((el as HTMLElement).dataset.pack);
      currentScreen = 'levels';
      render();
    });
  });
}

function renderLevels(): void {
  const pack = LEVEL_PACKS.find((p) => p.id === selectedPackId)!;
  const cellsHtml = Array.from({ length: pack.totalLevels }, (_, idx) => {
    const num = idx + 1;
    const prog = save.levels[`pack${pack.id}-${num}`];
    const unlocked = num === 1 || Boolean(save.levels[`pack${pack.id}-${num - 1}`]?.completed);
    const cls = !unlocked
      ? 'locked'
      : prog?.crown
        ? 'crown'
        : prog?.completed
          ? 'done'
          : 'current';
    const icon = !unlocked ? '🔒' : prog?.crown ? '👑' : prog?.completed ? '⭐' : '▶';
    return `
      <div class="level-cell ${cls}" data-level="${num}" data-unlocked="${unlocked}">
        <span>${num}</span>
        ${icon ? `<span class="level-badge">${icon}</span>` : ''}
      </div>
    `;
  }).join('');

  app.innerHTML = `
    <div class="screen">
      <div class="header">
        <button id="btn-back" class="icon-btn">←</button>
        <div class="header-title" style="color:${pack.accentHex}">${pack.name}</div>
        <div style="width:40px"></div>
      </div>
      <div class="level-grid">${cellsHtml}</div>
    </div>
  `;

  document.getElementById('btn-back')!.onclick = () => {
    currentScreen = 'packs';
    render();
  };

  document.querySelectorAll('.level-cell').forEach((el) => {
    el.addEventListener('click', () => {
      const htmlEl = el as HTMLElement;
      if (htmlEl.dataset.unlocked !== 'true') return;
      selectedLevelNum = Number(htmlEl.dataset.level);
      isDailyMode = false;
      currentScreen = 'play';
      render();
    });
  });
}

function renderPlay(): void {
  const today = getTodayStr();
  const level = isDailyMode
    ? generateLevel(0, 1, today)
    : generateLevel(selectedPackId, selectedLevelNum);

  const prog = save.levels[level.id];
  const bestText = prog?.bestMoves ? String(prog.bestMoves) : '-';
  const titleText = isDailyMode ? 'Daily Challenge' : `Level ${level.levelNumber}`;

  app.innerHTML = `
    <div class="screen">
      <div class="header">
        <button id="btn-back" class="icon-btn">←</button>
        <div class="header-title">
          <span>${titleText}</span>
          <span class="size-tag">${level.size}×${level.size}</span>
        </div>
        <div style="width:40px;text-align:right;font-size:18px;">${prog?.crown ? '👑' : prog?.completed ? '⭐' : ''}</div>
      </div>

      <div class="hud-bar">
        <div class="hud-item"><span>Flows: </span><b id="hud-flows">0/${level.pairs.length}</b></div>
        <div class="hud-item"><span>Moves: </span><b id="hud-moves">0</b> <span>/ ${bestText}</span></div>
        <div class="hud-item"><span>Pipe: </span><b id="hud-pipe">0%</b></div>
      </div>
      <div id="fill-banner" class="fill-banner">All flows connected! Fill 100% of the board to win.</div>

      <div class="board-wrap">
        <canvas id="game-canvas"></canvas>
      </div>

      <div class="controls-bar">
        <button id="btn-reset" class="ctrl-btn"><span>↺</span><span>Reset</span></button>
        <button id="btn-hint" class="ctrl-btn"><span>💡 <b id="hint-count">${save.hints}</b></span><span>Hint</span></button>
        <button id="btn-prev" class="ctrl-btn" ${isDailyMode || selectedLevelNum <= 1 ? 'disabled' : ''}><span>◀</span><span>Prev</span></button>
        <button id="btn-next" class="ctrl-btn" ${isDailyMode || selectedLevelNum >= 200 || !prog?.completed ? 'disabled' : ''}><span>▶</span><span>Next</span></button>
      </div>
    </div>
  `;

  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  boardInstance = new BoardCanvas(
    canvas,
    level,
    {
      onHudUpdate: (stats) => {
        const f = document.getElementById('hud-flows');
        const m = document.getElementById('hud-moves');
        const p = document.getElementById('hud-pipe');
        if (f) f.textContent = `${stats.flows}/${stats.totalFlows}`;
        if (m) m.textContent = String(stats.moves);
        if (p) p.textContent = `${stats.pipePercent}%`;
        const banner = document.getElementById('fill-banner');
        if (banner) {
          banner.classList.toggle('show', stats.flows === stats.totalFlows && stats.pipePercent < 100);
        }
      },
      onWin: (moves) => {
        save = recordLevelWin(save, level.id, moves, level.pairs.length, isDailyMode, today);
        const { stars } = getTotals();
        maybeShowInterstitial(stars);
        showWinModal(moves, level.pairs.length);
      },
    },
    save.settings.colorblindShapes
  );

  const onResize = () => boardInstance?.resize();
  window.addEventListener('resize', onResize, { once: false });

  document.getElementById('btn-back')!.onclick = () => {
    window.removeEventListener('resize', onResize);
    currentScreen = isDailyMode ? 'home' : 'levels';
    render();
  };

  document.getElementById('btn-reset')!.onclick = () => boardInstance?.reset();

  document.getElementById('btn-hint')!.onclick = async () => {
    if (save.hints <= 0) {
      const earned = await showRewardedAd();
      if (earned) {
        save.hints += 2;
        persistSaveData(save);
        const hc = document.getElementById('hint-count');
        if (hc) hc.textContent = String(save.hints);
      }
      return;
    }
    if (boardInstance?.applyHint()) {
      save.hints -= 1;
      persistSaveData(save);
      const hc = document.getElementById('hint-count');
      if (hc) hc.textContent = String(save.hints);
    }
  };

  document.getElementById('btn-prev')!.onclick = () => {
    if (!isDailyMode && selectedLevelNum > 1) {
      selectedLevelNum--;
      render();
    }
  };

  document.getElementById('btn-next')!.onclick = () => {
    if (!isDailyMode && selectedLevelNum < 200 && save.levels[level.id]?.completed) {
      selectedLevelNum++;
      render();
    }
  };
}

function showWinModal(moves: number, numPairs: number): void {
  const isPerfect = moves <= numPairs;
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-card">
      <div style="font-size:44px;">${isPerfect ? '👑' : '🎉'}</div>
      <h2 class="modal-title">${isPerfect ? 'Perfect!' : 'Congratulations!'}</h2>
      <p class="modal-sub">Solved in ${moves} moves${isPerfect ? ' (Gold Crown!)' : ''}</p>
      <div class="modal-actions">
        ${!isDailyMode && selectedLevelNum < 200 ? '<button id="modal-next" class="btn btn-primary">Next Level ▶</button>' : ''}
        <button id="modal-reward" class="btn btn-card" style="justify-content:center;color:#D97706;border-color:#FCD34D;background:#FFFBEB;">🎬 Watch Ad (+2 Hints)</button>
        <button id="modal-replay" class="btn btn-card" style="justify-content:center">Replay</button>
        <button id="modal-home" class="btn btn-card" style="justify-content:center">Back to Levels</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  const close = () => modal.remove();

  const nextBtn = document.getElementById('modal-next');
  if (nextBtn) {
    nextBtn.onclick = () => {
      close();
      selectedLevelNum++;
      render();
    };
  }
  const rewardBtn = document.getElementById('modal-reward') as HTMLButtonElement | null;
  if (rewardBtn) {
    rewardBtn.onclick = async () => {
      rewardBtn.disabled = true;
      rewardBtn.textContent = 'Loading Ad...';
      const earned = await showRewardedAd();
      if (earned) {
        save.hints += 2;
        persistSaveData(save);
        rewardBtn.textContent = '✓ +2 Hints Added!';
        const hc = document.getElementById('hint-count');
        if (hc) hc.textContent = String(save.hints);
      } else {
        rewardBtn.disabled = false;
        rewardBtn.textContent = '🎬 Watch Ad (+2 Hints)';
      }
    };
  }
  document.getElementById('modal-replay')!.onclick = () => {
    close();
    boardInstance?.reset();
  };
  document.getElementById('modal-home')!.onclick = () => {
    close();
    currentScreen = isDailyMode ? 'home' : 'levels';
    render();
  };
}

function renderSettings(): void {
  app.innerHTML = `
    <div class="screen">
      <div class="header">
        <button id="btn-back" class="icon-btn">←</button>
        <div class="header-title">Settings</div>
        <div style="width:40px"></div>
      </div>
      <div class="scroll-list">
        <div class="setting-row">
          <span>Sound Effects</span>
          <button id="tog-sound" class="toggle ${save.settings.soundEnabled ? 'on' : ''}"></button>
        </div>
        <div class="setting-row">
          <span>Haptic Feedback</span>
          <button id="tog-haptics" class="toggle ${save.settings.hapticsEnabled ? 'on' : ''}"></button>
        </div>
        <div class="setting-row">
          <span>Colorblind Shapes</span>
          <button id="tog-shapes" class="toggle ${save.settings.colorblindShapes ? 'on' : ''}"></button>
        </div>
        <div class="setting-row">
          <span>Daily Reminders (3/day)</span>
          <button id="tog-notif" class="toggle ${save.settings.notificationsEnabled ? 'on' : ''}"></button>
        </div>
      </div>
    </div>
  `;

  document.getElementById('btn-back')!.onclick = () => {
    currentScreen = 'home';
    render();
  };

  document.getElementById('tog-sound')!.onclick = () => {
    save = updateSettings(save, { soundEnabled: !save.settings.soundEnabled });
    setFeedbackSettings(save.settings.soundEnabled, save.settings.hapticsEnabled);
    renderSettings();
  };

  document.getElementById('tog-haptics')!.onclick = () => {
    save = updateSettings(save, { hapticsEnabled: !save.settings.hapticsEnabled });
    setFeedbackSettings(save.settings.soundEnabled, save.settings.hapticsEnabled);
    renderSettings();
  };

  document.getElementById('tog-shapes')!.onclick = () => {
    save = updateSettings(save, { colorblindShapes: !save.settings.colorblindShapes });
    renderSettings();
  };

  document.getElementById('tog-notif')!.onclick = () => {
    save = updateSettings(save, { notificationsEnabled: !save.settings.notificationsEnabled });
    syncDailyNotifications(save.settings.notificationsEnabled);
    renderSettings();
  };
}

render();
