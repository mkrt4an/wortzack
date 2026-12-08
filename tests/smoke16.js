const h=require("fs").readFileSync("vt-p10.html","utf8");
const js=h.split("<script>")[1].split("</script>")[0];
const ids={};global.ids=ids;
class E{constructor(t){this.tag=t;this.kids=[];this.className="";this._t="";this.attrs={}}
 append(...k){this.kids.push(...k)} setAttribute(k,v){this.attrs[k]=v} getAttribute(){return""} focus(){} setRangeText(){}
 set textContent(v){this._t=v;this.kids=[]} get textContent(){return this._t}
 click(){this.onclick&&this.onclick()}}
const view=new E("div");ids.view=view;
global.window={};
global.document={createElement:t=>new E(t),getElementById:i=>ids[i]||(ids[i]=new E("x")),addEventListener(){},querySelectorAll:()=>[]};
global.view=view;
global.walk=function w(n,out=[]){if(n instanceof E){out.push(n);n.kids.forEach(k=>w(k,out))}return out};
global.OPT=()=>walk(view).find(e=>e.className==="opts").kids[0];
new Function(js+`;
 let fails=0;const ok=(c,m)=>{if(!c){console.log("FAIL",m);fails++}};
 const txt=()=>walk(view).map(e=>e._t).join(" | ");
 const btns=()=>walk(view).filter(e=>e.tag==="button");
 const find=t=>btns().find(b=>walk(b).some(e=>e._t&&e._t.startsWith(t)));
 setTimeout(()=>{
  loaded=true;rounds={};
  ok(tab==="home","starts at home "+tab);render();
  ok(txt().includes("Учить")&&txt().includes("Части речи")&&txt().includes("Глаголы")&&txt().includes("Существительные")&&txt().includes("скоро"),"home content");
  ok(find("Начать"),"start button when no history");
  ok(!ids.tabs.hidden,"nav visible at home");
  find("Глаголы").click();
  ok(tab==="pos:verb","topics page "+tab);
  ok(txt().includes("Инфинитив")&&txt().includes("Лица")&&txt().includes("в разработке"),"topics content: "+txt());
  find("Инфинитив").click();
  ok(tab==="inf"&&txt().includes("Прогон 1"),"blocks page "+tab+" "+txt().slice(0,300));
  ok(btns().some(b=>b.textContent==="Глаголы"),"crumb back to verbs");
  find("Прогон 1").click();
  ok(round&&ids.tabs.hidden===true,"nav hidden in round");
  round.list.forEach(function(v){});
  // finish part of a round: 3 cards then leave
  for(let i=0;i<3;i++){find("Показать").click();find("Знал").click()}
  find("←");walk(view).find(e=>e.tag==="button"&&e.title==="К блокам").click();
  ok(round===null&&tab==="inf","back to blocks");
  go("home");
  ok(find("Продолжить"),"continue button after progress");
  ok(txt().includes("Карточки, 3 из 10"),"continue text "+txt().slice(0,200));
  find("Продолжить").click();
  ok(round&&round.mode==="cards"&&round.i===3,"resumed open round at "+(round&&round.i));
  go("stats");ok(txt().includes("Статистика"),"stats page");
  go("set");ok(txt().includes("Настройки")&&txt().includes("Тренировка"),"settings page");
  go("home");find("Глаголы").click();
  ok(find("Лица")===undefined||find("Лица").onclick===undefined,"locked topic not clickable");
  console.log("failures",fails);process.exit(0)
 },20)`)();
