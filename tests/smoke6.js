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
new Function(js+`;
 setTimeout(()=>{
  console.log("verbs without picture:",VERBS.filter(v=>!PIC[v.de]).map(v=>v.de).join(",")||"none","; pics default",pics);
  const pic=()=>walk(view).filter(e=>/(^| )pic( |$)/.test(e.className));
  loaded=true;
  for(const sec of ["inf","per"]){
    go(sec);
    for(const m of ["cards","choice","type"]){
      start(sec,shuffle(blockItems(sec,0,m)),m,0);
      const on=pic().length;
      console.log(sec,m,"pictures shown:",on,"| text:",pic()[0]&&pic()[0]._t);
    }
  }
  // switch off in the middle of a typing round
  pics=false;render();console.log("off ->",pic().length);
  round=null;tab="set";render();
  const box=walk(view).find(e=>e.tag==="input"&&e.type==="checkbox"&&e.id==="pics");
  box.checked=true;box.onchange();console.log("toggle on ->",pic().length,"pics",pics);
  console.log("two-emoji class:",walk(view).filter(e=>/two/.test(e.className)).length);
 },10);
`)();
