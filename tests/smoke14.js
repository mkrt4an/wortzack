const h=require("fs").readFileSync("vt-test.html","utf8");
const js=h.split("<script>")[1].split("</script>")[0];
class E{constructor(t){this.tag=t;this.kids=[];this.className="";this._t="";this.attrs={};this.hidden=false}
 append(...k){this.kids.push(...k.map(x=>typeof x==="string"?Object.assign(new E("#t"),{_t:x}):x))} setAttribute(k,v){this.attrs[k]=v} getAttribute(){return""} focus(){} setRangeText(){}
 set textContent(v){this._t=v;this.kids=[]} get textContent(){return this._t}
 click(){this.onclick&&this.onclick()}}
const ids={};const view=new E("div");ids.view=view;global.window={};
global.document={createElement:t=>new E(t),getElementById:i=>ids[i]||(ids[i]=new E("x")),addEventListener(){},querySelectorAll:()=>[]};
global.ids=ids;global.view=view;global.walk=function w(n,out=[]){if(n instanceof E){out.push(n);n.kids.forEach(k=>w(k,out))}return out};
new Function(js+`;
 setTimeout(()=>{loaded=true;let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log("FAIL",m)}};
  const btns=()=>walk(view).filter(e=>e.tag==="button");
  go("inf");ok(ids.tabs.hidden===false,"tabs visible on block screen");
  const grid=walk(view).find(e=>e.className==="blocks");ok(grid.kids.length===15,"15 blocks "+grid.kids.length);
  for(const sec of ["inf","per","perf"])for(const m of ["cards","choice","type"]){
    go(sec);
    for(const b of [10,14]){
      cool=0;start(sec,blockItems(sec,b,m),m,b);
      ok(ids.tabs.hidden===true,"tabs hidden in round "+sec+m);
      let g=0;const n=round.list.length;
      while(round.i<round.list.length&&g++<80){
        const v=round.list[round.i];
        if(m==="cards"){btns().find(e=>e.textContent.startsWith("Показать")).click();btns().find(e=>e.textContent==="Знал").click()}
        else if(m==="choice"){walk(view).find(e=>e.className==="opts").kids[0].click();btns().find(e=>e.textContent.startsWith("Дальше")).click()}
        else{answer((sec!=="inf"?"er ":"")+(sec==="per"?v.show.replace(/^\\S+ /,""):sec==="perf"?v.de:v.de));next()}
      }
      ok(round.i>=n,"finished "+sec+m+b);
      if(m==="type")ok(round.results.every(r=>r.ok),"all typed answers accepted "+sec+b+" "+round.results.filter(r=>!r.ok).map(r=>r.v.q+"="+r.v.de));
      render();ok(ids.tabs.hidden===true,"tabs hidden on result screen");
      round=null;render();ok(ids.tabs.hidden===false,"tabs back after leaving");
    }
  }
  go("stats");ok(ids.tabs.hidden===false,"tabs on stats");
  console.log("failures",fails);
 },0);`)();
