const ACCOUNTS_KEY = "mcc_studio_accounts_v3";
const SESSION_KEY = "mcc_studio_session_v3";
const ROOM_PREFIX = "mcc_room_live_v3_";

const OVERLAY_CUTS = [
  "1. Classic IPL Gold & Navy",
  "2. Champions Emerald Pro",
  "3. Royal Indigo Broadcast",
  "4. Super Smash Violet",
  "5. Red Striker TV",
  "6. Carbon Minimal Pro",
  "7. Sky Ocean Live",
  "8. Yellow Storm T20",
  "9. Crimson Broadcast",
  "10. Teal Arena Cut",
  "11. Blaze Orange TV",
  "12. Midnight Neon Scorebug",
  "13. Purple Crown Special",
  "14. Pitch Green Classic",
  "15. Ruby Night Live",
  "16. Sapphire Cup Cut",
  "17. Forest Trophy Edition",
  "18. Black & Gold Finale"
];

let currentUser = null;
let state = null;
let selectedTeamId = null;
let undoStack = [];
let capDraftPlayers = [];
let capSquadContext = null;
let bcChannel = null;

window.addEventListener("DOMContentLoaded", () => {
  try {
    const params = new URLSearchParams(window.location.search);

    if (params.get("overlay") === "1") {
      initOverlayMode(params);
      return;
    }

    if (params.get("squad")) {
      initCaptainPortal(params.get("squad"));
      return;
    }

    const sessionUserId = localStorage.getItem(SESSION_KEY);
    const accounts = getAccounts();
    if (sessionUserId && accounts[sessionUserId]) {
      currentUser = accounts[sessionUserId];
      loadUserWorkspace();
      if (params.get("importSquad")) {
        importSquadPayload(params.get("importSquad"), true);
        window.history.replaceState({}, document.title, window.location.pathname);
      }
      showMainApp();
    } else {
      document.getElementById("authGate").classList.remove("hidden");
    }
  } catch (err) {
    console.error("Startup recovery:", err);
    const gate = document.getElementById("authGate");
    if (gate) gate.classList.remove("hidden");
  }
});

function getAccounts() {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || "{}");
  } catch (e) {
    return {};
  }
}

function saveAccounts(accounts) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

function switchAuthTab(tab) {
  document.getElementById("authMsg").textContent = "";
  const isLogin = tab === "login";
  document.getElementById("tabLoginBtn").classList.toggle("active", isLogin);
  document.getElementById("tabSignupBtn").classList.toggle("active", !isLogin);
  document.getElementById("loginFormBox").classList.toggle("hidden", !isLogin);
  document.getElementById("signupFormBox").classList.toggle("hidden", isLogin);
}

function handleSignup() {
  const name = document.getElementById("signupNameInput").value.trim();
  const club = document.getElementById("signupClubInput").value.trim() || "Meghauna Cricket Club";
  const loginId = document.getElementById("signupIdInput").value.trim().toLowerCase();
  const pass = document.getElementById("signupPassInput").value.trim();
  const msgEl = document.getElementById("authMsg");

  if (!name || !loginId || !pass) {
    msgEl.textContent = "Please fill Name, Mobile/Email and Password.";
    return;
  }

  const accounts = getAccounts();
  if (accounts[loginId]) {
    msgEl.textContent = "This Mobile/Email is already registered. Please use Login tab.";
    switchAuthTab("login");
    document.getElementById("loginIdInput").value = loginId;
    return;
  }

  const roomCode = "MCC" + Math.floor(100 + Math.random() * 900);
  accounts[loginId] = {
    id: loginId,
    name,
    club,
    pass,
    roomCode,
    createdAt: new Date().toISOString()
  };
  saveAccounts(accounts);
  localStorage.setItem(SESSION_KEY, loginId);
  currentUser = accounts[loginId];

  state = createDefaultWorkspace(currentUser);
  saveState();
  showMainApp();
}

function handleLogin() {
  const loginId = document.getElementById("loginIdInput").value.trim().toLowerCase();
  const pass = document.getElementById("loginPassInput").value.trim();
  const msgEl = document.getElementById("authMsg");

  if (!loginId || !pass) {
    msgEl.textContent = "Please enter your Mobile/Email and Password.";
    return;
  }

  const accounts = getAccounts();
  const acc = accounts[loginId];
  if (!acc) {
    msgEl.textContent = "Account not found. Please create an account in New Sign Up.";
    return;
  }
  if (acc.pass !== pass) {
    msgEl.textContent = "Incorrect password. Please try again.";
    return;
  }

  localStorage.setItem(SESSION_KEY, loginId);
  currentUser = acc;
  loadUserWorkspace();
  showMainApp();
}

function handleLogout() {
  localStorage.removeItem(SESSION_KEY);
  currentUser = null;
  state = null;
  document.getElementById("mainApp").classList.add("hidden");
  document.getElementById("authGate").classList.remove("hidden");
}

function getUserStorageKey() {
  return "mcc_workspace_v3_" + currentUser.id;
}

function createDefaultWorkspace(user) {
  const t1Players = [
    { id: "p1", name: "Subhash", role: "BOWL", isCap: true, runs: 0, balls: 0, fours: 0, sixes: 0, wkts: 0, bRuns: 0, bBalls: 0 },
    { id: "p2", name: "Sabir", role: "BAT", isCap: false, runs: 0, balls: 0, fours: 0, sixes: 0, wkts: 0, bRuns: 0, bBalls: 0 },
    { id: "p3", name: "Guddu", role: "BAT", isCap: false, runs: 0, balls: 0, fours: 0, sixes: 0, wkts: 0, bRuns: 0, bBalls: 0 },
    { id: "p4", name: "Lokesh", role: "AR", isCap: false, runs: 0, balls: 0, fours: 0, sixes: 0, wkts: 0, bRuns: 0, bBalls: 0 }
  ];
  const t2Players = [
    { id: "p5", name: "Balram", role: "BOWL", isCap: true, runs: 0, balls: 0, fours: 0, sixes: 0, wkts: 0, bRuns: 0, bBalls: 0 },
    { id: "p6", name: "Amit", role: "BAT", isCap: false, runs: 0, balls: 0, fours: 0, sixes: 0, wkts: 0, bRuns: 0, bBalls: 0 },
    { id: "p7", name: "Rakesh", role: "AR", isCap: false, runs: 0, balls: 0, fours: 0, sixes: 0, wkts: 0, bRuns: 0, bBalls: 0 },
    { id: "p8", name: "Sonu", role: "WK", isCap: false, runs: 0, balls: 0, fours: 0, sixes: 0, wkts: 0, bRuns: 0, bBalls: 0 }
  ];

  const defaultTourney = {
    id: "tr_2026_1",
    name: "Swatantrata Senani Cup",
    year: "2026",
    teams: [
      { id: "t1", name: "Meghauna Royals", code: "MCC", color: "#2563eb", players: t1Players },
      { id: "t2", name: "Kaukraha Warriors", code: "KKR", color: "#f59e0b", players: t2Players }
    ],
    matches: []
  };

  return {
    roomCode: user.roomCode || "MCC01",
    activeTourneyId: defaultTourney.id,
    tournaments: [defaultTourney],
    overlayCut: 1,
    overlayBg: "transparent",
    featureCard: "none",
    popup: null,
    liveMatch: {
      batTeamId: "t1",
      bowlTeamId: "t2",
      innings: 1,
      maxOvers: 10,
      runs: 0,
      wickets: 0,
      legalBalls: 0,
      target: null,
      strikerId: "p1",
      nonStrikerId: "p2",
      bowlerId: "p5",
      pshipRuns: 0,
      pshipBalls: 0,
      freeHit: false,
      recentBalls: [],
      innBatStats: {},
      innBowlStats: {}
    }
  };
}

function loadUserWorkspace() {
  try {
    const raw = localStorage.getItem(getUserStorageKey());
    state = raw ? JSON.parse(raw) : createDefaultWorkspace(currentUser);
  } catch (e) {
    state = createDefaultWorkspace(currentUser);
  }
  const tr = getActiveTournament();
  if (tr && tr.teams.length > 0) {
    selectedTeamId = tr.teams[0].id;
  }
  initSyncChannel();
  saveState();
}

function saveState() {
  if (!currentUser || !state) return;
  try {
    localStorage.setItem(getUserStorageKey(), JSON.stringify(state));
    broadcastLiveState();
  } catch (e) {
    console.error("Save error:", e);
  }
}

function initSyncChannel() {
  if (!state) return;
  if ("BroadcastChannel" in window) {
    bcChannel = new BroadcastChannel(ROOM_PREFIX + state.roomCode);
  }
}

function broadcastLiveState() {
  if (!state) return;
  const tr = getActiveTournament();
  const payload = {
    updatedAt: Date.now(),
    roomCode: state.roomCode,
    tourneyName: tr ? `${tr.name} (${tr.year})` : "Swatantrata Senani Cup",
    overlayCut: state.overlayCut || 1,
    overlayBg: state.overlayBg || "transparent",
    featureCard: state.featureCard || "none",
    popup: state.popup || null,
    liveMatch: state.liveMatch,
    teams: tr ? tr.teams : [],
    matches: tr ? tr.matches : [],
    allTournaments: state.tournaments
  };

  try {
    localStorage.setItem(ROOM_PREFIX + state.roomCode, JSON.stringify(payload));
  } catch (e) {}

  if (bcChannel) {
    try {
      bcChannel.postMessage(payload);
    } catch (e) {}
  }
}

function getActiveTournament() {
  return state.tournaments.find(t => t.id === state.activeTourneyId) || state.tournaments[0];
}

function showMainApp() {
  document.getElementById("authGate").classList.add("hidden");
  document.getElementById("mainApp").classList.remove("hidden");
  document.getElementById("hdrUserName").textContent = currentUser.name;
  renderAll();
}

function switchScreen(num, btnEl) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.getElementById("screen" + num).classList.add("active");
  document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));
  if (btnEl) btnEl.classList.add("active");
  renderAll();
}

function renderAll() {
  renderScreen1();
  renderScreen2();
  renderScreen3();
  renderScreen4();
}

/* ---------- SCREEN 1: TOURNAMENTS, TEAMS & CAPTAIN LINKS ---------- */
function renderScreen1() {
  const tr = getActiveTournament();
  if (!tr) return;

  document.getElementById("activeTourneyTitle").textContent = `${tr.name} (${tr.year})`;
  document.getElementById("roomCodeBadge").textContent = state.roomCode;

  const sel = document.getElementById("tourneySelect");
  sel.innerHTML = state.tournaments
    .map(t => `<option value="${t.id}" ${t.id === tr.id ? "selected" : ""}>[${t.year}] ${t.name}</option>`)
    .join("");

  const teamsList = document.getElementById("teamsList");
  teamsList.innerHTML = tr.teams
    .map(team => {
      const isSel = team.id === selectedTeamId;
      return `
        <div class="list-item ${isSel ? "selected" : ""}" onclick="selectTeam('${team.id}')">
          <div>
            <div class="item-title">
              <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${team.color};margin-right:6px;"></span>
              ${team.name} (${team.code})
            </div>
            <div class="item-sub">${team.players.length} Players in Squad</div>
          </div>
          <div class="item-actions" onclick="event.stopPropagation()">
            <button class="btn btn-dark btn-sm" onclick="copyCaptainLink('${team.id}')">📋 Captain Link</button>
            <button class="btn btn-red btn-sm" onclick="deleteTeam('${team.id}')">🗑️</button>
          </div>
        </div>
      `;
    })
    .join("");

  const activeTeam = tr.teams.find(t => t.id === selectedTeamId) || tr.teams[0];
  if (activeTeam) {
    selectedTeamId = activeTeam.id;
    document.getElementById("selectedTeamRosterTitle").textContent = `${activeTeam.name} Roster (${activeTeam.players.length})`;
    document.getElementById("rosterList").innerHTML = activeTeam.players
      .map(
        p => `
        <div class="list-item">
          <div>
            <div class="item-title">${p.name} ${p.isCap ? "(C)" : ""}</div>
            <div class="item-sub">${p.role} • Runs: ${p.runs} • Wkts: ${p.wkts}</div>
          </div>
          <button class="btn btn-dark btn-sm" onclick="removePlayer('${activeTeam.id}', '${p.id}')">✕</button>
        </div>
      `
      )
      .join("");
  }
}

function toggleNewTourneyForm() {
  document.getElementById("newTourneyBox").classList.toggle("hidden");
}

function createTournament() {
  const name = document.getElementById("newTourneyName").value.trim() || "Swatantrata Senani Cup";
  const year = document.getElementById("newTourneyYear").value.trim() || "2026";
  const newTr = {
    id: "tr_" + Date.now(),
    name,
    year,
    teams: [
      { id: "t_" + Date.now() + "_1", name: "Meghauna Royals", code: "MCC", color: "#2563eb", players: [] },
      { id: "t_" + Date.now() + "_2", name: "Challenger XI", code: "CHG", color: "#f59e0b", players: [] }
    ],
    matches: []
  };
  state.tournaments.unshift(newTr);
  state.activeTourneyId = newTr.id;
  selectedTeamId = newTr.teams[0].id;
  document.getElementById("newTourneyBox").classList.add("hidden");
  saveState();
  renderAll();
}

function switchTournament(tourneyId) {
  state.activeTourneyId = tourneyId;
  const tr = getActiveTournament();
  if (tr && tr.teams.length > 0) selectedTeamId = tr.teams[0].id;
  saveState();
  renderAll();
}

function selectTeam(teamId) {
  selectedTeamId = teamId;
  renderScreen1();
}

function addTeam() {
  const name = document.getElementById("teamNameInput").value.trim();
  const code = (document.getElementById("teamCodeInput").value.trim() || name.slice(0, 3)).toUpperCase();
  const color = document.getElementById("teamColorInput").value;
  if (!name) return alert("Please enter Team Full Name.");

  const tr = getActiveTournament();
  const newTeam = {
    id: "team_" + Date.now(),
    name,
    code,
    color,
    players: []
  };
  tr.teams.push(newTeam);
  selectedTeamId = newTeam.id;
  document.getElementById("teamNameInput").value = "";
  document.getElementById("teamCodeInput").value = "";
  saveState();
  renderScreen1();
}

function deleteTeam(teamId) {
  const tr = getActiveTournament();
  if (tr.teams.length <= 1) {
    alert("At least 1 team must remain in the tournament.");
    return;
  }
  const team = tr.teams.find(t => t.id === teamId);
  if (!team) return;
  if (!confirm(`Delete team "${team.name}" and its roster?`)) return;

  tr.teams = tr.teams.filter(t => t.id !== teamId);
  if (selectedTeamId === teamId) {
    selectedTeamId = tr.teams[0].id;
  }
  if (state.liveMatch.batTeamId === teamId) state.liveMatch.batTeamId = tr.teams[0].id;
  if (state.liveMatch.bowlTeamId === teamId) state.liveMatch.bowlTeamId = tr.teams[tr.teams.length - 1].id;

  saveState();
  renderAll();
}

function addPlayerToSelectedTeam() {
  const name = document.getElementById("playerNameInput").value.trim();
  const role = document.getElementById("playerRoleInput").value;
  const isCap = document.getElementById("playerIsCapInput").checked;
  if (!name) return;

  const tr = getActiveTournament();
  const team = tr.teams.find(t => t.id === selectedTeamId);
  if (!team) return;

  if (isCap) team.players.forEach(p => (p.isCap = false));
  team.players.push({
    id: "pl_" + Date.now() + "_" + Math.floor(Math.random() * 999),
    name,
    role,
    isCap,
    runs: 0,
    balls: 0,
    fours: 0,
    sixes: 0,
    wkts: 0,
    bRuns: 0,
    bBalls: 0
  });

  document.getElementById("playerNameInput").value = "";
  document.getElementById("playerIsCapInput").checked = false;
  saveState();
  renderScreen1();
}

function removePlayer(teamId, playerId) {
  const tr = getActiveTournament();
  const team = tr.teams.find(t => t.id === teamId);
  if (!team) return;
  team.players = team.players.filter(p => p.id !== playerId);
  saveState();
  renderScreen1();
}

/* ---------- CAPTAIN SQUAD LINK & EXACT TEAM MERGE ---------- */
function buildCaptainLinkForTeam(team) {
  const tr = getActiveTournament();
  const meta = {
    roomCode: state.roomCode,
    tourneyId: tr.id,
    tourneyName: `${tr.name} (${tr.year})`,
    teamId: team.id,
    teamName: team.name,
    teamCode: team.code
  };
  const encoded = btoa(encodeURIComponent(JSON.stringify(meta)));
  const base = window.location.origin + window.location.pathname;
  return `${base}?squad=${encoded}`;
}

function copyCaptainLink(teamId) {
  const tr = getActiveTournament();
  const team = tr.teams.find(t => t.id === teamId);
  if (!team) return;
  const url = buildCaptainLinkForTeam(team);
  if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(url); }
  const waMsg = encodeURIComponent(
    `Meghauna Cricket Club (${tr.name} ${tr.year})
Captain Squad Link for *${team.name} (${team.code})*:
${url}

Tap link, add your players & send back.`
  );
  if (confirm(`Captain Link copied for ${team.name}!

Tap OK to share directly on WhatsApp:`)) {
    window.open(`https://wa.me/?text=${waMsg}`, "_blank");
  }
}

function shareSelectedCaptainLink() {
  if (selectedTeamId) copyCaptainLink(selectedTeamId);
}

function initCaptainPortal(encodedMeta) {
  document.getElementById("authGate").classList.add("hidden");
  document.getElementById("captainPortal").classList.remove("hidden");
  try {
    capSquadContext = JSON.parse(decodeURIComponent(atob(encodedMeta)));
  } catch (e) {
    capSquadContext = { teamId: "", teamName: "Team", teamCode: "TEAM", tourneyName: "Swatantrata Senani Cup" };
  }
  document.getElementById("capTeamTitle").textContent = `${capSquadContext.teamName} (${capSquadContext.teamCode})`;
  document.getElementById("capTourneySub").textContent = `${capSquadContext.tourneyName} • Meghauna Cricket Club`;
}

function addCaptainPlayer() {
  const name = document.getElementById("capPlayerName").value.trim();
  const role = document.getElementById("capPlayerRole").value;
  const isCap = document.getElementById("capIsCaptain").checked;
  if (!name) return;

  if (isCap) capDraftPlayers.forEach(p => (p.isCap = false));
  capDraftPlayers.push({ name, role, isCap });
  document.getElementById("capPlayerName").value = "";
  document.getElementById("capIsCaptain").checked = false;
  renderCaptainDraftList();
}

function parseCaptainBulk() {
  const lines = document
    .getElementById("capBulkText")
    .value.split(new RegExp("[\\r\\n,]+"))
    .map(s => s.trim())
    .filter(Boolean);
  lines.forEach(name => {
    if (!capDraftPlayers.some(p => p.name.toLowerCase() === name.toLowerCase())) {
      capDraftPlayers.push({ name, role: "BAT", isCap: false });
    }
  });
  document.getElementById("capBulkText").value = "";
  renderCaptainDraftList();
}

function renderCaptainDraftList() {
  document.getElementById("capPlayerList").innerHTML = capDraftPlayers
    .map(
      (p, idx) => `
      <div class="list-item">
        <div>
          <div class="item-title">${idx + 1}. ${p.name} ${p.isCap ? "(C)" : ""}</div>
          <div class="item-sub">${p.role}</div>
        </div>
        <button class="btn btn-dark btn-sm" onclick="capDraftPlayers.splice(${idx},1);renderCaptainDraftList();">✕</button>
      </div>
    `
    )
    .join("");
}

function getCaptainReturnUrl() {
  const payload = {
    teamId: capSquadContext.teamId,
    teamName: capSquadContext.teamName,
    teamCode: capSquadContext.teamCode,
    players: capDraftPlayers
  };
  const encoded = btoa(encodeURIComponent(JSON.stringify(payload)));
  const base = window.location.origin + window.location.pathname;
  return `${base}?importSquad=${encoded}`;
}

function submitCaptainSquad() {
  if (capDraftPlayers.length === 0) {
    alert("Please add at least 1 player first.");
    return;
  }
  document.getElementById("capShareBackBox").classList.remove("hidden");
}

function sendSquadBackWhatsApp() {
  const returnUrl = getCaptainReturnUrl();
  const txt = encodeURIComponent(
    `✅ Squad Submitted for *${capSquadContext.teamName} (${capSquadContext.teamCode})* (${capDraftPlayers.length} Players).

Organizer Tap to Auto-Merge into Team:
${returnUrl}`
  );
  window.open(`https://wa.me/?text=${txt}`, "_blank");
}

function copySquadReturnLink() {
  if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(getCaptainReturnUrl()); }
  alert("Return Sync Link copied! Paste it in Organizer's Import Squad box.");
}

function toggleImportSquadModal() {
  document.getElementById("modalBackdrop").classList.remove("hidden");
  document.getElementById("importSquadModal").classList.remove("hidden");
}

function importSquadFromInput() {
  const raw = document.getElementById("importSquadInput").value.trim();
  if (!raw) return;
  let code = raw;
  if (raw.includes("importSquad=")) {
    code = raw.split("importSquad=")[1].split("&")[0];
  }
  importSquadPayload(code, false);
  document.getElementById("importSquadInput").value = "";
  closeAllModals();
}

function importSquadPayload(encodedCode, silent) {
  try {
    const data = JSON.parse(decodeURIComponent(atob(encodedCode)));
    const tr = getActiveTournament();

    let targetTeam =
      tr.teams.find(t => t.id === data.teamId) ||
      tr.teams.find(t => t.name.trim().toLowerCase() === (data.teamName || "").trim().toLowerCase()) ||
      tr.teams.find(t => t.code.trim().toUpperCase() === (data.teamCode || "").trim().toUpperCase());

    if (!targetTeam) {
      targetTeam = {
        id: data.teamId || "team_" + Date.now(),
        name: data.teamName || "New Team",
        code: (data.teamCode || "TEAM").toUpperCase(),
        color: "#2563eb",
        players: []
      };
      tr.teams.push(targetTeam);
    }

    const incomingHasCap = (data.players || []).some(p => p.isCap);
    if (incomingHasCap) {
      targetTeam.players.forEach(p => (p.isCap = false));
    }

    (data.players || []).forEach(np => {
      const existing = targetTeam.players.find(
        ep => ep.name.trim().toLowerCase() === np.name.trim().toLowerCase()
      );
      if (existing) {
        existing.role = np.role || existing.role;
        if (np.isCap) existing.isCap = true;
      } else {
        targetTeam.players.push({
          id: "pl_" + Date.now() + "_" + Math.floor(Math.random() * 9999),
          name: np.name.trim(),
          role: np.role || "BAT",
          isCap: !!np.isCap,
          runs: 0,
          balls: 0,
          fours: 0,
          sixes: 0,
          wkts: 0,
          bRuns: 0,
          bBalls: 0
        });
      }
    });

    selectedTeamId = targetTeam.id;
    saveState();
    renderAll();
    if (!silent) {
      alert(`✅ ${data.players.length} players merged directly into ${targetTeam.name} (${targetTeam.code})!`);
    }
  } catch (e) {
    alert("Invalid Squad Link or Code. Please paste the exact link sent by Captain.");
  }
}

/* ---------- SCREEN 2: NON-BLOCKING LIVE SCORING & DRS ---------- */
function formatOvers(legalBalls) {
  return `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
}

function getBatterLiveStat(playerId) {
  const m = state.liveMatch;
  if (!m.innBatStats[playerId]) {
    m.innBatStats[playerId] = { runs: 0, balls: 0, fours: 0, sixes: 0, out: false };
  }
  return m.innBatStats[playerId];
}

function getBowlerLiveStat(playerId) {
  const m = state.liveMatch;
  if (!m.innBowlStats[playerId]) {
    m.innBowlStats[playerId] = { runs: 0, balls: 0, wickets: 0 };
  }
  return m.innBowlStats[playerId];
}

function renderScreen2() {
  const tr = getActiveTournament();
  const m = state.liveMatch;
  if (!tr || !m) return;

  const batTeam = tr.teams.find(t => t.id === m.batTeamId) || tr.teams[0];
  const bowlTeam = tr.teams.find(t => t.id === m.bowlTeamId) || tr.teams[1] || tr.teams[0];

  document.getElementById("scInningsNum").textContent = m.innings;
  document.getElementById("scRoomCode").textContent = state.roomCode;
  document.getElementById("scMatchTitle").textContent = `[${tr.year}] ${batTeam.name} vs ${bowlTeam.name}`;
  document.getElementById("scBatTeamCode").textContent = `${batTeam.code} LIVE SCORE`;
  document.getElementById("scRuns").textContent = m.runs;
  document.getElementById("scWkts").textContent = m.wickets;
  document.getElementById("scOvers").textContent = formatOvers(m.legalBalls);
  document.getElementById("scMaxOvers").textContent = m.maxOvers;

  const crr = m.legalBalls > 0 ? ((m.runs / m.legalBalls) * 6).toFixed(2) : "0.00";
  document.getElementById("scCrr").textContent = crr;
  document.getElementById("scPship").textContent = `P'ship: ${m.pshipRuns} (${m.pshipBalls}b)`;

  if (m.innings === 2 && m.target) {
    const need = Math.max(0, m.target - m.runs);
    const remBalls = Math.max(0, m.maxOvers * 6 - m.legalBalls);
    document.getElementById("scTargetNote").textContent = `Target: ${m.target} • Need ${need} off ${remBalls} balls`;
  } else {
    document.getElementById("scTargetNote").textContent = "1st Innings • Swatantrata Senani Cup";
  }

  const batOptions = (batTeam.players.length ? batTeam.players : [{ id: "b1", name: "Batter 1" }, { id: "b2", name: "Batter 2" }])
    .map(p => `<option value="${p.id}">${p.name}</option>`)
    .join("");
  const bowlOptions = (bowlTeam.players.length ? bowlTeam.players : [{ id: "bw1", name: "Bowler 1" }])
    .map(p => `<option value="${p.id}">${p.name}</option>`)
    .join("");

  const strSel = document.getElementById("strikerSelect");
  const nonStrSel = document.getElementById("nonStrikerSelect");
  const bwlSel = document.getElementById("bowlerSelect");

  strSel.innerHTML = batOptions;
  nonStrSel.innerHTML = batOptions;
  bwlSel.innerHTML = bowlOptions;

  if (batTeam.players.some(p => p.id === m.strikerId)) strSel.value = m.strikerId;
  else if (batTeam.players[0]) m.strikerId = strSel.value = batTeam.players[0].id;

  if (batTeam.players.some(p => p.id === m.nonStrikerId)) nonStrSel.value = m.nonStrikerId;
  else if (batTeam.players[1]) m.nonStrikerId = nonStrSel.value = batTeam.players[1].id;

  if (bowlTeam.players.some(p => p.id === m.bowlerId)) bwlSel.value = m.bowlerId;
  else if (bowlTeam.players[0]) m.bowlerId = bwlSel.value = bowlTeam.players[0].id;

  const sStat = getBatterLiveStat(m.strikerId);
  const nsStat = getBatterLiveStat(m.nonStrikerId);
  const bwStat = getBowlerLiveStat(m.bowlerId);

  document.getElementById("strikerStats").textContent = `${sStat.runs}(${sStat.balls}) ${sStat.fours}x4 ${sStat.sixes}x6`;
  document.getElementById("nonStrikerStats").textContent = `${nsStat.runs}(${nsStat.balls}) ${nsStat.fours}x4 ${nsStat.sixes}x6`;
  document.getElementById("bowlerStats").textContent = `${bwStat.wickets}-${bwStat.runs} (${formatOvers(bwStat.balls)} Ov)`;

  document.getElementById("freeHitBtn").classList.toggle("active", !!m.freeHit);

  document.getElementById("scRecentBalls").innerHTML = m.recentBalls
    .slice(-8)
    .map(b => {
      let cls = "";
      if (b === "4") cls = "b-4";
      else if (b === "6") cls = "b-6";
      else if (b.includes("W")) cls = "b-w";
      return `<span class="ball-dot ${cls}">${b}</span>`;
    })
    .join("");
}

function pushUndoSnapshot() {
  undoStack.push(JSON.stringify(state.liveMatch));
  if (undoStack.length > 25) undoStack.shift();
}

function undoLastBall() {
  if (undoStack.length === 0) return;
  state.liveMatch = JSON.parse(undoStack.pop());
  saveState();
  renderScreen2();
}

function recordBall(runs, type) {
  try {
    pushUndoSnapshot();
    const tr = getActiveTournament();
    const m = state.liveMatch;
    const batTeam = tr.teams.find(t => t.id === m.batTeamId);
    const bowlTeam = tr.teams.find(t => t.id === m.bowlTeamId);

    const striker = (batTeam && batTeam.players).find(p => p.id === m.strikerId);
    const bowler = (bowlTeam && bowlTeam.players).find(p => p.id === m.bowlerId);
    const sLive = getBatterLiveStat(m.strikerId);
    const bwLive = getBowlerLiveStat(m.bowlerId);

    if (type === "legal") {
      m.runs += runs;
      m.legalBalls += 1;
      m.pshipRuns += runs;
      m.pshipBalls += 1;
      m.freeHit = false;

      sLive.runs += runs;
      sLive.balls += 1;
      if (runs === 4) sLive.fours += 1;
      if (runs === 6) sLive.sixes += 1;

      if (striker) {
        striker.runs += runs;
        striker.balls += 1;
        if (runs === 4) striker.fours += 1;
        if (runs === 6) striker.sixes += 1;
      }

      bwLive.runs += runs;
      bwLive.balls += 1;
      if (bowler) {
        bowler.bRuns += runs;
        bowler.bBalls += 1;
      }

      m.recentBalls.push(String(runs));

      if (runs === 4) triggerOverlayPopup("BOUNDARY", "FOUR RUNS! 4️⃣", striker ? striker.name : "");
      if (runs === 6) triggerOverlayPopup("MAXIMUM", "HUGE SIX! 6️⃣", striker ? striker.name : "");

      if (runs % 2 === 1) swapStrike(true);
      if (m.legalBalls % 6 === 0) swapStrike(true);
    } else if (type === "wide") {
      m.runs += 1;
      m.pshipRuns += 1;
      bwLive.runs += 1;
      if (bowler) bowler.bRuns += 1;
      m.recentBalls.push("WD");
    } else if (type === "noball") {
      m.runs += 1;
      m.pshipRuns += 1;
      m.freeHit = true;
      bwLive.runs += 1;
      if (bowler) bowler.bRuns += 1;
      m.recentBalls.push("NB");
      triggerOverlayPopup("FREE HIT ALERT", "NO BALL • FREE HIT ⚡", "Next Delivery is a Free Hit");
    } else if (type === "bye" || type === "legbye") {
      m.runs += runs;
      m.legalBalls += 1;
      m.pshipBalls += 1;
      m.freeHit = false;
      sLive.balls += 1;
      if (striker) striker.balls += 1;
      bwLive.balls += 1;
      if (bowler) bowler.bBalls += 1;
      m.recentBalls.push(type === "bye" ? "1B" : "1LB");
      swapStrike(true);
      if (m.legalBalls % 6 === 0) swapStrike(true);
    }

    saveState();
    requestAnimationFrame(() => {
      renderScreen2();
      renderScreen4();
    });
  } catch (err) {
    console.error("Scoring error:", err);
  }
}

function swapStrike(silent) {
  const m = state.liveMatch;
  const tmp = m.strikerId;
  m.strikerId = m.nonStrikerId;
  m.nonStrikerId = tmp;
  if (!silent) {
    saveState();
    renderScreen2();
  }
}

function toggleFreeHit() {
  state.liveMatch.freeHit = !state.liveMatch.freeHit;
  saveState();
  renderScreen2();
}

function changeActivePlayer(role, newId) {
  if (role === "striker") state.liveMatch.strikerId = newId;
  if (role === "nonStriker") state.liveMatch.nonStrikerId = newId;
  if (role === "bowler") state.liveMatch.bowlerId = newId;
  saveState();
  renderScreen2();
}

function retireStrikerHurt() {
  const tr = getActiveTournament();
  const batTeam = tr.teams.find(t => t.id === state.liveMatch.batTeamId);
  const nextBatter = batTeam.players.find(
    p => p.id !== state.liveMatch.strikerId && p.id !== state.liveMatch.nonStrikerId
  );
  if (!nextBatter) {
    alert("Add more players to the squad first to replace Retired Hurt batter.");
    return;
  }
  pushUndoSnapshot();
  state.liveMatch.strikerId = nextBatter.id;
  triggerOverlayPopup("RETIRED HURT", "BATTER RETIRED HURT 🩹", `${nextBatter.name} walks in`);
  saveState();
  renderScreen2();
}

function openWicketModal() {
  const tr = getActiveTournament();
  const batTeam = tr.teams.find(t => t.id === state.liveMatch.batTeamId);
  const nextSel = document.getElementById("nextBatterSelect");
  nextSel.innerHTML = batTeam.players
    .map(p => `<option value="${p.id}">${p.name}</option>`)
    .join("");
  document.getElementById("modalBackdrop").classList.remove("hidden");
  document.getElementById("wicketModal").classList.remove("hidden");
}

function confirmWicket() {
  pushUndoSnapshot();
  const tr = getActiveTournament();
  const m = state.liveMatch;
  const wType = document.getElementById("wicketTypeSelect").value;
  const who = document.getElementById("whoOutSelect").value;
  const nextId = document.getElementById("nextBatterSelect").value;

  const batTeam = tr.teams.find(t => t.id === m.batTeamId);
  const bowlTeam = tr.teams.find(t => t.id === m.bowlTeamId);
  const outId = who === "striker" ? m.strikerId : m.nonStrikerId;
  const outPlayer = batTeam.players.find(p => p.id === outId);
  const bowler = bowlTeam.players.find(p => p.id === m.bowlerId);

  m.wickets += 1;
  m.legalBalls += 1;
  m.pshipRuns = 0;
  m.pshipBalls = 0;
  m.freeHit = false;
  m.recentBalls.push("W");

  const outStat = getBatterLiveStat(outId);
  outStat.balls += 1;
  outStat.out = true;
  if (outPlayer) outPlayer.balls += 1;

  const bwStat = getBowlerLiveStat(m.bowlerId);
  bwStat.balls += 1;
  if (wType !== "Run Out") {
    bwStat.wickets += 1;
    if (bowler) bowler.wkts += 1;
  }
  if (bowler) bowler.bBalls += 1;

  if (who === "striker") m.strikerId = nextId;
  else m.nonStrikerId = nextId;

  triggerOverlayPopup("WICKET! ⚡", `${outPlayer ? outPlayer.name : "BATTER"} OUT!`, `${wType} • Score ${m.runs}/${m.wickets}`);
  closeAllModals();
  saveState();
  renderAll();
}

function openDrsModal() {
  document.getElementById("modalBackdrop").classList.remove("hidden");
  document.getElementById("drsModal").classList.remove("hidden");
}

function broadcastDrsPending() {
  const rType = document.getElementById("drsTypeSelect").value;
  triggerOverlayPopup("📺 TV UMPIRE • REVIEW IN PROGRESS", rType, "Checking UltraEdge & Ball Tracking...");
}

function broadcastDrsDecision(decisionMain, subLabel) {
  const rType = document.getElementById("drsTypeSelect").value;
  triggerOverlayPopup(`📺 ${rType}`, decisionMain, subLabel);
  closeAllModals();
}

function openMatchSetupModal() {
  const tr = getActiveTournament();
  const opts = tr.teams.map(t => `<option value="${t.id}">${t.name} (${t.code})</option>`).join("");
  document.getElementById("setupBatTeam").innerHTML = opts;
  document.getElementById("setupBowlTeam").innerHTML = opts;
  if (tr.teams[1]) document.getElementById("setupBowlTeam").value = tr.teams[1].id;
  document.getElementById("modalBackdrop").classList.remove("hidden");
  document.getElementById("matchSetupModal").classList.remove("hidden");
}

function startNewMatch() {
  const batId = document.getElementById("setupBatTeam").value;
  const bowlId = document.getElementById("setupBowlTeam").value;
  const maxOvers = parseInt(document.getElementById("setupOvers").value, 10) || 10;
  const tr = getActiveTournament();
  const batTeam = tr.teams.find(t => t.id === batId);
  const bowlTeam = tr.teams.find(t => t.id === bowlId);

  state.liveMatch = {
    batTeamId: batId,
    bowlTeamId: bowlId,
    innings: 1,
    maxOvers,
    runs: 0,
    wickets: 0,
    legalBalls: 0,
    target: null,
    strikerId: (batTeam && batTeam.players && batTeam.players[0] ? batTeam.players[0].id : '') || "",
    nonStrikerId: (batTeam && batTeam.players && batTeam.players[1] ? batTeam.players[1].id : '') || "",
    bowlerId: (bowlTeam && bowlTeam.players && bowlTeam.players[0] ? bowlTeam.players[0].id : '') || "",
    pshipRuns: 0,
    pshipBalls: 0,
    freeHit: false,
    recentBalls: [],
    innBatStats: {},
    innBowlStats: {}
  };
  undoStack = [];
  closeAllModals();
  saveState();
  renderAll();
}

function switchInnings() {
  const m = state.liveMatch;
  if (m.innings === 2) {
    alert("Already in 2nd Innings. Tap Finish Match to save result.");
    return;
  }
  const target = m.runs + 1;
  const oldBat = m.batTeamId;
  const oldBowl = m.bowlTeamId;
  const tr = getActiveTournament();
  const newBatTeam = tr.teams.find(t => t.id === oldBowl);
  const newBowlTeam = tr.teams.find(t => t.id === oldBat);

  state.liveMatch = {
    batTeamId: oldBowl,
    bowlTeamId: oldBat,
    innings: 2,
    maxOvers: m.maxOvers,
    runs: 0,
    wickets: 0,
    legalBalls: 0,
    target,
    strikerId: (newBatTeam && newBatTeam.players && newBatTeam.players[0] ? newBatTeam.players[0].id : '') || "",
    nonStrikerId: (newBatTeam && newBatTeam.players && newBatTeam.players[1] ? newBatTeam.players[1].id : '') || "",
    bowlerId: (newBowlTeam && newBowlTeam.players && newBowlTeam.players[0] ? newBowlTeam.players[0].id : '') || "",
    pshipRuns: 0,
    pshipBalls: 0,
    freeHit: false,
    recentBalls: [],
    innBatStats: {},
    innBowlStats: {}
  };
  triggerOverlayPopup("INNINGS BREAK", `TARGET: ${target} RUNS`, `${newBatTeam.name} need ${target} in ${m.maxOvers} overs`);
  saveState();
  renderAll();
}

function finishMatch() {
  const tr = getActiveTournament();
  const m = state.liveMatch;
  const batTeam = tr.teams.find(t => t.id === m.batTeamId);
  const bowlTeam = tr.teams.find(t => t.id === m.bowlTeamId);
  let resultText = `${batTeam.name} scored ${m.runs}/${m.wickets}`;
  if (m.innings === 2 && m.target) {
    if (m.runs >= m.target) resultText = `${batTeam.name} won by ${10 - m.wickets} wickets`;
    else resultText = `${bowlTeam.name} won by ${m.target - 1 - m.runs} runs`;
  }

  tr.matches.unshift({
    id: "m_" + Date.now(),
    date: new Date().toLocaleDateString(),
    title: `${batTeam.code} vs ${bowlTeam.code}`,
    score: `${m.runs}/${m.wickets} (${formatOvers(m.legalBalls)})`,
    runs: m.runs,
    result: resultText
  });

  triggerOverlayPopup("MATCH RESULT 🏆", resultText, `${tr.name} (${tr.year})`);
  saveState();
  renderAll();
  alert(`Match Saved to ${tr.year} Archive!
${resultText}`);
}

function closeAllModals() {
  document.getElementById("modalBackdrop").classList.add("hidden");
  document.querySelectorAll(".modal-box").forEach(m => m.classList.add("hidden"));
}

/* ---------- SCREEN 3: 18 TV OVERLAY CUTS & LIVE PREVIEW ---------- */
function renderScreen3() {
  const grid = document.getElementById("overlayCutsGrid");
  grid.innerHTML = OVERLAY_CUTS.map((label, idx) => {
    const cutNum = idx + 1;
    const active = state.overlayCut === cutNum ? "active" : "";
    return `
      <button class="cut-card ${active}" onclick="selectOverlayCut(${cutNum})">
        <div class="cut-num">CUT #${cutNum}</div>
        <div class="cut-name">${label.replace(/^\d+\.\s*/, "")}</div>
      </button>
    `;
  }).join("");

  document.getElementById("bgTransBtn").classList.toggle("active", state.overlayBg === "transparent");
  document.getElementById("bgGreenBtn").classList.toggle("active", state.overlayBg === "green");
  document.getElementById("bgBlueBtn").classList.toggle("active", state.overlayBg === "blue");
}

function selectOverlayCut(cutNum) {
  state.overlayCut = cutNum;
  saveState();
  renderScreen3();
}

function setOverlayBgMode(mode) {
  state.overlayBg = mode;
  saveState();
  renderScreen3();
}

function triggerOverlayPopup(tag, main, sub) {
  state.popup = { tag, main, sub, ts: Date.now() };
  saveState();
}

function clearOverlayPopup() {
  state.popup = null;
  saveState();
}

function broadcastFeatureCard(cardType) {
  state.featureCard = cardType;
  saveState();
  alert(cardType === "none" ? "Overlay returned to Live Scorebug." : `Broadcasting ${cardType.toUpperCase()} Card on TV Overlay!`);
}

function getLiveOverlayUrl() {
  const base = window.location.origin + window.location.pathname;
  return `${base}?overlay=1&room=${state.roomCode}&cut=${state.overlayCut}`;
}

function copyOverlayUrl() {
  const url = getLiveOverlayUrl();
  if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(url); }
  alert(`Live Broadcast Overlay URL Copied!

Paste this in CameraFi / PRISM Live / OBS:
${url}`);
}

function openOverlayPreviewWindow() {
  window.open(getLiveOverlayUrl(), "_blank");
}

/* ---------- SCREEN 4: STATS, MVP & YEAR-BY-YEAR ARCHIVE ---------- */
function getAllPlayersInTournament(tr) {
  const list = [];
  tr.teams.forEach(team => {
    team.players.forEach(p => {
      const mvpPoints = p.runs * 1 + p.fours * 2 + p.sixes * 4 + p.wkts * 25;
      list.push({ ...p, teamCode: team.code, teamName: team.name, mvpPoints });
    });
  });
  return list;
}

function renderScreen4() {
  const tr = getActiveTournament();
  const players = getAllPlayersInTournament(tr);
  players.sort((a, b) => b.mvpPoints - a.mvpPoints);
  const topMvp = players[0];

  document.getElementById("mvpHighlightBox").innerHTML = topMvp
    ? `<div class="card-kicker">👑 CURRENT TOURNAMENT MVP / POTT</div>
       <div class="item-title" style="font-size:17px;">${topMvp.name} (${topMvp.teamCode}) — ${topMvp.mvpPoints} Pts</div>
       <div class="item-sub">Runs: ${topMvp.runs} • Wickets: ${topMvp.wkts} • 4s: ${topMvp.fours} • 6s: ${topMvp.sixes}</div>`
    : `<div class="muted-txt">Start scoring to calculate automatic MVP & POTM.</div>`;

  renderLeaderboard("runs");
  renderAllTimeRecords();
}

function renderLeaderboard(metric, btnEl) {
  if (btnEl) {
    document.querySelectorAll(".m-tab").forEach(b => b.classList.remove("active"));
    btnEl.classList.add("active");
  }
  const tr = getActiveTournament();
  const players = getAllPlayersInTournament(tr);
  if (metric === "runs") players.sort((a, b) => b.runs - a.runs);
  if (metric === "wickets") players.sort((a, b) => b.wkts - a.wkts);
  if (metric === "sixes") players.sort((a, b) => b.sixes - a.sixes);
  if (metric === "mvp") players.sort((a, b) => b.mvpPoints - a.mvpPoints);

  document.getElementById("leaderboardList").innerHTML = players
    .slice(0, 6)
    .map(
      (p, i) => `
      <div class="list-item">
        <div>
          <div class="item-title">#${i + 1} ${p.name} (${p.teamCode})</div>
          <div class="item-sub">Runs: ${p.runs} | Wkts: ${p.wkts} | 6s: ${p.sixes}</div>
        </div>
        <div class="designer-credit">${p.mvpPoints} PTS</div>
      </div>
    `
    )
    .join("");
}

function renderAllTimeRecords() {
  let highestTeam = 0;
  let topBatter = { name: "-", runs: 0 };
  let topBowler = { name: "-", wkts: 0 };
  let totalMatches = 0;

  state.tournaments.forEach(t => {
    totalMatches += t.matches.length;
    t.matches.forEach(m => {
      if ((m.runs || 0) > highestTeam) highestTeam = m.runs;
    });
    t.teams.forEach(tm => {
      tm.players.forEach(p => {
        if (p.runs > topBatter.runs) topBatter = { name: p.name, runs: p.runs };
        if (p.wkts > topBowler.wkts) topBowler = { name: p.name, wkts: p.wkts };
      });
    });
  });

  document.getElementById("allTimeRecordsGrid").innerHTML = `
    <div class="rec-box"><div class="rec-lbl">HIGHEST TEAM SCORE</div><div class="rec-val">${highestTeam} Runs</div></div>
    <div class="rec-box"><div class="rec-lbl">ALL-TIME MOST RUNS</div><div class="rec-val">${topBatter.name} (${topBatter.runs})</div></div>
    <div class="rec-box"><div class="rec-lbl">ALL-TIME MOST WKTS</div><div class="rec-val">${topBowler.name} (${topBowler.wkts})</div></div>
    <div class="rec-box"><div class="rec-lbl">ARCHIVED MATCHES</div><div class="rec-val">${totalMatches} Matches</div></div>
  `;

  const tr = getActiveTournament();
  document.getElementById("matchHistoryList").innerHTML = tr.matches
    .map(
      m => `
      <div class="list-item">
        <div>
          <div class="item-title">${m.title} • ${m.score}</div>
          <div class="item-sub">${m.date} • ${m.result}</div>
        </div>
      </div>
    `
    )
    .join("");
}

function exportAccountBackup() {
  const backup = {
    app: "Meghauna Cricket Club Studio",
    designer: "Dikshan Kumar",
    account: currentUser,
    workspace: state
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `MCC_Backup_${currentUser.id}_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
}

function importAccountBackup(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const parsed = JSON.parse(e.target.result);
      if (parsed.workspace) {
        state = parsed.workspace;
        saveState();
        renderAll();
        alert("✅ Full Account & Year-by-Year Archive Restored!");
      }
    } catch (err) {
      alert("Invalid backup JSON file.");
    }
  };
  reader.readAsText(file);
}

/* ---------- LIVE BROADCAST OVERLAY RECEIVER (?overlay=1) ---------- */
function initOverlayMode(params) {
  document.body.classList.add("overlay-mode");
  document.getElementById("authGate").classList.add("hidden");
  document.getElementById("overlayView").classList.remove("hidden");

  const roomCode = params.get("room") || "MCC01";
  const urlCut = parseInt(params.get("cut") || "1", 10);

  function renderOverlayFromPayload(data) {
    if (!data || !data.liveMatch) return;
    const cut = data.overlayCut || urlCut || 1;
    const canvas = document.getElementById("overlayCanvas");
    canvas.className = `tv-overlay-wrap cut-${cut}`;

    document.body.classList.remove("overlay-green", "overlay-blue");
    if (data.overlayBg === "green") document.body.classList.add("overlay-green");
    if (data.overlayBg === "blue") document.body.classList.add("overlay-blue");

    const m = data.liveMatch;
    const teams = data.teams || [];
    const batTeam = teams.find(t => t.id === m.batTeamId) || { code: "MCC", name: "Batting", players: [] };
    const bowlTeam = teams.find(t => t.id === m.bowlTeamId) || { code: "OPP", name: "Bowling", players: [] };

    document.getElementById("ovTourneyBadge").textContent = (data.tourneyName || "SWATANTRATA SENANI CUP").toUpperCase();
    document.getElementById("ovRoomBadge").textContent = `MCC • ${roomCode}`;
    document.getElementById("ovBatTeam").textContent = `${batTeam.code} (${batTeam.name})`;
    document.getElementById("ovRuns").textContent = m.runs;
    document.getElementById("ovWkts").textContent = m.wickets;
    document.getElementById("ovOvers").textContent = formatOvers(m.legalBalls);

    const crr = m.legalBalls > 0 ? ((m.runs / m.legalBalls) * 6).toFixed(2) : "0.00";
    document.getElementById("ovMatchStatus").textContent =
      m.innings === 2 && m.target
        ? `TARGET: ${m.target} • NEED ${Math.max(0, m.target - m.runs)} OFF ${Math.max(0, m.maxOvers * 6 - m.legalBalls)}B`
        : `1ST INNINGS • CRR: ${crr}`;

    const strP = batTeam.players.find(p => p.id === m.strikerId) || { name: "Batter 1" };
    const nonStrP = batTeam.players.find(p => p.id === m.nonStrikerId) || { name: "Batter 2" };
    const bwlP = bowlTeam.players.find(p => p.id === m.bowlerId) || { name: "Bowler" };

    const sStat = (m.innBatStats && m.innBatStats[m.strikerId]) || { runs: 0, balls: 0 };
    const nsStat = (m.innBatStats && m.innBatStats[m.nonStrikerId]) || { runs: 0, balls: 0 };
    const bwStat = (m.innBowlStats && m.innBowlStats[m.bowlerId]) || { wickets: 0, runs: 0, balls: 0 };

    document.getElementById("ovStrName").textContent = strP.name;
    document.getElementById("ovStrScore").textContent = `${sStat.runs} (${sStat.balls})`;
    document.getElementById("ovNonStrName").textContent = nonStrP.name;
    document.getElementById("ovNonStrScore").textContent = `${nsStat.runs} (${nsStat.balls})`;
    document.getElementById("ovPartnership").textContent = `P'ship: ${m.pshipRuns} (${m.pshipBalls}b)`;

    document.getElementById("ovBowlerName").textContent = bwlP.name;
    document.getElementById("ovBowlerFig").textContent = `${bwStat.wickets}-${bwStat.runs} (${formatOvers(bwStat.balls)})`;
    document.getElementById("ovFreeHitTag").classList.toggle("hidden", !m.freeHit);

    document.getElementById("ovThisOver").innerHTML = (m.recentBalls || [])
      .slice(-6)
      .map(b => `<span class="ball-dot">${b}</span>`)
      .join("");

    const popBox = document.getElementById("ovPopupBanner");
    if (data.popup && Date.now() - data.popup.ts < 18000) {
      popBox.classList.remove("hidden");
      document.getElementById("ovPopupTag").textContent = data.popup.tag;
      document.getElementById("ovPopupMain").textContent = data.popup.main;
      document.getElementById("ovPopupSub").textContent = data.popup.sub;
    } else {
      popBox.classList.add("hidden");
    }

    const fcBox = document.getElementById("ovFeatureCard");
    if (data.featureCard && data.featureCard !== "none") {
      fcBox.classList.remove("hidden");
      document.getElementById("ovFcTitle").textContent = data.featureCard.toUpperCase() + " • MEGHAUNA CRICKET CLUB";
      document.getElementById("ovFcBody").innerHTML = `
        <strong>${batTeam.name} (${m.runs}/${m.wickets} in ${formatOvers(m.legalBalls)} Ov)</strong> vs <strong>${bowlTeam.name}</strong><br/>
        Top Striker: ${strP.name} ${sStat.runs}(${sStat.balls}) • Bowler: ${bwlP.name} ${bwStat.wickets}-${bwStat.runs}
      `;
    } else {
      fcBox.classList.add("hidden");
    }
  }

  const initialRaw = localStorage.getItem(ROOM_PREFIX + roomCode);
  if (initialRaw) {
    try {
      renderOverlayFromPayload(JSON.parse(initialRaw));
    } catch (e) {}
  }

  if ("BroadcastChannel" in window) {
    const ch = new BroadcastChannel(ROOM_PREFIX + roomCode);
    ch.onmessage = ev => renderOverlayFromPayload(ev.data);
  }

  window.addEventListener("storage", ev => {
    if (ev.key === ROOM_PREFIX + roomCode && ev.newValue) {
      try {
        renderOverlayFromPayload(JSON.parse(ev.newValue));
      } catch (e) {}
    }
  });

  setInterval(() => {
    const raw = localStorage.getItem(ROOM_PREFIX + roomCode);
    if (raw) {
      try {
        renderOverlayFromPayload(JSON.parse(raw));
      } catch (e) {}
    }
  }, 800);
}
