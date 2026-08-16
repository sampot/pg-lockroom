/**
 * 密室一小時 — UI：把 game.js 的純狀態畫成可點的房間，並推動真實倒數。
 * 一切確認／輸入都在頁內完成（不使用 alert／confirm／prompt）。
 */

import { roomArt } from "./art.js";
import { RoomAudio } from "./audio.js";
import {
  INTRO,
  ITEMS,
  NOTES,
  PANIC_MS,
  ROOMS,
  ROOM_ORDER,
  TIME_LIMIT_MS,
} from "./content.js";
import * as G from "./game.js";
import { loadProgress, mergeRecord, saveProgress } from "./persist.js";

const $ = (id) => document.getElementById(id);
const audio = new RoomAudio();

let state = G.createGame();
let record = { escapes: 0, bestSeconds: null, bestRating: null };
let confirmingRestart = false;
let saveTimer = null;
let clockTimer = null;
let lastFrame = 0;
let lastTickSecond = null;

/* ---------- 存檔 ---------- */

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    void saveProgress({ save: G.serialize(state), record });
  }, 350);
}

function commitRecord() {
  record = mergeRecord(record, {
    phase: state.phase,
    seconds: Math.round((TIME_LIMIT_MS - state.msLeft) / 1000),
    rating: G.rating(state),
  });
}

/* ---------- 倒數 ---------- */

function stopClock() {
  clearInterval(clockTimer);
  clockTimer = null;
}

function startClock() {
  stopClock();
  lastFrame = performance.now();
  clockTimer = setInterval(() => {
    if (state.phase !== "playing") return stopClock();
    const now = performance.now();
    const delta = now - lastFrame;
    lastFrame = now;
    const next = G.tick(state, delta);
    const ended = next.phase !== state.phase;
    state = next;
    if (ended) {
      void audio.play(state.event.sound);
      commitRecord();
      stopClock();
      render();
      scheduleSave();
      return;
    }
    renderClock();
  }, 200);
}

/** 最後一分鐘：畫面轉紅、背景樂壓低、每秒一聲秒針。 */
function pulsePanic() {
  const panic = G.isPanic(state);
  audio.duckBgm(panic);
  if (!panic) {
    lastTickSecond = null;
    return;
  }
  const second = Math.ceil(state.msLeft / 1000);
  if (second !== lastTickSecond) {
    lastTickSecond = second;
    void audio.play("tick", 0.8);
  }
}

/* ---------- 動作 ---------- */

function act(next) {
  const before = state.phase;
  state = next;
  const sound = state.event?.sound;
  if (sound) void audio.play(sound, sound === "solved" || sound === "escape" ? 0.7 : 1);
  if (before === "playing" && state.phase !== "playing") {
    commitRecord();
    stopClock();
  }
  render();
  scheduleSave();
}

/* ---------- 畫面 ---------- */

function pad(value) {
  return String(value).padStart(2, "0");
}

function renderClock() {
  const box = $("clock");
  box.hidden = false;
  const seconds = Math.ceil(state.msLeft / 1000);
  $("clock-read").textContent = `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`;
  $("clock-note").textContent =
    state.phase === "playing"
      ? `室內還剩 ${G.storyClock(state).remain} 分`
      : state.phase === "won"
        ? "已脫身"
        : "閘門已落下";
  box.dataset.panic = String(G.isPanic(state));
  box.style.setProperty("--left", String(state.msLeft / TIME_LIMIT_MS));
  pulsePanic();
}

function renderRooms() {
  const host = $("rooms");
  host.replaceChildren();
  for (const id of ROOM_ORDER) {
    const room = ROOMS[id];
    const open = G.canEnter(state, id);
    const left = G.pendingCount(state, id);
    const tab = document.createElement("button");
    tab.type = "button";
    tab.className = "room-tab";
    tab.dataset.locked = String(!open);
    if (id === state.room) tab.setAttribute("aria-current", "true");
    tab.innerHTML =
      `<span>${room.short}</span>` +
      (!open
        ? `<span class="lock" aria-hidden="true">🔒</span>`
        : state.seen[id] && left > 0
          ? `<span class="dot" aria-hidden="true"></span>`
          : "");
    tab.setAttribute(
      "aria-label",
      open
        ? `${room.name}${state.seen[id] && left > 0 ? `，還有 ${left} 處可查` : ""}`
        : `${room.name}（尚未打通）`
    );
    tab.addEventListener("click", () => act(G.travel(state, id)));
    host.append(tab);
  }
}

function renderStage() {
  const room = ROOMS[state.room];
  $("art").innerHTML = roomArt(state.room);
  $("scene-name").textContent = room.name;

  const host = $("spots");
  host.replaceChildren();
  for (const spot of room.hotspots) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "spot";
    button.style.left = `${spot.cx}%`;
    button.style.top = `${spot.cy}%`;
    button.style.width = `${spot.w}%`;
    button.style.height = `${spot.h}%`;
    button.dataset.done = String(!G.spotPending(state, state.room, spot));
    button.dataset.armed = String(Boolean(state.selected));
    button.dataset.gate = String(Boolean(spot.opens || spot.keypad || spot.win));
    button.setAttribute(
      "aria-label",
      state.selected ? `對${spot.name}使用${ITEMS[state.selected].name}` : `搜查${spot.name}`
    );
    button.innerHTML = `<span class="label">${spot.name}</span>`;
    button.addEventListener("click", () => act(G.tapHotspot(state, spot.id)));
    host.append(button);
  }
}

function renderKeypad() {
  const box = $("keypad");
  if (!state.keypad) {
    box.hidden = true;
    return;
  }
  box.hidden = false;
  const entry = state.keypad.entry;
  $("keypad-read").textContent = [0, 1, 2, 3].map((i) => entry[i] ?? "—").join(" ");
  const keys = $("keys");
  if (keys.childElementCount !== 10) {
    keys.replaceChildren();
    for (let digit = 0; digit <= 9; digit += 1) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = String(digit);
      button.addEventListener("click", () => act(G.pressKey(state, digit)));
      keys.append(button);
    }
  }
}

function renderNarration() {
  const node = $("narration");
  node.textContent = state.event?.text ?? "";
  node.dataset.kind = state.event?.kind ?? "info";
}

function renderTutorial() {
  const text = G.tutorialText(state);
  const box = $("tutorial");
  box.hidden = !text;
  if (text) $("tutorial-text").textContent = text;
}

function renderItems() {
  const host = $("items");
  host.replaceChildren();
  if (state.inventory.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty-bag";
    empty.textContent = "背包還是空的。點房間裡發亮的光點開始搜。";
    host.append(empty);
  }
  for (const id of state.inventory) {
    const item = ITEMS[id];
    const li = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "item";
    button.setAttribute("aria-pressed", String(state.selected === id));
    button.innerHTML = `<span class="glyph" aria-hidden="true">${item.icon}</span><span class="name">${item.name}</span>`;
    button.addEventListener("click", () => act(G.tapItem(state, id)));
    li.append(button);
    host.append(li);
  }
  $("bag-hint").textContent = state.selected
    ? `拿著「${ITEMS[state.selected].name}」——點光點使用，或點另一件道具組合`
    : "點道具拿起來，再點光點使用；連點兩件可組合";
}

function activeNotes() {
  return NOTES.filter((note) => state.flags[note.flag]);
}

function renderNotesPanel(body) {
  const stat = G.progress(state);
  const meta = document.createElement("p");
  meta.className = "section-title";
  meta.textContent = `已搜 ${stat.searched}／${stat.total} 處 · 打通 ${stat.rooms}／${stat.roomTotal} 間 · 背包 ${stat.items} 件`;
  body.append(meta);

  const title = document.createElement("p");
  title.className = "section-title";
  title.textContent = "手上的線索";
  body.append(title);

  const list = document.createElement("ul");
  list.className = "note-list";
  const notes = activeNotes();
  if (notes.length === 0) {
    const li = document.createElement("li");
    li.className = "empty-bag";
    li.textContent = "還沒抄到任何可用的線索。";
    list.append(li);
  }
  for (const note of notes) {
    const li = document.createElement("li");
    li.textContent = note.text;
    list.append(li);
  }
  body.append(list);

  const logTitle = document.createElement("p");
  logTitle.className = "section-title";
  logTitle.textContent = "行動紀錄";
  body.append(logTitle);

  const log = document.createElement("ul");
  log.className = "log-list";
  for (const entry of [...state.log].reverse().slice(0, 8)) {
    const li = document.createElement("li");
    li.dataset.kind = entry.kind;
    li.textContent = entry.text;
    log.append(li);
  }
  body.append(log);
}

function renderEndingPanel(body) {
  const won = state.phase === "won";
  const mark = document.createElement("p");
  mark.className = "verdict-mark";
  mark.dataset.lost = String(!won);
  mark.textContent = won ? "脫身" : "閘門落下";
  body.append(mark);

  const text = document.createElement("p");
  text.className = "verdict-text";
  text.textContent = state.event?.text ?? "";
  body.append(text);

  const used = Math.round((TIME_LIMIT_MS - state.msLeft) / 1000);
  const stat = document.createElement("p");
  stat.className = "section-title";
  stat.textContent = won
    ? `評價 ${G.rating(state)} · 用掉 ${pad(Math.floor(used / 60))}:${pad(used % 60)} · 行動 ${state.moves} 次 · 分數 ${G.score(state)}`
    : `撐了 ${pad(Math.floor(used / 60))}:${pad(used % 60)} · 行動 ${state.moves} 次`;
  body.append(stat);

  const again = document.createElement("button");
  again.type = "button";
  again.className = "primary";
  again.textContent = won ? "再關一次自己" : "再試一次";
  again.addEventListener("click", () => restart());
  body.append(again);
}

function renderPanel() {
  const panel = $("panel");
  if (!state.panel) {
    panel.hidden = true;
    return;
  }
  panel.hidden = false;
  const body = $("panel-body");
  body.replaceChildren();
  $("panel-title").textContent = state.panel === "notes" ? "線索本" : "這一局";
  if (state.panel === "notes") renderNotesPanel(body);
  else renderEndingPanel(body);
  $("btn-panel-close").hidden = state.panel === "ending";
}

/** 重來會丟掉這一局，所以在頁內問一次（不使用 confirm）。 */
function renderRestartConfirm() {
  const toolbar = $("btn-restart").parentElement;
  const old = document.getElementById("confirm-strip");
  if (old) old.remove();
  $("btn-restart").hidden = confirmingRestart;
  if (!confirmingRestart) return;

  const strip = document.createElement("div");
  strip.id = "confirm-strip";
  strip.className = "confirm-strip";
  strip.innerHTML = `<span>重來會丟掉這一局的進度。</span>`;

  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.className = "ghost";
  cancel.textContent = "取消";
  cancel.addEventListener("click", () => {
    confirmingRestart = false;
    void audio.play("click");
    render();
  });

  const go = document.createElement("button");
  go.type = "button";
  go.className = "danger";
  go.textContent = "確定重來";
  go.addEventListener("click", () => restart());

  strip.append(cancel, go);
  toolbar.append(strip);
  go.focus();
}

function render() {
  renderRooms();
  renderStage();
  renderKeypad();
  renderNarration();
  renderTutorial();
  renderItems();
  renderPanel();
  renderRestartConfirm();
  renderClock();
  $("notes-count").textContent = String(activeNotes().length);
}

function restart() {
  confirmingRestart = false;
  state = G.skipTutorial(G.createGame());
  lastTickSecond = null;
  void audio.play("door");
  render();
  scheduleSave();
  startClock();
}

/* ---------- 綁定 ---------- */

function bind() {
  $("btn-sound").addEventListener("click", (event) => {
    const button = event.currentTarget;
    const on = button.getAttribute("aria-pressed") !== "true";
    button.setAttribute("aria-pressed", String(on));
    button.setAttribute("aria-label", on ? "關閉音效" : "開啟音效");
    audio.setEnabled(on);
    if (on) void audio.playBgm();
  });

  $("btn-tut-next").addEventListener("click", () => {
    void audio.play("click");
    state = G.advanceTutorial(state);
    render();
    scheduleSave();
  });

  $("btn-tut-skip").addEventListener("click", () => {
    void audio.play("click");
    state = G.skipTutorial(state);
    render();
    scheduleSave();
  });

  $("btn-notes").addEventListener("click", () => act(G.openPanel(state, "notes")));

  $("btn-restart").addEventListener("click", () => {
    confirmingRestart = true;
    void audio.play("click");
    render();
  });

  $("btn-panel-close").addEventListener("click", () => act(G.closePanel(state)));

  $("keypad").addEventListener("click", (event) => {
    const key = event.target.closest("[data-key]")?.dataset.key;
    if (!key) return;
    if (key === "back") act(G.clearKey(state));
    else if (key === "close") act(G.closeKeypad(state));
    else act(G.submitCode(state));
  });

  document.addEventListener("keydown", (event) => {
    if ($("play").hidden) return;
    if (state.keypad && /^[0-9]$/.test(event.key)) {
      event.preventDefault();
      act(G.pressKey(state, Number(event.key)));
      return;
    }
    if (state.keypad && event.key === "Backspace") {
      event.preventDefault();
      act(G.clearKey(state));
      return;
    }
    if (state.keypad && event.key === "Enter") {
      event.preventDefault();
      act(G.submitCode(state));
      return;
    }
    if (event.key !== "Escape") return;
    if (confirmingRestart) {
      confirmingRestart = false;
      render();
    } else if (state.panel && state.phase === "playing") act(G.closePanel(state));
    else if (state.keypad) act(G.closeKeypad(state));
    else if (state.selected) act(G.tapItem(state, state.selected));
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") void saveProgress({ save: G.serialize(state), record });
  });
}

async function enterGame() {
  await audio.unlock();
  void audio.playBgm();
  void audio.preload();
  $("intro").hidden = true;
  $("play").hidden = false;
  render();
  if (state.phase === "playing") startClock();
}

async function boot() {
  $("brief").textContent = INTRO;
  bind();

  const stored = await loadProgress();
  record = mergeRecord(stored.record, null);
  if (record.escapes > 0) {
    const line = $("record");
    line.hidden = false;
    const best = record.bestSeconds ?? 0;
    line.textContent = `已脫身 ${record.escapes} 次 · 最快 ${pad(Math.floor(best / 60))}:${pad(best % 60)} · 最佳評價「${record.bestRating}」`;
  }

  const resumed = G.restore(stored.save);
  const worthResuming = resumed && resumed.phase === "playing" && resumed.moves > 0;
  if (worthResuming) {
    const button = $("btn-continue");
    button.hidden = false;
    const seconds = Math.ceil(resumed.msLeft / 1000);
    button.textContent = `接續上一次的困局（${ROOMS[resumed.room].name}・剩 ${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}）`;
    button.addEventListener("click", () => {
      state = resumed;
      void enterGame();
    });
  }

  $("btn-start").addEventListener("click", () => {
    state = G.createGame();
    void enterGame();
  });
}

void boot();
