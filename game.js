const rooms=[
  {name:"老客廳",clues:["月曆圈著民國三十六年","肖像背面寫：年份要換算"],item:"泛黃月曆"},
  {name:"暗房",clues:["底片透光浮出 7491","沖洗盤刻著：鏡像只是誘餌"],item:"紅色濾片"},
  {name:"鐘塔",clues:["門鎖需要四位西元年份","齒輪缺一枚黃銅鍵"],item:"黃銅齒輪鍵"},
];

export function createGame(){
  return{room:0,seen:[],inventory:[],turn:0,meter:0,score:0,outcome:"playing",msg:"三間房相連；找出真正的年份。"};
}

export function getLegalActions(state){
  return state.outcome==="playing"?["room1","room2","room3","inspect","code1947","code7491"]:[];
}

export function applyAction(state,action){
  const next=structuredClone(state);
  next.turn++;
  if(action.startsWith("room")){
    next.room=Number(action.at(-1))-1;
    next.msg=`進入${rooms[next.room].name}`;
    return next;
  }
  if(action==="inspect"){
    const foundHere=next.seen.filter(entry=>entry.room===next.room).length;
    if(foundHere<rooms[next.room].clues.length){
      const clue=rooms[next.room].clues[foundHere];
      next.seen.push({room:next.room,text:clue});
      next.msg=clue;
      if(foundHere===0&&!next.inventory.includes(rooms[next.room].item)){
        next.inventory.push(rooms[next.room].item);
        next.msg+=` · 收進物品欄：${rooms[next.room].item}`;
      }
    }else next.msg="這個房間已經搜查乾淨。";
    next.meter=Math.min(90,next.seen.length*15);
    return next;
  }
  const ready=next.seen.length>=4&&next.inventory.includes("黃銅齒輪鍵");
  if(action==="code1947"&&ready){
    next.outcome="won";
    next.score=Math.max(100,700-next.turn*5);
    next.meter=100;
    next.msg="齒輪鍵轉動，1947 的鎖舌彈開——晨光湧入鐘塔。";
  }else if(action==="code7491")next.msg="鏡像數字吻合底片，卻不是西元年份。";
  else next.msg=ready?"鎖沒有動靜；再核對年份。":"鎖芯卡住了，似乎還缺齒輪與線索。";
  return next;
}

export function summarize(state){
  return{turn:state.turn,room:rooms[state.room].name,items:`${state.inventory.length}/3`,meter:state.meter,score:state.score,msg:state.msg,log:state.seen.map(entry=>"✦ "+entry.text),outcome:state.outcome};
}
export function getOutcome(s){return s.outcome}
