import { BUILTIN_MISSIONS, LEVELS, getLevelForXp } from './data/missions.js';
import {
  clearAllMedia,
  compressImageFile,
  getDefaultState,
  loadImage,
  loadState,
  saveImage,
  saveState
} from './services/storage.js';
import { GpsTracker, formatDuration } from './services/tracker.js';
import { getMissionIllustration } from './ui/illustrations.js';

let state = loadState();
let currentTab = 'quests';
let currentFilter = 'all';
let deferredInstallPrompt = null;
let pendingProofDataUrl = null;
let timerInterval = null;
let gpsTracker = null;
let gpsStatusText = 'GPS Standby';

// DOM refs
const els = {
  hudLevel: document.getElementById('hud-level'),
  hudPlayerName: document.getElementById('hud-player-name'),
  hudRankBadge: document.getElementById('hud-rank-badge'),
  hudXpTrack: document.getElementById('hud-xp-track'),
  hudXpFill: document.getElementById('hud-xp-fill'),
  hudXpText: document.getElementById('hud-xp-text'),
  hudCompleted: document.getElementById('hud-completed-count'),
  hudTotalKm: document.getElementById('hud-total-km'),
  hudBadges: document.getElementById('hud-badges-count'),
  btnInstall: document.getElementById('btn-install-pwa'),
  questsList: document.getElementById('quests-list'),
  questFilters: document.getElementById('quest-filters'),
  activeContainer: document.getElementById('active-mission-container'),
  journalList: document.getElementById('journal-list'),
  profileContainer: document.getElementById('profile-container'),
  navActiveDot: document.getElementById('nav-active-dot'),
  modalMission: document.getElementById('modal-mission'),
  modalMissionBody: document.getElementById('modal-mission-body'),
  modalForge: document.getElementById('modal-forge'),
  modalForgeBody: document.getElementById('modal-forge-body'),
  modalLevelup: document.getElementById('modal-levelup'),
  modalLevelupBody: document.getElementById('modal-levelup-body'),
  toast: document.getElementById('toast')
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getAllMissions() {
  return [...BUILTIN_MISSIONS, ...(state.customMissions || [])];
}

function getMissionById(id) {
  return getAllMissions().find((m) => m.id === id) || null;
}

function isMissionCompleted(id) {
  return state.completed.some((c) => c.missionId === id);
}

let toastTimer = null;
function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.hidden = true;
  }, 2800);
}

function switchTab(tab) {
  currentTab = tab;
  document.querySelectorAll('.tab-view').forEach((v) => {
    v.classList.toggle('active', v.id === `view-${tab}`);
  });
  document.querySelectorAll('.nav-item').forEach((n) => {
    n.classList.toggle('active', n.dataset.tab === tab);
  });
  renderCurrentView();
}

function renderHud() {
  const { current, next } = getLevelForXp(state.xp);
  els.hudLevel.textContent = current.level;
  els.hudPlayerName.textContent = state.playerName;
  els.hudRankBadge.textContent = current.rank;

  if (next) {
    const span = next.xpRequired - current.xpRequired;
    const gained = state.xp - current.xpRequired;
    const pct = Math.min(100, Math.max(0, Math.round((gained / span) * 100)));
    els.hudXpFill.style.width = `${pct}%`;
    els.hudXpTrack.setAttribute('aria-valuenow', String(pct));
    els.hudXpText.textContent = `${state.xp} / ${next.xpRequired} XP`;
  } else {
    els.hudXpFill.style.width = '100%';
    els.hudXpTrack.setAttribute('aria-valuenow', '100');
    els.hudXpText.textContent = `${state.xp} XP (MAX)`;
  }

  els.hudCompleted.textContent = state.completed.length;
  els.hudTotalKm.textContent = state.totalKm.toFixed(1);
  els.hudBadges.textContent = state.earnedBadges.length;
  els.navActiveDot.hidden = !state.activeMission;
}

function renderQuests() {
  const { current } = getLevelForXp(state.xp);
  const playerLevel = current.level;
  const missions = getAllMissions().filter((m) => {
    if (currentFilter === 'all') return true;
    if (currentFilter === 'available') return m.levelRequired <= playerLevel && !isMissionCompleted(m.id);
    if (currentFilter === 'custom') return Boolean(m.isCustom);
    return m.category === currentFilter;
  });

  if (missions.length === 0) {
    els.questsList.innerHTML = `
      <div class="empty-state">
        <span class="emoji">🗺️</span>
        <h3>No missions match this filter</h3>
        <p class="muted">Try another filter or forge your own custom real-life mission.</p>
      </div>`;
    return;
  }

  // Group by required level
  const byLevel = new Map();
  for (const m of missions) {
    const lvl = m.levelRequired;
    if (!byLevel.has(lvl)) byLevel.set(lvl, []);
    byLevel.get(lvl).push(m);
  }
  const sortedLevels = [...byLevel.keys()].sort((a, b) => a - b);

  let html = '';
  for (const lvl of sortedLevels) {
    const unlocked = lvl <= playerLevel;
    const tierInfo = LEVELS.find((t) => t.level === lvl);
    html += `
      <div class="tier-heading ${unlocked ? 'unlocked' : ''}">
        <span>Level ${lvl} ${tierInfo ? `· ${escapeHtml(tierInfo.rank)}` : ''}</span>
        <span>${unlocked ? 'Unlocked' : `Unlocks at LVL ${lvl}`}</span>
      </div>`;

    for (const m of byLevel.get(lvl)) {
      const done = isMissionCompleted(m.id);
      const isActive = state.activeMission?.missionId === m.id;
      const locked = !unlocked;
      const cardClass = [
        'quest-card',
        isActive ? 'is-active' : '',
        locked ? 'is-locked' : '',
        done ? 'is-completed' : ''
      ]
        .filter(Boolean)
        .join(' ');

      html += `
        <article class="${cardClass}" data-mission-id="${escapeHtml(m.id)}" tabindex="0" role="button">
          <div class="quest-badges">
            <span class="badge badge-level">LVL ${m.levelRequired}</span>
            <span class="badge badge-cat">${escapeHtml(m.categoryLabel)}</span>
            <span class="badge badge-xp">+${m.xp} XP</span>
            ${isActive ? '<span class="badge badge-active">● Active</span>' : ''}
            ${done ? '<span class="badge badge-done">✓ Completed</span>' : ''}
            ${locked ? '<span class="badge badge-locked">🔒 Locked</span>' : ''}
          </div>
          <h3 class="quest-title">${escapeHtml(m.title)}</h3>
          <p class="quest-desc">${escapeHtml(m.description)}</p>
          <div class="quest-meta-row">
            <span>📍 ${escapeHtml(m.location)}</span>
            <span>${m.targetKm > 0 ? `🥾 ${m.targetKm} km` : `${m.badge.icon} ${escapeHtml(m.badge.name)}`}</span>
          </div>
        </article>`;
    }
  }

  els.questsList.innerHTML = html;
  els.questsList.querySelectorAll('.quest-card').forEach((card) => {
    card.addEventListener('click', () => openMissionModal(card.dataset.missionId));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openMissionModal(card.dataset.missionId);
      }
    });
  });
}

async function getReferenceVisualHtml(mission) {
  if (mission.refImageId) {
    const dataUrl = await loadImage(mission.refImageId);
    if (dataUrl) {
      return `<img src="${dataUrl}" alt="Reference visual for ${escapeHtml(mission.title)}" />`;
    }
  }
  return getMissionIllustration(mission.illustration);
}

async function openMissionModal(missionId) {
  const mission = getMissionById(missionId);
  if (!mission) return;
  const { current } = getLevelForXp(state.xp);
  const locked = mission.levelRequired > current.level;
  const isActive = state.activeMission?.missionId === mission.id;
  const done = isMissionCompleted(mission.id);
  const visualHtml = await getReferenceVisualHtml(mission);

  els.modalMissionBody.innerHTML = `
    <div class="quest-badges">
      <span class="badge badge-level">Requires LVL ${mission.levelRequired}</span>
      <span class="badge badge-cat">${escapeHtml(mission.categoryLabel)}</span>
      <span class="badge badge-xp">+${mission.xp} XP</span>
      <span class="badge badge-done">${mission.badge.icon} ${escapeHtml(mission.badge.name)}</span>
    </div>
    <h2 id="modal-mission-title" style="margin:6px 0 4px;">${escapeHtml(mission.title)}</h2>
    <p class="muted" style="margin:0 0 10px;">📍 ${escapeHtml(mission.location)}${mission.targetKm > 0 ? ` · Target: ${mission.targetKm} km` : ''}</p>

    <div class="blueprint-box">
      ${visualHtml}
      <div class="blueprint-caption">${escapeHtml(mission.blueprintCaption)}</div>
    </div>

    <p style="font-size:14px; margin:10px 0;">${escapeHtml(mission.description)}</p>

    <div style="background:rgba(251,191,36,0.08); border:1px solid rgba(251,191,36,0.25); border-radius:12px; padding:10px 12px; font-size:12.5px; color:#fde68a; margin-bottom:12px;">
      <strong>Field Safety:</strong> ${escapeHtml(mission.safetyTip)}
    </div>

    <div style="font-size:12px; font-weight:700; color:var(--text-secondary); margin-bottom:6px;">Mission Steps</div>
    <ul style="margin:0 0 16px; padding-left:18px; font-size:13px; color:var(--text-secondary);">
      ${mission.steps.map((s) => `<li style="margin-bottom:4px;">${escapeHtml(s)}</li>`).join('')}
    </ul>

    <div class="row-gap" style="flex-direction:column;">
      ${
        locked
          ? `<button class="btn-secondary" disabled>🔒 Reach Level ${mission.levelRequired} to Unlock</button>`
          : isActive
            ? `<button class="btn-gold" id="btn-go-active">Open Active Cockpit →</button>`
            : `<button class="btn-primary" id="btn-accept-mission">${done ? 'Replay Mission' : 'Accept & Start Mission'}</button>`
      }
      ${
        mission.isCustom
          ? `<button class="btn-secondary" id="btn-share-custom">Copy Shareable Quest Code</button>`
          : ''
      }
      <button class="btn-secondary" id="btn-close-mission">Close</button>
    </div>
  `;

  els.modalMission.hidden = false;

  document.getElementById('btn-close-mission').onclick = () => {
    els.modalMission.hidden = true;
  };
  const goActive = document.getElementById('btn-go-active');
  if (goActive) {
    goActive.onclick = () => {
      els.modalMission.hidden = true;
      switchTab('active');
    };
  }
  const acceptBtn = document.getElementById('btn-accept-mission');
  if (acceptBtn) {
    acceptBtn.onclick = () => {
      startMission(mission);
      els.modalMission.hidden = true;
      switchTab('active');
    };
  }
  const shareBtn = document.getElementById('btn-share-custom');
  if (shareBtn) {
    shareBtn.onclick = async () => {
      const payload = { ...mission };
      delete payload.refImageId;
      const code = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
      try {
        await navigator.clipboard.writeText(code);
        showToast('Quest code copied! Friends can import it in Forge.');
      } catch {
        prompt('Copy this Quest Code:', code);
      }
    };
  }
}

function startMission(mission) {
  stopLiveTracking();
  pendingProofDataUrl = null;
  state.activeMission = {
    missionId: mission.id,
    startedAt: Date.now(),
    elapsedSec: 0,
    trackedKm: 0,
    manualKm: 0,
    checks: mission.steps.map(() => false),
    coords: null,
    isTimerRunning: true
  };
  saveState(state);
  startMissionTimer();
  renderHud();
  showToast(`Mission accepted: ${mission.title}`);
}

function startMissionTimer() {
  clearInterval(timerInterval);
  if (!state.activeMission || !state.activeMission.isTimerRunning) return;
  timerInterval = setInterval(() => {
    if (!state.activeMission || !state.activeMission.isTimerRunning) {
      clearInterval(timerInterval);
      return;
    }
    state.activeMission.elapsedSec += 1;
    if (state.activeMission.elapsedSec % 5 === 0) {
      saveState(state);
    }
    const timerEl = document.getElementById('cockpit-timer');
    if (timerEl) {
      timerEl.textContent = formatDuration(state.activeMission.elapsedSec);
    }
  }, 1000);
}

function stopLiveTracking() {
  clearInterval(timerInterval);
  if (gpsTracker) {
    gpsTracker.stop();
  }
  gpsStatusText = 'GPS Standby';
}

async function renderActiveMission() {
  const active = state.activeMission;
  if (!active) {
    els.activeContainer.innerHTML = `
      <div class="empty-state">
        <span class="emoji">🧭</span>
        <h2 style="margin:0 0 6px;">No Active Mission</h2>
        <p class="muted" style="margin:0 0 16px;">Pick a real-life challenge from the Quests board to start tracking your timer, GPS distance, and photo proof.</p>
        <button class="btn-primary" id="btn-browse-quests">Browse Quests</button>
      </div>`;
    document.getElementById('btn-browse-quests').onclick = () => switchTab('quests');
    return;
  }

  const mission = getMissionById(active.missionId);
  if (!mission) {
    state.activeMission = null;
    saveState(state);
    renderActiveMission();
    return;
  }

  const totalMissionKm = active.trackedKm + (active.manualKm || 0);
  const visualHtml = await getReferenceVisualHtml(mission);
  const checksDone = active.checks.filter(Boolean).length;

  els.activeContainer.innerHTML = `
    <div class="cockpit-card">
      <div class="quest-badges">
        <span class="badge badge-active">● In Progress</span>
        <span class="badge badge-xp">+${mission.xp} XP</span>
        <span class="badge badge-level">${mission.badge.icon} ${escapeHtml(mission.badge.name)}</span>
      </div>
      <h2 style="margin:6px 0 4px;">${escapeHtml(mission.title)}</h2>
      <p class="muted" style="margin:0 0 10px;">📍 ${escapeHtml(mission.location)}</p>

      <div class="tracker-grid">
        <div class="tracker-metric">
          <span class="val" id="cockpit-timer">${formatDuration(active.elapsedSec)}</span>
          <span class="lbl">Elapsed</span>
        </div>
        <div class="tracker-metric">
          <span class="val" id="cockpit-km">${totalMissionKm.toFixed(2)}</span>
          <span class="lbl">${mission.targetKm > 0 ? `/ ${mission.targetKm} km` : 'km Walked'}</span>
        </div>
        <div class="tracker-metric">
          <span class="val">${checksDone}/${mission.steps.length}</span>
          <span class="lbl">Steps Done</span>
        </div>
      </div>

      <div class="row-gap" style="margin-bottom:10px;">
        <button class="btn-secondary" id="btn-toggle-timer">${active.isTimerRunning ? '⏸ Pause Timer' : '▶ Resume Timer'}</button>
        <button class="btn-secondary" id="btn-toggle-gps">${gpsTracker?.isRunning ? '📡 Stop GPS' : '📡 Track GPS'}</button>
      </div>
      <div style="font-size:12px; color:var(--text-secondary); margin-bottom:8px;" id="gps-status-line">
        Status: ${escapeHtml(gpsStatusText)}${active.coords ? ` · Pin: ${active.coords.lat}, ${active.coords.lon}` : ''}
      </div>

      ${
        mission.targetKm > 0
          ? `<div class="field-group" style="margin-top:10px;">
              <label class="field-label" for="input-manual-km">Sync Smartwatch / Manual Distance (km)</label>
              <div class="row-gap">
                <input class="input" type="number" id="input-manual-km" min="0" step="0.1" value="${active.manualKm || ''}" placeholder="e.g. 12.0" />
                <button class="btn-primary-sm" id="btn-apply-km">Set km</button>
              </div>
            </div>`
          : ''
      }

      <div class="blueprint-box">
        ${visualHtml}
        <div class="blueprint-caption">${escapeHtml(mission.blueprintCaption)}</div>
      </div>

      <div class="field-label" style="margin-top:12px;">Mission Checklist</div>
      <div class="checklist">
        ${mission.steps
          .map(
            (step, idx) => `
          <label class="check-item ${active.checks[idx] ? 'checked' : ''}">
            <input type="checkbox" data-step-idx="${idx}" ${active.checks[idx] ? 'checked' : ''} />
            <span>${escapeHtml(step)}</span>
          </label>`
          )
          .join('')}
      </div>
    </div>

    <div class="cockpit-card">
      <h3 style="margin:0 0 8px;">Submit Real-Life Proof</h3>
      <p class="muted" style="margin:0 0 10px;">Take a photo of your hike, stone monument, or discovery and add field notes to claim your XP.</p>

      <label class="proof-dropzone" for="input-proof-photo">
        <div>📷 <strong>Tap to Take Photo or Upload Proof</strong></div>
        <div class="muted" style="font-size:12px; margin-top:4px;">Stored offline in your device Expedition Journal</div>
        <input id="input-proof-photo" type="file" accept="image/*" capture="environment" hidden />
        ${pendingProofDataUrl ? `<img class="proof-preview" src="${pendingProofDataUrl}" alt="Mission photo proof preview" />` : ''}
      </label>

      <div class="row-gap" style="margin-bottom:12px;">
        <button class="btn-secondary" id="btn-stamp-gps">📍 Stamp Current Location</button>
      </div>

      <div class="field-group">
        <label class="field-label" for="input-field-notes">Expedition Notes / Reflection</label>
        <textarea class="textarea" id="input-field-notes" placeholder="How was the trail? What did you build or discover?"></textarea>
      </div>

      <button class="btn-gold" id="btn-complete-mission">🏆 Complete Mission (+${mission.xp} XP)</button>
      <div style="margin-top:10px; text-align:center;">
        <button class="btn-danger" id="btn-abandon-mission">Abandon Mission</button>
      </div>
    </div>
  `;

  // Bind cockpit controls
  document.getElementById('btn-toggle-timer').onclick = () => {
    state.activeMission.isTimerRunning = !state.activeMission.isTimerRunning;
    saveState(state);
    if (state.activeMission.isTimerRunning) startMissionTimer();
    else clearInterval(timerInterval);
    renderActiveMission();
  };

  document.getElementById('btn-toggle-gps').onclick = () => {
    if (gpsTracker && gpsTracker.isRunning) {
      gpsTracker.stop();
      gpsStatusText = 'GPS Paused';
      renderActiveMission();
      return;
    }
    gpsTracker = new GpsTracker({
      onUpdate: ({ point, deltaKm, accuracy }) => {
        if (!state.activeMission) return;
        state.activeMission.trackedKm += deltaKm;
        state.activeMission.coords = { lat: Number(point.lat.toFixed(5)), lon: Number(point.lon.toFixed(5)) };
        saveState(state);
        gpsStatusText = `GPS Active (±${Math.round(accuracy)}m)`;
        const kmEl = document.getElementById('cockpit-km');
        if (kmEl) {
          kmEl.textContent = (state.activeMission.trackedKm + (state.activeMission.manualKm || 0)).toFixed(2);
        }
        const statusEl = document.getElementById('gps-status-line');
        if (statusEl) {
          statusEl.textContent = `Status: ${gpsStatusText} · Pin: ${state.activeMission.coords.lat}, ${state.activeMission.coords.lon}`;
        }
      },
      onError: (errMsg) => {
        gpsStatusText = `GPS Error: ${errMsg}`;
        showToast(errMsg);
        renderActiveMission();
      }
    });
    if (gpsTracker.start()) {
      gpsStatusText = 'Acquiring GPS satellites...';
      renderActiveMission();
    }
  };

  const applyKmBtn = document.getElementById('btn-apply-km');
  if (applyKmBtn) {
    applyKmBtn.onclick = () => {
      const val = parseFloat(document.getElementById('input-manual-km').value);
      if (Number.isNaN(val) || val < 0) {
        showToast('Enter a valid distance in km');
        return;
      }
      state.activeMission.manualKm = val;
      saveState(state);
      renderActiveMission();
      showToast(`Distance synced: ${val.toFixed(1)} km`);
    };
  }

  els.activeContainer.querySelectorAll('input[data-step-idx]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const idx = Number(cb.dataset.stepIdx);
      state.activeMission.checks[idx] = cb.checked;
      saveState(state);
      renderActiveMission();
    });
  });

  document.getElementById('input-proof-photo').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      pendingProofDataUrl = await compressImageFile(file);
      renderActiveMission();
      showToast('Photo proof attached!');
    } catch {
      showToast('Could not process that image.');
    }
  });

  document.getElementById('btn-stamp-gps').onclick = async () => {
    try {
      const coords = await GpsTracker.getSingleFix();
      state.activeMission.coords = coords;
      saveState(state);
      showToast(`Location stamped: ${coords.lat}, ${coords.lon}`);
      renderActiveMission();
    } catch (err) {
      showToast(err.message || 'Location unavailable');
    }
  };

  document.getElementById('btn-complete-mission').onclick = () => completeActiveMission(mission);

  document.getElementById('btn-abandon-mission').onclick = () => {
    if (!confirm('Abandon your current active mission progress?')) return;
    stopLiveTracking();
    pendingProofDataUrl = null;
    state.activeMission = null;
    saveState(state);
    renderHud();
    renderActiveMission();
    showToast('Mission abandoned.');
  };
}

async function completeActiveMission(mission) {
  const active = state.activeMission;
  if (!active) return;

  const notes = document.getElementById('input-field-notes')?.value.trim() || '';
  const kmLogged = Number((active.trackedKm + (active.manualKm || 0)).toFixed(2));
  const entryId = `log_${Date.now()}`;
  let photoId = null;

  if (pendingProofDataUrl) {
    photoId = `photo_${entryId}`;
    await saveImage(photoId, pendingProofDataUrl);
  }

  const prevLevel = getLevelForXp(state.xp).current.level;
  state.xp += mission.xp;
  state.totalKm = Number((state.totalKm + kmLogged).toFixed(2));

  const alreadyHasBadge = state.earnedBadges.some((b) => b.name === mission.badge.name);
  if (!alreadyHasBadge) {
    state.earnedBadges.push({
      icon: mission.badge.icon,
      name: mission.badge.name,
      missionId: mission.id,
      earnedAt: new Date().toISOString()
    });
  }

  state.completed.unshift({
    id: entryId,
    missionId: mission.id,
    title: mission.title,
    location: mission.location,
    xpEarned: mission.xp,
    kmLogged,
    durationSec: active.elapsedSec,
    completedAt: new Date().toISOString(),
    notes,
    coords: active.coords,
    photoId,
    badge: mission.badge
  });

  stopLiveTracking();
  pendingProofDataUrl = null;
  state.activeMission = null;
  saveState(state);
  renderHud();

  const newLevelInfo = getLevelForXp(state.xp);
  const leveledUp = newLevelInfo.current.level > prevLevel;
  showCompletionModal(mission, leveledUp, prevLevel, newLevelInfo.current);
  switchTab('journal');
}

function showCompletionModal(mission, leveledUp, prevLevel, newTier) {
  const unlockedMissions = getAllMissions().filter((m) => m.levelRequired === newTier.level);
  els.modalLevelupBody.innerHTML = `
    <div style="font-size:48px; margin-bottom:6px;">${leveledUp ? '⚡' : mission.badge.icon}</div>
    <div style="font-size:12px; font-weight:800; letter-spacing:0.12em; color:var(--gold); text-transform:uppercase;">
      ${leveledUp ? `Level Up! LVL ${prevLevel} → LVL ${newTier.level}` : 'Mission Accomplished'}
    </div>
    <h2 style="margin:6px 0 8px;">${leveledUp ? escapeHtml(newTier.rank) : escapeHtml(mission.title)}</h2>
    <p class="muted" style="margin:0 0 14px;">
      Earned <strong>+${mission.xp} XP</strong> and badge <strong>${mission.badge.icon} ${escapeHtml(mission.badge.name)}</strong>.
    </p>
    ${
      leveledUp && unlockedMissions.length > 0
        ? `<div style="background:rgba(52,211,153,0.1); border:1px solid var(--border-accent); border-radius:14px; padding:10px 12px; text-align:left; margin-bottom:16px;">
            <div style="font-size:11px; font-weight:800; color:var(--emerald); margin-bottom:6px;">NEWLY UNLOCKED MISSIONS</div>
            ${unlockedMissions.map((m) => `<div style="font-size:13px; margin-bottom:3px;">• ${escapeHtml(m.title)}</div>`).join('')}
          </div>`
        : ''
    }
    <button class="btn-gold" id="btn-close-levelup">Continue Expedition</button>
  `;
  els.modalLevelup.hidden = false;
  document.getElementById('btn-close-levelup').onclick = () => {
    els.modalLevelup.hidden = true;
  };
}

async function renderJournal() {
  if (state.completed.length === 0) {
    els.journalList.innerHTML = `
      <div class="empty-state">
        <span class="emoji">📖</span>
        <h3 style="margin:0 0 6px;">Your Journal is Empty</h3>
        <p class="muted" style="margin:0;">Complete your first real-life quest to record photo proof, coordinates, and memories here.</p>
      </div>`;
    return;
  }

  const cards = await Promise.all(
    state.completed.map(async (entry) => {
      const photoUrl = entry.photoId ? await loadImage(entry.photoId) : null;
      const dateStr = new Date(entry.completedAt).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
      return `
        <article class="journal-card">
          ${photoUrl ? `<img class="journal-photo" src="${photoUrl}" alt="Photo proof for ${escapeHtml(entry.title)}" />` : ''}
          <div class="journal-body">
            <div class="journal-date">${dateStr} · ${formatDuration(entry.durationSec || 0)}${entry.kmLogged > 0 ? ` · ${entry.kmLogged} km` : ''}</div>
            <div class="quest-badges" style="margin-bottom:6px;">
              <span class="badge badge-xp">+${entry.xpEarned} XP</span>
              <span class="badge badge-done">${entry.badge?.icon || '🏅'} ${escapeHtml(entry.badge?.name || 'Completed')}</span>
            </div>
            <h3 style="margin:0 0 4px; font-size:16px;">${escapeHtml(entry.title)}</h3>
            <div class="muted" style="font-size:12px; margin-bottom:6px;">
              📍 ${escapeHtml(entry.location)}${entry.coords ? ` (${entry.coords.lat}, ${entry.coords.lon})` : ''}
            </div>
            ${entry.notes ? `<p style="margin:0; font-size:13px; color:var(--text-primary);">${escapeHtml(entry.notes)}</p>` : ''}
          </div>
        </article>`;
    })
  );

  els.journalList.innerHTML = cards.join('');
}

function renderProfile() {
  const { current } = getLevelForXp(state.xp);
  const allBadges = getAllMissions().map((m) => m.badge);
  const uniqueBadges = [];
  const seenNames = new Set();
  for (const b of allBadges) {
    if (!seenNames.has(b.name)) {
      seenNames.add(b.name);
      uniqueBadges.push(b);
    }
  }

  els.profileContainer.innerHTML = `
    <div class="profile-card">
      <h2 style="margin:0 0 10px;">Adventurer Profile</h2>
      <div class="field-group">
        <label class="field-label" for="input-player-name">Explorer Callsign</label>
        <div class="row-gap">
          <input class="input" id="input-player-name" value="${escapeHtml(state.playerName)}" maxlength="24" />
          <button class="btn-primary-sm" id="btn-save-name">Save</button>
        </div>
      </div>
      <div class="muted" style="font-size:12px;">
        Install Tip: On Android Chrome tap <strong>⋮ → Install app</strong>. On iPhone Safari tap <strong>Share → Add to Home Screen</strong> to use offline in the wild.
      </div>
    </div>

    <div class="profile-card">
      <h3 style="margin:0 0 10px;">Level Progression Roadmap</h3>
      <div class="roadmap-list">
        ${LEVELS.map((tier) => {
          const isCurrent = tier.level === current.level;
          const reached = state.xp >= tier.xpRequired;
          return `
            <div class="roadmap-row ${isCurrent ? 'current' : reached ? 'reached' : ''}">
              <div>
                <div style="font-weight:700; font-size:14px;">LVL ${tier.level} · ${escapeHtml(tier.rank)}</div>
                <div style="font-size:12px; color:var(--text-secondary);">${escapeHtml(tier.perk)}</div>
              </div>
              <span class="badge ${reached ? 'badge-xp' : 'badge-locked'}">${tier.xpRequired} XP</span>
            </div>`;
        }).join('')}
      </div>
    </div>

    <div class="profile-card">
      <h3 style="margin:0 0 10px;">Badge Trophy Case</h3>
      <div class="badges-grid">
        ${uniqueBadges
          .map((b) => {
            const owned = state.earnedBadges.some((eb) => eb.name === b.name);
            return `
              <div class="trophy-item ${owned ? '' : 'locked'}">
                <span class="trophy-icon">${b.icon}</span>
                <span class="trophy-name">${escapeHtml(b.name)}</span>
              </div>`;
          })
          .join('')}
      </div>
    </div>

    <div class="profile-card">
      <h3 style="margin:0 0 10px;">Save Data &amp; Backup</h3>
      <div class="row-gap" style="flex-direction:column;">
        <button class="btn-secondary" id="btn-export-save">⬇ Export Save File (JSON)</button>
        <label class="btn-secondary" style="cursor:pointer;">
          ⬆ Import Save File
          <input id="input-import-save" type="file" accept="application/json" hidden />
        </label>
        <button class="btn-danger" id="btn-reset-save">Reset All Progress to Level 1</button>
      </div>
    </div>
  `;

  document.getElementById('btn-save-name').onclick = () => {
    const name = document.getElementById('input-player-name').value.trim();
    if (!name) return;
    state.playerName = name;
    saveState(state);
    renderHud();
    showToast('Callsign updated!');
  };

  document.getElementById('btn-export-save').onclick = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `terraquest-save-lvl${current.level}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  document.getElementById('input-import-save').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = JSON.parse(text);
      state = { ...getDefaultState(), ...imported };
      saveState(state);
      renderHud();
      renderCurrentView();
      showToast('Save data restored!');
    } catch {
      showToast('Invalid save file.');
    }
  });

  document.getElementById('btn-reset-save').onclick = async () => {
    if (!confirm('Reset all XP, levels, journal entries, and custom missions?')) return;
    stopLiveTracking();
    state = getDefaultState();
    saveState(state);
    await clearAllMedia();
    renderHud();
    renderCurrentView();
    showToast('Reset to Level 1.');
  };
}

function openForgeModal() {
  let customRefDataUrl = null;
  els.modalForgeBody.innerHTML = `
    <h2 id="modal-forge-title" style="margin:0 0 4px;">Quest Forge</h2>
    <p class="muted" style="margin:0 0 14px;">Design a real-life mission (with an optional reference image) or paste a friend's quest code.</p>

    <div class="field-group">
      <label class="field-label" for="forge-title">Mission Title</label>
      <input class="input" id="forge-title" placeholder="e.g. Build a Driftwood Shelter at Sunset Cove" />
    </div>
    <div class="field-group">
      <label class="field-label" for="forge-location">Location</label>
      <input class="input" id="forge-location" placeholder="e.g. Aberdeen Waterfall / North Trail" />
    </div>
    <div class="row-gap">
      <div class="field-group" style="flex:1;">
        <label class="field-label" for="forge-level">Level Req.</label>
        <select class="select" id="forge-level">
          ${LEVELS.map((l) => `<option value="${l.level}">Level ${l.level}</option>`).join('')}
        </select>
      </div>
      <div class="field-group" style="flex:1;">
        <label class="field-label" for="forge-category">Category</label>
        <select class="select" id="forge-category">
          <option value="endurance">Endurance</option>
          <option value="craft">Field Craft</option>
          <option value="explore">Explore</option>
        </select>
      </div>
    </div>
    <div class="row-gap">
      <div class="field-group" style="flex:1;">
        <label class="field-label" for="forge-xp">XP Reward</label>
        <input class="input" type="number" id="forge-xp" value="200" min="50" max="1000" step="10" />
      </div>
      <div class="field-group" style="flex:1;">
        <label class="field-label" for="forge-km">Target km (optional)</label>
        <input class="input" type="number" id="forge-km" value="0" min="0" step="0.5" />
      </div>
    </div>
    <div class="field-group">
      <label class="field-label" for="forge-desc">Mission Briefing</label>
      <textarea class="textarea" id="forge-desc" placeholder="Describe what the player must do in real life..."></textarea>
    </div>
    <div class="field-group">
      <label class="field-label" for="forge-steps">Checklist Steps (one per line)</label>
      <textarea class="textarea" id="forge-steps" placeholder="Reach the destination&#10;Build or complete the challenge&#10;Take photo proof"></textarea>
    </div>
    <div class="field-group">
      <label class="field-label">Reference Example Image (optional)</label>
      <label class="proof-dropzone" for="forge-ref-img" style="display:block; padding:10px;">
        <span>🖼️ Attach Reference Image (e.g. Stone Monument Example)</span>
        <input id="forge-ref-img" type="file" accept="image/*" hidden />
        <img id="forge-ref-preview" class="proof-preview" hidden alt="Reference preview" />
      </label>
    </div>

    <div class="row-gap" style="flex-direction:column; margin-bottom:14px;">
      <button class="btn-primary" id="btn-create-custom">Create Custom Mission</button>
    </div>

    <div style="border-top:1px solid var(--border-subtle); padding-top:12px;">
      <label class="field-label" for="forge-import-code">Or Import Friend's Quest Code</label>
      <div class="row-gap">
        <input class="input" id="forge-import-code" placeholder="Paste quest code here..." />
        <button class="btn-primary-sm" id="btn-import-code">Import</button>
      </div>
    </div>

    <div style="margin-top:12px;">
      <button class="btn-secondary" id="btn-close-forge">Cancel</button>
    </div>
  `;

  els.modalForge.hidden = false;

  document.getElementById('btn-close-forge').onclick = () => {
    els.modalForge.hidden = true;
  };

  document.getElementById('forge-ref-img').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    customRefDataUrl = await compressImageFile(file, 900, 0.78);
    const preview = document.getElementById('forge-ref-preview');
    preview.src = customRefDataUrl;
    preview.hidden = false;
  });

  document.getElementById('btn-create-custom').onclick = async () => {
    const title = document.getElementById('forge-title').value.trim();
    const location = document.getElementById('forge-location').value.trim() || 'Outdoor Location';
    const levelRequired = Number(document.getElementById('forge-level').value);
    const category = document.getElementById('forge-category').value;
    const categoryLabel =
      category === 'endurance' ? 'Endurance' : category === 'craft' ? 'Field Craft' : 'Explore';
    const xp = Math.max(50, Number(document.getElementById('forge-xp').value) || 150);
    const targetKm = Math.max(0, Number(document.getElementById('forge-km').value) || 0);
    const description = document.getElementById('forge-desc').value.trim();
    const rawSteps = document
      .getElementById('forge-steps')
      .value.split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    if (!title || !description) {
      showToast('Please enter a title and briefing.');
      return;
    }

    const id = `custom_${Date.now()}`;
    let refImageId = null;
    if (customRefDataUrl) {
      refImageId = `ref_${id}`;
      await saveImage(refImageId, customRefDataUrl);
    }

    state.customMissions.push({
      id,
      isCustom: true,
      title,
      location,
      category,
      categoryLabel,
      levelRequired,
      xp,
      targetKm,
      badge: { icon: '🏴', name: 'Quest Forger' },
      illustration: 'default',
      refImageId,
      blueprintCaption: customRefDataUrl
        ? 'Custom visual reference attached by quest creator.'
        : 'Custom real-life expedition.',
      description,
      safetyTip: 'Prepare appropriate gear, water, and share your route before heading out.',
      steps: rawSteps.length > 0 ? rawSteps : ['Arrive at location', 'Complete the real-life task', 'Upload photo proof']
    });
    saveState(state);
    els.modalForge.hidden = true;
    renderQuests();
    showToast(`Forged "${title}"!`);
  };

  document.getElementById('btn-import-code').onclick = () => {
    const code = document.getElementById('forge-import-code').value.trim();
    if (!code) return;
    try {
      const mission = JSON.parse(decodeURIComponent(escape(atob(code))));
      mission.id = `imported_${Date.now()}`;
      mission.isCustom = true;
      state.customMissions.push(mission);
      saveState(state);
      els.modalForge.hidden = true;
      renderQuests();
      showToast(`Imported "${mission.title}"!`);
    } catch {
      showToast('Invalid quest code.');
    }
  };
}

function renderCurrentView() {
  if (currentTab === 'quests') renderQuests();
  else if (currentTab === 'active') renderActiveMission();
  else if (currentTab === 'journal') renderJournal();
  else if (currentTab === 'profile') renderProfile();
}

function init() {
  // Navigation tabs
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Quest filters
  els.questFilters.querySelectorAll('.chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      currentFilter = chip.dataset.filter;
      els.questFilters.querySelectorAll('.chip').forEach((c) => c.classList.toggle('active', c === chip));
      renderQuests();
    });
  });

  // Forge button
  document.getElementById('btn-open-forge').addEventListener('click', openForgeModal);

  // Backdrop click-to-close for modals
  [els.modalMission, els.modalForge, els.modalLevelup].forEach((modal) => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.hidden = true;
    });
  });

  // PWA Install Prompt
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    els.btnInstall.hidden = false;
  });

  els.btnInstall.addEventListener('click', async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    els.btnInstall.hidden = true;
  });

  // Register Service Worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  // Resume active timer if mission was running
  if (state.activeMission?.isTimerRunning) {
    startMissionTimer();
  }

  renderHud();
  renderCurrentView();
}

init();
