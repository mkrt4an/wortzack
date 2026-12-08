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
 const cls=c=>walk(view).filter(e=>e.className===c);
 setTimeout(()=>{showExBtn=true;
  let miss=0;
  for(const s of ["inf","per","perf"])ITEMS[s].forEach(v=>{if(!v.sde||!v.sru){miss++;console.log("no example",s,v.q)}});
  console.log("items without example:",miss);
  console.log("inf:",ITEMS.inf[12].sde,"/",ITEMS.inf[12].sru);
  console.log("per:",ITEMS.per[0].sde,"/",ITEMS.per[0].sru);
  console.log("perf:",ITEMS.perf[19].sde,"/",ITEMS.perf[19].sru);
  loaded=true;let fails=0;
  for(const s of ["inf","per","perf"])for(const m of ["cards","choice","type"]){
    go(s);start(s,shuffle(blockItems(s,0,m)).slice(0,2),m,0);
    if(!find("Пример")){console.log("NO BUTTON",s,m);fails++;continue}
    if(cls("exbox").length){console.log("box shown early",s,m);fails++}
    find("Пример").click();
    const b=cls("exbox")[0];
    if(!b||b.kids.length!==2||!b.kids[0].textContent||!b.kids[1].textContent){console.log("NO BOX",s,m);fails++;continue}
    if(!find("Пример")){console.log("no hide btn",s,m);fails++}
    if(m==="type"&&!round.exSeen){console.log("exSeen not set",s,m);fails++}
    find("Пример").click();if(cls("exbox").length){console.log("not hidden",s,m);fails++}
    // after answering the button still works and example resets on next
    find("Пример").click();
    if(m==="cards"){find("Показать").click();if(!cls("exbox").length){console.log("box lost after reveal",s,m);fails++}find("Знал").click()}
    else if(m==="choice"){OPT().click();if(!find("Пример")||!cls("exbox").length){console.log("choice: box lost",s);fails++}find("Дальше").click()}
    else{answer(round.list[round.i].de);if(!find("Пример")){console.log("type: no button after answer",s);fails++}next()}
    if(cls("exbox").length){console.log("example not reset on next",s,m);fails++}
    if(m==="type"){const a=rounds[round.id].answers[0];if(!a.hint){console.log("hint flag not saved",s);fails++}}
  }
  console.log("failures",fails);
 },0);`)();
