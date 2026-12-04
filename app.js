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
    console.error("Init error:", err);
    const gate = document.getElementById("authGate");
    if (gate) gate.classList.remove("hidden");
  }
});
