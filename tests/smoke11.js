const h=require("fs").readFileSync("vt-test.html","utf8");
const js=h.split("<script>")[1].split("</script>")[0];
class E{constructor(t){this.tag=t;this.kids=[];this.className="";this._t="";this.attrs={}}
 append(...k){this.kids.push(...k.map(x=>typeof x==="string"?Object.assign(new E("#t"),{_t:x}):x))} setAttribute(k,v){this.attrs[k]=v} getAttribute(){return""} focus(){} setRangeText(){}
 set textContent(v){this._t=v;this.kids=[]} get textContent(){return this._t}
 click(){this.onclick&&this.onclick()}}
const ids={};const view=new E("div");ids.view=view;global.window={};
global.document={createElement:t=>new E(t),getElementById:i=>ids[i]||(ids[i]=new E("x")),addEventListener(){},querySelectorAll:()=>[]};
global.view=view;global.walk=function w(n,out=[]){if(n instanceof E){out.push(n);n.kids.forEach(k=>w(k,out))}return out};
global.OPT=()=>walk(view).find(e=>e.className==="opts").kids[0];
new Function(js+`;
 setTimeout(()=>{loaded=true;let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log("FAIL",m)}};
  const txt=()=>walk(view).map(e=>e._t).join(" | ");
  const find=t=>walk(view).find(e=>e.tag==="button"&&e.textContent.startsWith(t));
  for(const [sec,mode] of [["inf","type"],["per","choice"],["perf","cards"]]){
    go(sec);start(sec,shuffle(blockItems(sec,0,mode)),mode,0);
    const id=round.id,keys=round.list.map(v=>v.key);
    for(let k=0;k<4;k++){
      if(mode==="type")answer(round.list[round.i].de);else if(mode==="choice")OPT().click();else{find("Показать").click();find("Знал").click();continue}
      next();
    }
    if(mode==="cards"){/*grade already advanced*/}
    round=null;render();
    const size=keys.length;
    ok(txt().includes("Не закончен: 4 из "+size),sec+" shows unfinished");
    ok(!!find("Продолжить"),sec+" resume button");
    ok(/--fill:([1-9]\\d*)%/.test(JSON.stringify(walk(view).filter(e=>e.attrs.style).map(e=>e.attrs.style))),sec+" fill >0 "+JSON.stringify(walk(view).filter(e=>e.attrs.style).map(e=>e.attrs.style)[0]));
    // saved record carries the list
    const saved=JSON.parse(JSON.stringify(rounds[id]));ok(saved.list.length===size,sec+" list saved");
    // survive reload: drop live round, keep record only
    find("Продолжить").click();
    ok(round&&round.id===id&&round.i===4&&round.results.length===4,sec+" resumed at 4 got "+(round&&round.i));
    ok(round.list.map(v=>v.key).join()===keys.join(),sec+" same order");
    let g=0;while(round.i<round.list.length&&g++<40){
      if(mode==="type")answer(round.list[round.i].de);else if(mode==="choice")OPT().click();else{find("Показать").click();find("Знал").click();continue}
      next();
    }
    ok(round.i>=round.list.length,sec+" finished after resume");
    ok(done(rounds[id])===size&&rounds[id].answers.length===size,sec+" no duplicate answers "+rounds[id].answers.length);
    ok(passes(sec,0,mode)===1,sec+" pass counted "+passes(sec,0,mode));
    round=null;render();ok(!txt().includes("Не закончен"),sec+" no unfinished after done");
  }
  // restart from scratch abandons the old one
  go("inf");start("inf",shuffle(blockItems("inf",0,"choice")),"choice",0);answer;OPT().click();const old=round.id;round=null;render();
  find("Заново").click();ok(rounds[old].abandoned===true,"abandoned");round=null;render();ok(!txt().includes("Не закончен"),"abandoned hidden");
  // favourites kind
  toggleFav(3);toggleFav(5);start("inf",favList("inf"),"cards",null,"fav");find("Показать").click();find("Знал").click();round=null;render();
  ok(txt().includes("Избранное · Карточки"),"fav unfinished row");
  console.log("failures",fails);
 },0);`)();
