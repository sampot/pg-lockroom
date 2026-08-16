/**
 * 密室一小時 — 遊戲規則（純函式，無 DOM）。
 *
 * 每個操作都回傳新的 state，並把要播的音效寫在 `state.event.sound`，
 * 讓 UI 只管畫面與聲音，規則本身可以單獨測試。
 * 倒數是唯一會自己前進的東西：UI 每幀呼叫 `tick(state, 經過的毫秒)`。
 */

import {
  COMBOS,
  ITEMS,
  LOSE_TEXT,
  PANIC_MS,
  ROOMS,
  ROOM_ORDER,
  STORY_MINUTES,
  TIME_LIMIT_MS,
  TUTORIAL,
  WIN_TEXT,
  WRONG_CODE_PENALTY_MS,
} from "./content.js";

export const SAVE_VERSION = 4;
const LOG_LIMIT = 24;
const START_ROOM = ROOM_ORDER[0];

export function hotspotKey(roomId, hotspotId) {
  return `${roomId}.${hotspotId}`;
}

export function findHotspot(roomId, hotspotId) {
  return ROOMS[roomId]?.hotspots.find((spot) => spot.id === hotspotId) ?? null;
}

export function createGame() {
  return {
    version: SAVE_VERSION,
    room: START_ROOM,
    seen: { [START_ROOM]: true },
    spots: {},
    inventory: [],
    flags: {},
    selected: null,
    keypad: null,
    panel: null,
    msLeft: TIME_LIMIT_MS,
    moves: 0,
    phase: "playing",
    tutorial: 0,
    log: [{ text: ROOMS[START_ROOM].line, kind: "info" }],
    event: { sound: null, text: ROOMS[START_ROOM].line, kind: "info" },
  };
}

function clone(state) {
  return {
    ...state,
    seen: { ...state.seen },
    spots: Object.fromEntries(Object.entries(state.spots).map(([k, v]) => [k, { ...v }])),
    inventory: [...state.inventory],
    flags: { ...state.flags },
    keypad: state.keypad ? { ...state.keypad } : null,
    log: [...state.log],
  };
}

function emit(state, text, kind = "info", sound = null) {
  state.event = { sound, text, kind };
  state.log = [...state.log, { text, kind }].slice(-LOG_LIMIT);
  return state;
}

function spotOf(state, key) {
  return state.spots[key] ?? { examined: 0, cleared: false };
}

function markSpot(state, key, { cleared = null } = {}) {
  const record = spotOf(state, key);
  state.spots = {
    ...state.spots,
    [key]: { examined: record.examined + 1, cleared: cleared ?? record.cleared },
  };
  return record;
}

function giveItem(state, itemId) {
  if (!itemId || state.inventory.includes(itemId)) return false;
  state.inventory = [...state.inventory, itemId];
  return true;
}

function itemName(itemId) {
  return ITEMS[itemId]?.name ?? itemId;
}

/* ---------- 倒數 ---------- */

/** 時間見底就直接判輸；所有會動到 `msLeft` 的路徑都要走這裡。 */
function settleTime(state) {
  if (state.msLeft > 0 || state.phase !== "playing") return state;
  state.msLeft = 0;
  state.phase = "lost";
  state.panel = "ending";
  state.keypad = null;
  state.selected = null;
  return emit(state, LOSE_TEXT, "verdict", "slam");
}

export function tick(state, deltaMs) {
  if (state.phase !== "playing" || !(deltaMs > 0)) return state;
  const next = clone(state);
  next.msLeft = Math.max(0, next.msLeft - deltaMs);
  return settleTime(next);
}

function spendTime(state, ms) {
  state.msLeft = Math.max(0, state.msLeft - ms);
  return state;
}

function refundTime(state, ms) {
  state.msLeft = Math.min(TIME_LIMIT_MS, state.msLeft + ms);
  return state;
}

/** 密室裡的鐘：現實 15 分鐘＝故事裡的 60 分鐘。 */
export function storyClock(state) {
  const spent = TIME_LIMIT_MS - state.msLeft;
  const elapsed = Math.min(STORY_MINUTES, Math.floor((spent / TIME_LIMIT_MS) * STORY_MINUTES));
  return { elapsed, remain: STORY_MINUTES - elapsed };
}

export function isPanic(state) {
  return state.phase === "playing" && state.msLeft <= PANIC_MS;
}

/* ---------- 移動 ---------- */

export function canEnter(state, roomId) {
  const room = ROOMS[roomId];
  if (!room) return false;
  return !room.needs || Boolean(state.flags[room.needs]);
}

export function travel(state, roomId) {
  if (state.phase !== "playing" || !ROOMS[roomId]) return state;
  if (state.room === roomId) return state;
  if (!canEnter(state, roomId)) {
    return emit(clone(state), ROOMS[roomId].lockedHint, "fail", "error");
  }
  const next = clone(state);
  next.room = roomId;
  next.seen = { ...next.seen, [roomId]: true };
  next.keypad = null;
  next.moves += 1;
  return emit(next, `${ROOMS[roomId].name}——${ROOMS[roomId].line}`, "info", "step");
}

/* ---------- 熱點 ---------- */

/** 收穫：道具、旗標、解鎖的房間、偷回來的時間。回傳附加說明。 */
function collect(state, spot) {
  const extra = [];
  if (spot.gives && giveItem(state, spot.gives)) extra.push(`〔收進背包〕${itemName(spot.gives)}`);
  if (spot.sets) state.flags = { ...state.flags, [spot.sets]: true };
  if (spot.opens) {
    state.flags = { ...state.flags, [ROOMS[spot.opens].needs]: true };
    extra.push(`〔開通〕${ROOMS[spot.opens].name}`);
  }
  if (spot.bonusMs) {
    refundTime(state, spot.bonusMs);
    extra.push(`〔爭取到〕${Math.round(spot.bonusMs / 1000)} 秒`);
  }
  return extra;
}

function tryBonus(state, spot) {
  const bonus = spot.bonus;
  if (!bonus || state.flags[bonus.sets]) return null;
  if (!bonus.needs.every((need) => state.inventory.includes(need))) return null;
  state.flags = { ...state.flags, [bonus.sets]: true };
  return bonus.text;
}

/** 點熱點：手上拿著道具就是「使用」，空手就是「搜查」。 */
export function tapHotspot(state, hotspotId) {
  if (state.phase !== "playing") return state;
  if (!findHotspot(state.room, hotspotId)) return state;
  if (state.selected) return useItem(state, state.selected, hotspotId);
  return examine(state, hotspotId);
}

export function examine(state, hotspotId) {
  if (state.phase !== "playing") return state;
  const spot = findHotspot(state.room, hotspotId);
  if (!spot) return state;

  const next = clone(state);
  const key = hotspotKey(next.room, hotspotId);
  const record = spotOf(next, key);
  next.moves += 1;

  if (spot.keypad && !record.cleared) {
    markSpot(next, key);
    const missing = spot.keypad.needs.filter((flag) => !next.flags[flag]);
    if (missing.length > 0) {
      return emit(next, `${spot.look}\n${spot.keypad.needsText}`, "fail", "error");
    }
    next.keypad = { hotspot: hotspotId, entry: "" };
    return emit(next, `${spot.look}\n${spot.keypad.hint}`, "info", "click");
  }

  if (spot.requires && !record.cleared) {
    markSpot(next, key);
    const held = next.inventory.includes(spot.requires);
    const text = held
      ? `${spot.lockedText}\n（背包裡的${itemName(spot.requires)}也許就是——先點它，再點這裡。）`
      : spot.lockedText;
    return emit(next, text, held ? "info" : "fail", held ? "click" : "error");
  }

  if (spot.needsFlag && !next.flags[spot.needsFlag] && !record.cleared) {
    markSpot(next, key);
    return emit(next, spot.needsFlagText, "fail", "error");
  }

  if (record.cleared || record.examined > 0) {
    markSpot(next, key);
    const bonus = tryBonus(next, spot);
    if (bonus) return emit(next, bonus, "solve", "found");
    return emit(next, spot.repeat ?? spot.look, "info", "click");
  }

  const rewarding = Boolean(spot.gives || spot.sets || spot.opens || spot.bonusMs);
  markSpot(next, key, { cleared: rewarding });
  const extra = collect(next, spot);
  const bonus = tryBonus(next, spot);
  if (bonus) extra.push(bonus);
  const found = extra.length > 0;
  return emit(
    next,
    [spot.look, ...extra].join("\n"),
    found ? "found" : "info",
    found ? spot.sound ?? "found" : spot.sound ?? "click"
  );
}

export function useItem(state, itemId, hotspotId) {
  if (state.phase !== "playing") return state;
  if (!state.inventory.includes(itemId)) return state;
  const spot = findHotspot(state.room, hotspotId);
  if (!spot) return state;

  const next = clone(state);
  const key = hotspotKey(next.room, hotspotId);
  const record = spotOf(next, key);
  next.moves += 1;

  if (spot.requires === itemId && !record.cleared) {
    markSpot(next, key, { cleared: true });
    next.selected = null;
    const extra = collect(next, spot);
    if (spot.win) {
      next.phase = "won";
      next.panel = "ending";
      return emit(next, `${spot.useText}\n\n${WIN_TEXT}`, "verdict", "escape");
    }
    return emit(next, [spot.useText, ...extra].join("\n"), "solve", spot.sound ?? "solved");
  }

  if (spot.bonus?.needs.includes(itemId)) {
    const bonus = tryBonus(next, spot);
    if (bonus) {
      next.selected = null;
      markSpot(next, key);
      return emit(next, bonus, "solve", "found");
    }
  }

  if (spot.keypad && !record.cleared) {
    return emit(next, `「${itemName(itemId)}」對數字盤沒有用。這裡要的是四個數字。`, "fail", "error");
  }

  return emit(next, `「${itemName(itemId)}」在${spot.name}上派不上用場。`, "fail", "error");
}

/* ---------- 背包 ---------- */

/** 點道具：第一下拿起來，點第二件就嘗試組合，點同一件放下。 */
export function tapItem(state, itemId) {
  if (state.phase !== "playing") return state;
  if (!state.inventory.includes(itemId)) return state;
  if (state.selected === itemId) {
    const next = clone(state);
    next.selected = null;
    return emit(next, `放下${itemName(itemId)}。`, "info", "click");
  }
  if (state.selected) return combine(state, state.selected, itemId);
  const next = clone(state);
  next.selected = itemId;
  return emit(
    next,
    `${ITEMS[itemId].desc}\n（拿著它點光點＝使用；點另一件道具＝組合。）`,
    "info",
    "click"
  );
}

export function findCombo(a, b) {
  return (
    COMBOS.find((combo) => (combo.a === a && combo.b === b) || (combo.a === b && combo.b === a)) ??
    null
  );
}

export function combine(state, a, b) {
  if (state.phase !== "playing") return state;
  if (a === b) return state;
  if (!state.inventory.includes(a) || !state.inventory.includes(b)) return state;

  const next = clone(state);
  next.moves += 1;
  next.selected = null;
  const combo = findCombo(a, b);
  if (!combo) {
    return emit(next, `${itemName(a)}跟${itemName(b)}兜不起來。`, "fail", "error");
  }

  next.inventory = next.inventory.filter((id) => !combo.consumes.includes(id));
  giveItem(next, combo.result);
  if (combo.sets) next.flags = { ...next.flags, [combo.sets]: true };
  return emit(
    next,
    `${combo.text}\n〔收進背包〕${itemName(combo.result)}`,
    "solve",
    "solved"
  );
}

/* ---------- 密碼盤 ---------- */

export function pressKey(state, digit) {
  if (!state.keypad || state.phase !== "playing") return state;
  const spot = findHotspot(state.room, state.keypad.hotspot);
  if (!spot?.keypad) return state;
  if (state.keypad.entry.length >= spot.keypad.length) return state;
  const next = clone(state);
  next.keypad = { ...next.keypad, entry: next.keypad.entry + String(digit) };
  next.event = { ...next.event, sound: "click" };
  return next;
}

export function clearKey(state) {
  if (!state.keypad || state.phase !== "playing") return state;
  const next = clone(state);
  next.keypad = { ...next.keypad, entry: next.keypad.entry.slice(0, -1) };
  next.event = { ...next.event, sound: "click" };
  return next;
}

export function closeKeypad(state) {
  if (!state.keypad) return state;
  const next = clone(state);
  next.keypad = null;
  return next;
}

export function submitCode(state) {
  if (!state.keypad || state.phase !== "playing") return state;
  const hotspotId = state.keypad.hotspot;
  const spot = findHotspot(state.room, hotspotId);
  if (!spot?.keypad) return state;

  const next = clone(state);
  const entry = next.keypad.entry;
  next.moves += 1;

  if (entry !== spot.keypad.code) {
    next.keypad = { ...next.keypad, entry: "" };
    spendTime(next, WRONG_CODE_PENALTY_MS);
    const text = spot.keypad.decoys?.[entry] ?? spot.keypad.failText;
    emit(next, text, "fail", "error");
    return settleTime(next);
  }

  markSpot(next, hotspotKey(next.room, hotspotId), { cleared: true });
  next.keypad = null;
  const lines = [spot.keypad.okText];
  if (giveItem(next, spot.keypad.gives)) lines.push(`〔收進背包〕${itemName(spot.keypad.gives)}`);
  if (spot.keypad.opens) {
    next.flags = { ...next.flags, [ROOMS[spot.keypad.opens].needs]: true };
    lines.push(`〔開通〕${ROOMS[spot.keypad.opens].name}`);
  }
  return emit(next, lines.join("\n"), "solve", "latch");
}

/* ---------- 面板／教學 ---------- */

export function openPanel(state, panel) {
  const next = clone(state);
  next.panel = panel;
  next.selected = null;
  next.keypad = null;
  return next;
}

export function closePanel(state) {
  const next = clone(state);
  next.panel = null;
  return next;
}

export function advanceTutorial(state) {
  const next = clone(state);
  next.tutorial = Math.min(TUTORIAL.length, next.tutorial + 1);
  return next;
}

export function skipTutorial(state) {
  const next = clone(state);
  next.tutorial = TUTORIAL.length;
  return next;
}

export function tutorialText(state) {
  return state.tutorial < TUTORIAL.length ? TUTORIAL[state.tutorial] : null;
}

/* ---------- 結算 ---------- */

export function score(state) {
  if (state.phase !== "won") return 0;
  return Math.max(50, Math.round(state.msLeft / 1000) * 5 - state.moves * 2);
}

export function rating(state) {
  if (state.phase !== "won") return "未脫身";
  const share = state.msLeft / TIME_LIMIT_MS;
  if (share >= 0.5) return "開鎖匠";
  if (share >= 0.25) return "從容";
  if (share >= 0.08) return "驚險";
  return "擦線脫身";
}

/** 這個熱點還有沒有事可做（含手上道具剛好能觸發的追加線索）。 */
export function spotPending(state, roomId, spot) {
  const record = spotOf(state, hotspotKey(roomId, spot.id));
  const rewarding = Boolean(
    spot.gives || spot.sets || spot.opens || spot.bonusMs || spot.requires || spot.keypad
  );
  if (rewarding && !record.cleared) return true;
  if (
    spot.bonus &&
    !state.flags[spot.bonus.sets] &&
    spot.bonus.needs.every((need) => state.inventory.includes(need))
  ) {
    return true;
  }
  return record.examined === 0;
}

export function pendingCount(state, roomId) {
  if (!canEnter(state, roomId)) return 0;
  return ROOMS[roomId].hotspots.filter((spot) => spotPending(state, roomId, spot)).length;
}

export function progress(state) {
  const total = ROOM_ORDER.reduce((sum, id) => sum + ROOMS[id].hotspots.length, 0);
  const searched = Object.values(state.spots).filter((spot) => spot.examined > 0).length;
  return {
    searched,
    total,
    rooms: ROOM_ORDER.filter((id) => state.seen[id]).length,
    roomTotal: ROOM_ORDER.length,
    items: state.inventory.length,
  };
}

/* ---------- 存檔 ---------- */

export function serialize(state) {
  return {
    version: SAVE_VERSION,
    room: state.room,
    seen: state.seen,
    spots: state.spots,
    inventory: state.inventory,
    flags: state.flags,
    msLeft: state.msLeft,
    moves: state.moves,
    phase: state.phase,
    tutorial: state.tutorial,
    log: state.log.slice(-6),
  };
}

export function restore(raw) {
  if (!raw || typeof raw !== "object") return null;
  if (raw.version !== SAVE_VERSION) return null;
  if (!ROOMS[raw.room]) return null;
  if (!Array.isArray(raw.inventory)) return null;
  const base = createGame();
  return {
    ...base,
    room: raw.room,
    seen: { ...base.seen, ...(raw.seen ?? {}) },
    spots: raw.spots && typeof raw.spots === "object" ? raw.spots : {},
    inventory: raw.inventory.filter((id) => ITEMS[id]),
    flags: { ...(raw.flags ?? {}) },
    msLeft: Number.isFinite(raw.msLeft)
      ? Math.min(TIME_LIMIT_MS, Math.max(0, raw.msLeft))
      : TIME_LIMIT_MS,
    moves: Number.isFinite(raw.moves) ? Math.max(0, raw.moves) : 0,
    phase: ["playing", "won", "lost"].includes(raw.phase) ? raw.phase : "playing",
    tutorial: Number.isFinite(raw.tutorial) ? raw.tutorial : 0,
    log: Array.isArray(raw.log) && raw.log.length ? raw.log : base.log,
  };
}
