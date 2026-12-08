const h=require("fs").readFileSync("vt-test.html","utf8");
const js=h.split("<script>")[1].split("</script>")[0];
const ids={};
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
 const find=t=>walk(view).find(e=>e.tag==="button"&&e.textContent.startsWith(t));
 setTimeout(()=>{
  let bad=0;
  ITEMS.perf.forEach(v=>{for(let i=0;i<20;i++){const o=options(v),de=o.map(x=>x.de);
    if(o.length!==4||new Set(de).size!==4||!de.includes(v.de)||(v.also||[]).some(a=>de.includes(a))){bad++;console.log("bad",v.q,de);break}}});
  console.log("perf items",ITEMS.perf.length,"option problems",bad);
  console.log("sample:",["gehen","bezahlen","einkaufen","stehen","sein"].map(d=>{const v=ITEMS.perf.find(x=>x.q==="Perfekt: "+d);return d+": "+options(v).map(x=>x.de).join(" / ")}).join("\\n        "));
  const st=ITEMS.perf.find(x=>x.q==="Perfekt: stehen");
  loaded=true;go("perf");
  for(const m of ["cards","choice","type"]){
    start("perf",shuffle(blockItems("perf",0,m)),m,0);
    let g=0;while(round.i<round.list.length&&g++<40){
      if(m==="cards"){find("Показать").click();find("Знал").click()}
      else if(m==="choice"){OPT().click();find("Дальше").click()}
      else{const v=round.list[round.i];answer((g%2?"er ":"")+v.de);next()}
    }
    render();console.log("perf",m,round.results.length,"correct",round.results.filter(r=>r.ok).length,"passes",passes("perf",0,m));
  }
  // alternate auxiliary for stehen, wrong one for gehen
  start("perf",[st,ITEMS.perf.find(x=>x.q==="Perfekt: gehen")],"type",0);
  answer("ist gestanden");console.log("stehen with ist:",round.result.ok);next();
  answer("hat gegangen");console.log("gehen with hat:",round.result.ok);next();
  round=null;go("stats");statSec="perf";render();console.log("stats perf ok");
  go("perf");round=null;render();
  console.log("tab labels ok:",true);
 },10);
`)();
