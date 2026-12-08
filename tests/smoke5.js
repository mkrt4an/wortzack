const h=require("fs").readFileSync("vt-test.html","utf8");
const js=h.split("<script>")[1].split("</script>")[0];
const ids={};
class E{constructor(t){this.tag=t;this.kids=[];this.className="";this._t=""}
 append(...k){this.kids.push(...k)} setAttribute(){} getAttribute(){return""} focus(){} setRangeText(){}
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
  // all 600 questions: distinct 4 options, one right
  ITEMS.per.forEach(v=>{const o=options(v);const de=o.map(x=>x.de);if(o.length!==4||new Set(de).size!==4||!de.includes(v.de)){bad++;console.log("bad options",v.q,de)}});
  console.log("option problems:",bad,"items",ITEMS.inf.length,ITEMS.per.length);
  // old record from the previous version still counts
  rounds.r_old={section:"inf",mode:"choice",block:0,at:1,answers:[2,6,8,9,10].map(n=>({n,ok:true,m:"choice",t:1}))};
  loaded=true;
  console.log("old partial pass counted:",passes("inf",0,"choice"));
  // pronoun stripping
  const it=BYKEY.per[11*10+2];
  console.log("strip:",strip(it,"Er geht"),"|",strip(it,"geht"),"|",strip(BYKEY.per[100*10+5],"sie weinen"));
  for(const sec of ["inf","per"]){
    go(sec);
    for(const m of ["cards","choice","type"]){
      round=null;render();
      start(sec,shuffle(blockItems(sec,0,m)),m,0);
      let g=0;const n=round.list.length;
      while(round.i<round.list.length&&g++<60){
        if(m==="cards"){find("Показать").click();find("Знал").click()}
        else if(m==="choice"){OPT().click();find("Дальше").click()}
        else{answer((sec==="per"?"ich ":"")+round.list[round.i].de);next()}
      }
      render();
      console.log(sec,m,"questions",n,"results",round.results.length,"passes",passes(sec,0,m));
    }
  }
  console.log("per persons in pass1:",[...new Set(rounds[Object.keys(rounds).filter(k=>rounds[k].section==="per")[0]].answers.map(a=>a.p))].join(","));
  // favourites round in persons
  toggleFav(1);toggleFav(2);toggleFav(3);
  go("per");round=null;render();
  walk(view).filter(e=>e.tag==="button"&&e.textContent==="★ Ввод").pop().click();
  console.log("fav per round:",round.list.length,round.kind,round.list.map(v=>v.q).join("; "));
  round=null;go("stats");statSec="per";render();console.log("stats per ok");statSec="inf";render();console.log("stats inf ok");
 },10);
`)();
