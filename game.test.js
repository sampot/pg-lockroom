import { describe, expect, it } from "vitest";

import {
  EXIT_CODE,
  ITEMS,
  ROOMS,
  ROOM_ORDER,
  TIME_LIMIT_MS,
  WRONG_CODE_PENALTY_MS,
} from "./content.js";
import * as G from "./game.js";

/* ---------- 測試用小工具 ---------- */

/** 依序做一串動作，任何一步打錯（狀態沒變）都會在測試裡看得出來。 */
const take = (state, hotspotId) => G.tapHotspot(state, hotspotId);
const hold = (state, itemId) => G.tapItem(state, itemId);

function useOn(state, itemId, hotspotId) {
  return G.tapHotspot(hold(state, itemId), hotspotId);
}

function typeCode(state, code) {
  let next = state;
  for (const digit of code) next = G.pressKey(next, Number(digit));
  return G.submitCode(next);
}

/** 撿齊工作間該撿的東西，並打開暗房。 */
function throughWorkshop(state = G.createGame()) {
  let s = take(state, "bench"); // 撬片
  s = take(s, "drawer"); // 紅濾片
  s = take(s, "shelf"); // 油罐
  s = useOn(s, "pry", "rug"); // 黃銅鑰匙
  s = useOn(s, "brasskey", "door_dark");
  return G.travel(s, "darkroom");
}

/** 暗房：沖照片、組搖柄、升起鐘室鐵門。 */
function throughDarkroom(state = throughWorkshop()) {
  let s = take(state, "line"); // 底片
  s = take(s, "cabinet"); // 木柄
  s = take(s, "bin"); // 齒輪
  s = G.combine(s, "negative", "redfilm"); // 顯影照片 → knowsEra
  s = G.combine(s, "gear", "handle"); // 齒輪搖柄
  s = useOn(s, "crank", "door_belfry");
  return G.travel(s, "belfry");
}

/** 鐘室：上油、讀銘牌、開鐵閘，走到梯井。 */
function throughBelfry(state = throughDarkroom()) {
  let s = useOn(state, "oilcan", "movement"); // oiled
  s = take(s, "dial"); // knowsBase
  s = take(s, "keypad"); // 開啟數字盤
  s = typeCode(s, EXIT_CODE); // 逃生門鑰匙
  return G.travel(s, "stair");
}

/* ---------- 開局 ---------- */

describe("開局", () => {
  it("從工作間開始，背包空的，時限是完整的十五分鐘", () => {
    const s = G.createGame();
    expect(s.room).toBe("workshop");
    expect(s.inventory).toEqual([]);
    expect(s.phase).toBe("playing");
    expect(s.msLeft).toBe(TIME_LIMIT_MS);
  });

  it("只有工作間是一開始就進得去的", () => {
    const s = G.createGame();
    expect(G.canEnter(s, "workshop")).toBe(true);
    expect(ROOM_ORDER.filter((id) => G.canEnter(s, id))).toEqual(["workshop"]);
  });

  it("倒數會換算成密室裡的一小時", () => {
    const s = G.createGame();
    expect(G.storyClock(s)).toEqual({ elapsed: 0, remain: 60 });
    expect(G.storyClock(G.tick(s, TIME_LIMIT_MS / 4)).remain).toBe(45);
  });
});

/* ---------- 移動房間 ---------- */

describe("移動房間", () => {
  it("鎖著的房間進不去，而且會說出下一步該做什麼", () => {
    const s = G.travel(G.createGame(), "darkroom");
    expect(s.room).toBe("workshop");
    expect(s.event.kind).toBe("fail");
    expect(s.event.text).toBe(ROOMS.darkroom.lockedHint);
  });

  it("開了門就能走過去，並記下這間去過了", () => {
    const s = throughWorkshop();
    expect(s.flags.openDark).toBe(true);
    expect(s.room).toBe("darkroom");
    expect(s.seen.darkroom).toBe(true);
  });

  it("四個房間會依序解鎖，最後才是梯井", () => {
    expect(G.canEnter(throughWorkshop(), "belfry")).toBe(false);
    expect(G.canEnter(throughDarkroom(), "belfry")).toBe(true);
    expect(G.canEnter(throughDarkroom(), "stair")).toBe(false);
    expect(throughBelfry().room).toBe("stair");
  });
});

/* ---------- 撿物與熱點 ---------- */

describe("搜查與撿物", () => {
  it("搜工作檯會撿到撬片", () => {
    const s = take(G.createGame(), "bench");
    expect(s.inventory).toContain("pry");
    expect(s.event.kind).toBe("found");
  });

  it("同一個熱點不會給第二份", () => {
    const s = take(take(G.createGame(), "bench"), "bench");
    expect(s.inventory.filter((id) => id === "pry")).toHaveLength(1);
  });

  it("地毯沒有撬片撬不開，也不會偷偷給鑰匙", () => {
    const s = take(G.createGame(), "rug");
    expect(s.inventory).not.toContain("brasskey");
    expect(s.event.kind).toBe("fail");
  });

  it("用撬片撬地毯才拿得到黃銅鑰匙", () => {
    const s = useOn(take(G.createGame(), "bench"), "pry", "rug");
    expect(s.inventory).toContain("brasskey");
    expect(s.selected).toBeNull();
  });

  it("拿錯道具去用會被打回票", () => {
    const s = useOn(take(G.createGame(), "drawer"), "redfilm", "rug");
    expect(s.inventory).not.toContain("brasskey");
    expect(s.event.kind).toBe("fail");
  });

  it("熱點做完就不再是待辦，房間的待辦數會減少", () => {
    const before = G.pendingCount(G.createGame(), "workshop");
    const after = G.pendingCount(take(G.createGame(), "bench"), "workshop");
    expect(after).toBe(before - 1);
  });
});

/* ---------- 組合 ---------- */

describe("組合道具", () => {
  /** 走到暗房並把底片撿起來（紅濾片在工作間已撿）。 */
  const takeFilm = () => take(throughWorkshop(), "line");

  it("底片加紅濾片沖出照片，並記住創立年份", () => {
    const s = G.combine(takeFilm(), "negative", "redfilm");
    expect(s.inventory).toContain("photo");
    expect(s.flags.knowsEra).toBe(true);
  });

  it("組合會吃掉原料", () => {
    const s = G.combine(takeFilm(), "negative", "redfilm");
    expect(s.inventory).not.toContain("negative");
    expect(s.inventory).not.toContain("redfilm");
  });

  it("齒輪加木柄組成搖柄", () => {
    let s = throughWorkshop();
    s = take(take(s, "cabinet"), "bin");
    s = G.combine(s, "gear", "handle");
    expect(s.inventory).toContain("crank");
  });

  it("兜不起來的兩件東西不會變出新道具", () => {
    const s = G.combine(takeFilm(), "pry", "negative");
    expect(s.inventory).toHaveLength(takeFilm().inventory.length);
    expect(s.event.kind).toBe("fail");
  });

  it("連點兩件背包道具＝組合（不必另外按鈕）", () => {
    const s = hold(hold(takeFilm(), "negative"), "redfilm");
    expect(s.inventory).toContain("photo");
  });

  it("沒有搖柄就升不起鐘室鐵門", () => {
    const s = take(throughWorkshop(), "door_belfry");
    expect(s.flags.openBelfry).toBeFalsy();
    expect(s.event.kind).toBe("fail");
  });
});

/* ---------- 旗標先決條件 ---------- */

describe("先決條件", () => {
  it("機芯鏽死時校時盤讀不到銘牌", () => {
    const s = take(throughDarkroom(), "dial");
    expect(s.flags.knowsBase).toBeFalsy();
    expect(s.event.kind).toBe("fail");
  });

  it("上油之後校時盤才給出換算基準", () => {
    let s = useOn(throughDarkroom(), "oilcan", "movement");
    expect(s.flags.oiled).toBe(true);
    s = take(s, "dial");
    expect(s.flags.knowsBase).toBe(true);
  });
});

/* ---------- 密碼盤 ---------- */

describe("密碼盤", () => {
  it("線索不齊時數字盤根本不會打開", () => {
    const s = take(throughDarkroom(), "keypad");
    expect(s.keypad).toBeNull();
    expect(s.event.kind).toBe("fail");
  });

  function armed() {
    let s = useOn(throughDarkroom(), "oilcan", "movement");
    s = take(s, "dial");
    return take(s, "keypad");
  }

  it("線索齊了就開盤，並附上換算提示", () => {
    const s = armed();
    expect(s.keypad).toEqual({ hotspot: "keypad", entry: "" });
    expect(s.event.text).toContain("1912");
  });

  it("數字最多按四位，可以逐位刪除", () => {
    let s = armed();
    for (const digit of "123456") s = G.pressKey(s, Number(digit));
    expect(s.keypad.entry).toBe("1234");
    expect(G.clearKey(s).keypad.entry).toBe("123");
  });

  it("打錯密碼要罰時間，輸入也會清空", () => {
    const before = armed();
    const s = typeCode(before, "1234");
    expect(s.flags.openStair).toBeFalsy();
    expect(s.keypad.entry).toBe("");
    expect(s.msLeft).toBe(before.msLeft - WRONG_CODE_PENALTY_MS);
  });

  it("底片廠碼的鏡像是誘餌，會被特別點出來", () => {
    const s = typeCode(armed(), "7491");
    expect(s.event.text).toContain("誘餌");
    expect(s.flags.openStair).toBeFalsy();
  });

  it("民國年直接讀成西元也會被糾正", () => {
    expect(typeCode(armed(), "1936").event.text).toContain("1912");
  });

  it("1947 才打得開，並吐出逃生門鑰匙", () => {
    const s = typeCode(armed(), EXIT_CODE);
    expect(s.inventory).toContain("masterkey");
    expect(s.flags.openStair).toBe(true);
    expect(s.keypad).toBeNull();
  });
});

/* ---------- 勝負 ---------- */

describe("逃出與失敗", () => {
  it("沒有鑰匙就開不了逃生鐵門", () => {
    const before = throughBelfry();
    const keyless = { ...before, inventory: before.inventory.filter((id) => id !== "masterkey") };
    const s = take(keyless, "exit");
    expect(s.phase).toBe("playing");
    expect(s.event.kind).toBe("fail");
  });

  it("拿著鑰匙空點鐵門不會自動逃出，只會提示要用它", () => {
    const s = take(throughBelfry(), "exit");
    expect(s.phase).toBe("playing");
    expect(s.event.text).toContain(ITEMS.masterkey.name);
  });

  it("在時限內用對鑰匙＝逃出成功", () => {
    const s = useOn(throughBelfry(), "masterkey", "exit");
    expect(s.phase).toBe("won");
    expect(s.msLeft).toBeGreaterThan(0);
    expect(G.score(s)).toBeGreaterThan(0);
  });

  it("時間走完＝失敗", () => {
    const s = G.tick(G.createGame(), TIME_LIMIT_MS);
    expect(s.phase).toBe("lost");
    expect(s.msLeft).toBe(0);
    expect(G.score(s)).toBe(0);
  });

  it("罰時間罰到見底也會直接輸", () => {
    let s = useOn(throughDarkroom(), "oilcan", "movement");
    s = take(take(s, "dial"), "keypad");
    s = G.tick(s, TIME_LIMIT_MS - 10 * 1000);
    s = typeCode(s, "0000");
    expect(s.phase).toBe("lost");
  });

  it("結束之後任何操作都不再生效", () => {
    const lost = G.tick(G.createGame(), TIME_LIMIT_MS);
    expect(take(lost, "bench").inventory).toEqual([]);
    expect(G.travel(lost, "workshop")).toBe(lost);
  });

  it("卡住通風閘可以偷回時間，但不會超過原本的時限", () => {
    const base = G.tick(throughDarkroom(), 5 * 60 * 1000);
    const jammed = useOn(base, "pry", "vent");
    expect(jammed.flags.ventJammed).toBe(true);
    expect(jammed.msLeft).toBe(base.msLeft + 90 * 1000);
    expect(useOn(throughDarkroom(), "pry", "vent").msLeft).toBe(TIME_LIMIT_MS);
  });

  it("整條解謎鏈跑完，四個房間都到過、評價拿得到", () => {
    const s = useOn(throughBelfry(), "masterkey", "exit");
    expect(Object.keys(s.seen).sort()).toEqual([...ROOM_ORDER].sort());
    expect(G.rating(s)).not.toBe("未脫身");
    expect(G.progress(s).rooms).toBe(ROOM_ORDER.length);
  });
});

/* ---------- 存檔 ---------- */

describe("存檔", () => {
  it("序列化再讀回來，進度不會掉", () => {
    const s = throughDarkroom();
    const back = G.restore(G.serialize(s));
    expect(back.room).toBe(s.room);
    expect(back.inventory).toEqual(s.inventory);
    expect(back.flags).toEqual(s.flags);
    expect(back.msLeft).toBe(s.msLeft);
  });

  it("版本不合或壞掉的存檔一律當作沒有", () => {
    expect(G.restore(null)).toBeNull();
    expect(G.restore({ ...G.serialize(G.createGame()), version: 0 })).toBeNull();
    expect(G.restore({ ...G.serialize(G.createGame()), room: "地窖" })).toBeNull();
  });

  it("讀檔會濾掉不存在的道具，時間也夾回合法範圍", () => {
    const raw = { ...G.serialize(G.createGame()), inventory: ["pry", "幽靈道具"], msLeft: 9e9 };
    const back = G.restore(raw);
    expect(back.inventory).toEqual(["pry"]);
    expect(back.msLeft).toBe(TIME_LIMIT_MS);
  });
});

/* ---------- 教學與資料完整性 ---------- */

describe("教學與資料", () => {
  it("教學只有三步，可以一路看完或直接略過", () => {
    let s = G.createGame();
    expect(G.tutorialText(s)).toBeTruthy();
    s = G.advanceTutorial(G.advanceTutorial(G.advanceTutorial(s)));
    expect(G.tutorialText(s)).toBeNull();
    expect(G.tutorialText(G.skipTutorial(G.createGame()))).toBeNull();
  });

  it("每個熱點給的道具都在道具表裡，座標也都在畫面內", () => {
    for (const roomId of ROOM_ORDER) {
      for (const spot of ROOMS[roomId].hotspots) {
        if (spot.gives) expect(ITEMS[spot.gives], `${roomId}.${spot.id}`).toBeTruthy();
        if (spot.requires) expect(ITEMS[spot.requires], `${roomId}.${spot.id}`).toBeTruthy();
        expect(spot.cx).toBeGreaterThanOrEqual(0);
        expect(spot.cx).toBeLessThanOrEqual(100);
        expect(spot.cy).toBeGreaterThanOrEqual(0);
        expect(spot.cy).toBeLessThanOrEqual(100);
      }
    }
  });

  it("每個上鎖的房間都剛好有一個熱點負責打開它", () => {
    const openers = ROOM_ORDER.flatMap((roomId) =>
      ROOMS[roomId].hotspots.map((spot) => spot.opens ?? spot.keypad?.opens).filter(Boolean)
    );
    for (const roomId of ROOM_ORDER) {
      if (!ROOMS[roomId].needs) continue;
      expect(openers.filter((id) => id === roomId)).toHaveLength(1);
    }
  });
});
