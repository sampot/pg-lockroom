/**
 * 密室一小時 — 房間／熱點／道具資料（純資料，無 DOM）。
 *
 * 座標系：熱點以場景畫布的百分比表示（cx／cy＝中心，w／h＝寬高），
 * 對應 `art.js` 的 viewBox 0 0 320 200。
 */

export const TITLE = "密室一小時";
export const SUBTITLE = "明時鐘錶行・地下工作室・1987 冬";

/** 現實 15 分鐘＝故事裡的一小時。這條換算在開場與 HUD 都要講清楚。 */
export const TIME_LIMIT_MS = 15 * 60 * 1000;
export const STORY_MINUTES = 60;

/** 密碼打錯要付出代價，但不會直接輸。 */
export const WRONG_CODE_PENALTY_MS = 30 * 1000;
/** 最後一分鐘開始，HUD 進入警戒。 */
export const PANIC_MS = 60 * 1000;

export const INTRO =
  "一九八七年十二月，你替房東清點「明時鐘錶行」地下工作室的遺物。" +
  "最後一箱抬上肩的時候，身後那道鐵門「喀」一聲落了閂。" +
  "牆上的老爺鐘剛被誰上滿發條——鐘走完一小時，通風閘會依約落下，這間地下室就再也打不開。";

export const CODE_LENGTH = 4;
export const EXIT_CODE = "1947";

export const ITEMS = {
  pry: {
    name: "撬片",
    icon: "⌐",
    desc: "鐘錶匠拆錶蓋用的薄鋼片，硬得可以撬起釘死的東西。",
  },
  brasskey: {
    name: "黃銅鑰匙",
    icon: "⚷",
    desc: "齒紋很淺的小銅鑰匙，柄上壓著一個褪色的紅點。",
  },
  redfilm: {
    name: "紅色濾片",
    icon: "◧",
    desc: "一片深紅色的玻璃濾片，隔著它看東西，世界只剩紅與黑。",
  },
  oilcan: {
    name: "鐘錶油罐",
    icon: "⌀",
    desc: "細嘴油罐，還有半罐。鏽死的機芯最需要它。",
  },
  negative: {
    name: "未沖底片",
    icon: "▥",
    desc: "一截還沒顯影的底片，對著燈只看得到一團灰。邊緣印著廠碼 7491。",
  },
  handle: {
    name: "木柄",
    icon: "†",
    desc: "上過蠟的胡桃木握柄，尾端是四方孔，本來該套在什麼軸上。",
  },
  gear: {
    name: "黃銅齒輪",
    icon: "❋",
    desc: "掌心大的黃銅齒輪，中央是四方軸——少了握的地方。",
  },
  crank: {
    name: "齒輪搖柄",
    icon: "✧",
    desc: "齒輪套上木柄，成了一支能轉動重物的搖柄。",
  },
  photo: {
    name: "顯影照片",
    icon: "▣",
    desc: "紅光下沖出來的合影：一群人站在這間工作室門口，黑板上寫著「本行創立　民國三六年　冬」。",
  },
  masterkey: {
    name: "逃生門鑰匙",
    icon: "⚿",
    desc: "鐵閘暗格裡的長柄鑰匙，齒面刻著「非常口」。",
  },
};

export const COMBOS = [
  {
    a: "negative",
    b: "redfilm",
    result: "photo",
    consumes: ["negative", "redfilm"],
    sets: "knowsEra",
    text: "你把濾片壓在底片上，就著安全燈慢慢看——影像浮起來了：工作室門口的合影，黑板上是創立年份。",
  },
  {
    a: "gear",
    b: "handle",
    result: "crank",
    consumes: ["gear", "handle"],
    text: "四方軸滑進木柄的方孔，「叩」地一聲到底。這下有東西可以轉了。",
  },
];

export const ROOM_ORDER = ["workshop", "darkroom", "belfry", "stair"];

export const ROOMS = {
  workshop: {
    name: "工作間",
    short: "工作間",
    line: "鐵門在你背後落閂。頭頂一盞黃燈，滿桌沒修完的錶。",
    needs: null,
    lockedHint: "",
    hotspots: [
      {
        id: "bench",
        name: "工作檯",
        cx: 32,
        cy: 66,
        w: 22,
        h: 20,
        look: "攤了一桌拆到一半的懷錶，鑷子、放大目鏡、還有一片薄鋼撬片。",
        repeat: "剩下的都是零件，沒有第二片撬片。",
        gives: "pry",
        sound: "metal",
      },
      {
        id: "rug",
        name: "地毯",
        cx: 62,
        cy: 86,
        w: 24,
        h: 14,
        look: "牆角壓著一塊薄地毯，邊緣被人反覆掀開，起了毛。",
        requires: "pry",
        lockedText: "地毯的角被兩根釘子釘死了，徒手掀不動。要找個薄而硬的東西。",
        useText: "撬片探進釘縫，釘子應聲彈起。地毯底下的地磚有一格是活的，裡面躺著一把小銅鑰匙。",
        gives: "brasskey",
        sound: "cloth",
      },
      {
        id: "drawer",
        name: "藥櫃抽屜",
        cx: 12,
        cy: 40,
        w: 16,
        h: 22,
        look: "三層小抽屜。上層是螺絲，中層是空的，下層鋪著絨布，躺著一片深紅色玻璃。",
        repeat: "其他抽屜只剩螺絲跟灰。",
        gives: "redfilm",
        sound: "paper",
      },
      {
        id: "shelf",
        name: "五金架",
        cx: 86,
        cy: 42,
        w: 18,
        h: 30,
        look: "鐵架上一排瓶罐，最順手的是一只細嘴鐘錶油罐，還有半罐。",
        repeat: "剩下的瓶子都乾了。",
        gives: "oilcan",
        sound: "metal",
      },
      {
        id: "calendar",
        name: "月曆",
        cx: 47,
        cy: 26,
        w: 15,
        h: 20,
        look: "月曆停在「民國三十六年　十二月」，最後一格被紅筆圈死，旁邊寫著「交鐘」。",
        repeat: "紅圈的力道很重，紙都破了。",
        sound: "paper",
      },
      {
        id: "portrait",
        name: "老照片",
        cx: 68,
        cy: 24,
        w: 14,
        h: 18,
        look: "牆上掛著一張裱框的舊照，玻璃蒙了灰。你把它翻過來，背面有鉛筆字：「年份要換算，別照著讀。」",
        repeat: "背面就那一行字，寫的人很篤定。",
        sound: "paper",
      },
      {
        id: "door_dark",
        name: "暗房門",
        cx: 6,
        cy: 78,
        w: 12,
        h: 34,
        look: "一道漆成黑色的木門，門把上掛著紅色的「沖洗中」牌子。鎖孔很小。",
        requires: "brasskey",
        lockedText: "門鎖著。鎖孔小得只吃得下一把很細的鑰匙。",
        useText: "銅鑰匙轉了半圈，門開了。裡面漏出一點紅光。",
        opens: "darkroom",
        sound: "door",
      },
    ],
  },

  darkroom: {
    name: "暗房",
    short: "暗房",
    line: "安全燈把整間房染成血一樣的紅，藥水味嗆得人瞇眼。",
    needs: "openDark",
    lockedHint: "暗房那道黑門還鎖著。先在工作間找到能開它的鑰匙。",
    hotspots: [
      {
        id: "line",
        name: "曬圖線",
        cx: 30,
        cy: 30,
        w: 26,
        h: 18,
        look: "一條晾片線橫過房間，夾著幾截乾掉的廢片。線尾夾著一截還沒沖過的底片。",
        repeat: "其他都是曝壞的廢片。",
        gives: "negative",
        sound: "paper",
      },
      {
        id: "cabinet",
        name: "藥品櫃",
        cx: 88,
        cy: 44,
        w: 16,
        h: 34,
        look: "櫃子裡整齊排著顯影劑與定影劑。最上層擱著一支不屬於暗房的胡桃木握柄。",
        repeat: "剩下的都是瓶瓶罐罐。",
        gives: "handle",
        sound: "cloth",
      },
      {
        id: "bin",
        name: "廢料箱",
        cx: 66,
        cy: 84,
        w: 20,
        h: 16,
        look: "鐵皮箱裡是碎玻璃、廢片與一堆銅屑。銅屑底下壓著一枚完好的黃銅齒輪。",
        repeat: "再翻只會割到手。",
        gives: "gear",
        sound: "metal",
      },
      {
        id: "enlarger",
        name: "放大機",
        cx: 46,
        cy: 62,
        w: 20,
        h: 26,
        look: "老式放大機，燈頭還熱著。旁邊釘了一張手寫的作業規矩：「白光會把片子燒掉——要看，隔著紅片看。」",
        repeat: "規矩就那一條，寫得很大。",
        bonus: {
          needs: ["photo"],
          sets: "sawFaces",
          text: "你把照片放到放大機下再看一次：黑板角落還有一行小字——「本鐘由本行校時，基準隨國曆」。",
        },
        sound: "click",
      },
      {
        id: "tray",
        name: "顯影槽",
        cx: 16,
        cy: 70,
        w: 18,
        h: 20,
        look: "三只顯影槽並排，藥水早乾了。中間那只的槽底用釘子刻著一行字：「鏡像只是誘餌。」",
        repeat: "「鏡像只是誘餌」——刻得很深，像是提醒自己。",
        sets: "sawMirror",
        sound: "metal",
      },
      {
        id: "door_belfry",
        name: "鐘室鐵門",
        cx: 94,
        cy: 78,
        w: 12,
        h: 32,
        look: "一道沒有鎖孔的鐵門，門邊只有一根四方軸，軸上的漆被轉掉了一圈。",
        requires: "crank",
        lockedText: "門上沒有鎖孔，只有一根光禿禿的四方軸。徒手轉不動——它需要一支搖柄。",
        useText: "搖柄套上四方軸，你使勁轉了七、八圈。鐵門一格一格升起來，後頭是鐘室。",
        opens: "belfry",
        sound: "door",
      },
    ],
  },

  belfry: {
    name: "鐘室",
    short: "鐘室",
    line: "一整面牆都是老爺鐘的機芯。擺錘來回，每一下都在扣時間。",
    needs: "openBelfry",
    lockedHint: "鐘室的鐵門還沒升起。暗房那根四方軸要有東西才轉得動。",
    hotspots: [
      {
        id: "movement",
        name: "機芯",
        cx: 40,
        cy: 40,
        w: 26,
        h: 30,
        look: "巨大的黃銅機芯。主齒輪組鏽得發綠，卡著不肯動——它旁邊的校時盤也跟著卡死。",
        requires: "oilcan",
        lockedText: "齒輪鏽死了。硬轉只會斷齒，先讓它滑一點。",
        useText: "細嘴伸進軸承，一滴、兩滴。鏽層鬆開，整組齒輪「嘎」地活了過來。",
        sets: "oiled",
        sound: "metal",
      },
      {
        id: "dial",
        name: "校時盤",
        cx: 68,
        cy: 34,
        w: 18,
        h: 22,
        look: "機芯側面一面銅製校時盤，底下鉚著一塊銘牌：「本機校時基準——民國元年即西元一九一二年。」",
        repeat: "銘牌上就這一句：民國元年＝西元 1912。",
        needsFlag: "oiled",
        needsFlagText: "校時盤被鏽死的齒輪卡住，連轉都轉不動，銘牌被壓在陰影裡看不清。",
        sets: "knowsBase",
        sound: "metal",
      },
      {
        id: "pendulum",
        name: "擺錘",
        cx: 40,
        cy: 78,
        w: 16,
        h: 22,
        look: "黃銅擺錘來回擺著，每一次都發出很小的一聲。你數了十下，正好十秒。",
        repeat: "它還在走。你希望它別走那麼快。",
        sound: "click",
      },
      {
        id: "bell",
        name: "銅鐘",
        cx: 16,
        cy: 22,
        w: 16,
        h: 20,
        look: "屋樑下吊著一口小銅鐘，鐘唇內側刻著鐘錶行的商標：一隻停在十點十分的指針。",
        repeat: "敲它沒有用，只會震下一層灰。",
        sound: "metal",
      },
      {
        id: "vent",
        name: "通風閘",
        cx: 86,
        cy: 18,
        w: 16,
        h: 18,
        look: "牆頂的通風閘半開著，一條鋼索連回機芯——鐘走完一小時，這道閘就會落下。",
        requires: "pry",
        lockedText: "閘門的滑軌很順，看得出來會準時落下。也許能卡住它，但徒手不行。",
        useText: "你把撬片橫著塞進滑軌。鋼索繃了一下，閘門的行程被硬生生拖慢——你替自己偷回了一分半。",
        sets: "ventJammed",
        bonusMs: 90 * 1000,
        sound: "metal",
      },
      {
        id: "keypad",
        name: "鐵閘密碼盤",
        cx: 86,
        cy: 68,
        w: 18,
        h: 34,
        look: "通往逃生梯井的鐵閘上嵌著一組四位數字盤，盤面標著「西元年」。",
        keypad: {
          code: EXIT_CODE,
          length: CODE_LENGTH,
          needs: ["knowsEra", "knowsBase"],
          needsText:
            "數字盤只標著「西元年」。你手上沒有足夠的東西湊出那個年份——先弄清楚「哪一年」，再弄清楚「怎麼換算」。",
          hint: "盤面標「西元年」。照片：本行創立　民國三六年。銘牌：民國元年＝西元 1912。",
          failText: "四個數字全部彈回。鐵閘紋風不動。（時限被扣掉三十秒）",
          decoys: {
            7491: "7491——那是底片邊緣的廠碼，倒過來也還是廠碼。顯影槽底下刻著：鏡像只是誘餌。（時限被扣掉三十秒）",
            1936: "1936 是民國三六年直接讀成西元。銘牌說得很清楚：民國元年才是 1912。（時限被扣掉三十秒）",
            1912: "1912 只是基準年，不是這家店的創立年。還要加上去。（時限被扣掉三十秒）",
            1948: "差一年。民國元年就是西元 1912，所以民國三六年是 1912 加 35。（時限被扣掉三十秒）",
          },
          okText:
            "1912 加三十五——一九四七。四個數字轉到底，鐵閘裡「咚」地退出一根插銷，暗格彈開。",
          gives: "masterkey",
          opens: "stair",
        },
        sound: "click",
      },
    ],
  },

  stair: {
    name: "逃生梯井",
    short: "梯井",
    line: "水泥井道向上收窄。最頂端那道鐵門的縫裡，有一線街燈的光。",
    needs: "openStair",
    lockedHint: "梯井的鐵閘還鎖著。鐘室那組四位數字盤要的是一個西元年份。",
    hotspots: [
      {
        id: "board",
        name: "公告板",
        cx: 22,
        cy: 34,
        w: 18,
        h: 22,
        look: "泛黃的防空公告，最底下一行是後來加上的手寫字：「閘落即封，勿試。」",
        repeat: "字跡跟老照片背面同一支鉛筆。",
        sound: "paper",
      },
      {
        id: "fuse",
        name: "配電箱",
        cx: 22,
        cy: 66,
        w: 16,
        h: 22,
        look: "鐵皮配電箱，總開關已經被人扳到 OFF。上面貼著條子：「夜間停電，鐘不停。」",
        repeat: "電早就斷了。鐘用的是發條，不是電。",
        sound: "metal",
      },
      {
        id: "exit",
        name: "逃生鐵門",
        cx: 68,
        cy: 54,
        w: 26,
        h: 56,
        look: "頂上那道逃生鐵門。門把下是一副長柄鎖孔，門縫裡透進街燈的黃光跟冬天的風。",
        requires: "masterkey",
        lockedText: "門把是死的，鎖孔是長柄的那種。這裡需要一把對的鑰匙。",
        useText: "長柄鑰匙插進去，轉了整整一圈半。鎖舌退開，門朝外彈了一掌寬——冷風灌進來。",
        win: true,
        sound: "latch",
      },
    ],
  },
};

/** 線索本：旗標亮起來就會出現在「線索」面板，玩家不必自己抄。 */
export const NOTES = [
  { flag: "knowsEra", text: "照片上的黑板：本行創立　民國三六年　冬。" },
  { flag: "knowsBase", text: "校時盤銘牌：民國元年即西元一九一二年。" },
  { flag: "sawFaces", text: "黑板角落小字：本鐘由本行校時，基準隨國曆。" },
  { flag: "sawMirror", text: "顯影槽底刻字：鏡像只是誘餌（底片邊緣的 7491 是廠碼）。" },
  { flag: "oiled", text: "機芯已上油，校時盤轉得動了。" },
  { flag: "ventJammed", text: "通風閘的滑軌被撬片卡住，閘門會慢一點落下。" },
];

export const TUTORIAL = [
  "點畫面上會發亮的光點＝搜查。搜到的東西自動進背包。",
  "先點背包裡的道具把它拿起來，再點光點＝使用；連點兩件道具＝組合。",
  "右上角是倒數：現實 15 分鐘，就是密室裡的那一小時。閘門落下前把門打開。",
];

export const WIN_TEXT =
  "你側身擠出門縫，跌坐在後巷的水泥地上。門在身後彈回、落閂。\n" +
  "地下室裡，老爺鐘敲了一下——一小時整。通風閘落下的悶響隔著鐵門傳上來，像是替誰蓋了章。";

export const LOSE_TEXT =
  "老爺鐘敲了一下。鋼索鬆脫，通風閘沿著滑軌落到底，把最後一點街燈的光切斷。\n" +
  "地下室安靜下來，只剩機芯還在走。它並不在乎裡面有沒有人。";
