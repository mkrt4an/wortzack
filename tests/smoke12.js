const h=require("fs").readFileSync("vt-test.html","utf8");
const js=h.split("<script>")[1].split("</script>")[0];
class E{constructor(t){this.tag=t;this.kids=[];this.className="";this._t="";this.attrs={}}
 append(...k){this.kids.push(...k)} setAttribute(k,v){this.attrs[k]=v} getAttribute(){return""} focus(){} setRangeText(){}
 set textContent(v){this._t=v;this.kids=[]} get textContent(){return this._t}}
const ids={};const view=new E("div");ids.view=view;global.window={};
global.document={createElement:t=>new E(t),getElementById:i=>ids[i]||(ids[i]=new E("x")),addEventListener(){},querySelectorAll:()=>[]};
global.view=view;global.walk=function w(n,out=[]){if(n instanceof E){out.push(n);n.kids.forEach(k=>w(k,out))}return out};
new Function(js+`;
 setTimeout(()=>{loaded=true;go("inf");start("inf",[ITEMS.inf[10]],"choice",0);
  const opts=()=>walk(view).find(e=>e.className==="opts").kids.map(b=>b._t);
  console.log("default off:",showNum,opts());
  showNum=true;render();console.log("on:",opts());
  tab="set";render();console.log("toggle:",walk(view).some(e=>e._t==="Нумеровать варианты в тесте (клавиши 1–4)"));
 },0);`)();
