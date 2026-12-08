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
  loaded=true;tab="inf";render();
  console.log("empty:",walk(view).some(e=>e._t==="Слова блока и избранное"));
  toggleFav(3);toggleFav(7);toggleFav(7);toggleFav(11);
  console.log("favs",[...favSet()].join(","),"dirty",dirty.has("favorites"),JSON.stringify(rounds.favorites));
  render();console.log("card:",walk(view).some(e=>e._t.startsWith("Слова блока и избранное (★ 2")));
  for(const m of ["cards","choice","type"]){
    render();find(m==="cards"?"Карточки":m==="choice"?"Тест":"Ввод");
    const btns=walk(view).filter(e=>e.tag==="button"&&e.textContent==="★ "+({cards:"Карточки",choice:"Тест",type:"Ввод"})[m]);
    btns[btns.length-1].click();
    console.log(m,"kind",round.kind,"words",round.list.map(v=>v.de).sort().join(","));
    let g=0;while(round.i<round.list.length&&g++<30){
      if(m==="cards"){find("Показать").click();find("Знал").click()}
      else if(m==="choice"){OPT().click();find("Дальше").click()}
      else{answer(round.list[round.i].de);next()}
    }
    render();console.log("end:",walk(view).some(e=>e._t==="Ещё раз"),"saved kind",rounds[round.id].kind,rounds[round.id].block);
    round=null;
  }
  const stars=(render(),0);
  tab="stats";render();console.log("stats ok");
 },10);
`)();
