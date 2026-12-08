const h=require("fs").readFileSync("vt-test.html","utf8");
const js=h.split("<script>")[1].split("</script>")[0];
class E{constructor(t){this.tag=t;this.kids=[];this.className="";this._t="";this.attrs={}}
 append(...k){this.kids.push(...k)} setAttribute(k,v){this.attrs[k]=v} getAttribute(){return""} focus(){} setRangeText(){}
 set textContent(v){this._t=v;this.kids=[]} get textContent(){return this._t}}
const ids={};const view=new E("div");ids.view=view;global.window={};
global.document={createElement:t=>new E(t),getElementById:i=>ids[i]||(ids[i]=new E("x")),addEventListener(){},querySelectorAll:()=>[]};
global.view=view;global.walk=function w(n,out=[]){if(n instanceof E){out.push(n);n.kids.forEach(k=>w(k,out))}return out};
new Function(js+`;
 setTimeout(()=>{loaded=true;
  const txt=()=>walk(view).map(e=>e._t).join(" | ");
  for(const [s,i] of [["inf",10],["per",62],["perf",10]]){
    go(s);const it=ITEMS[s][i];
    showEn=false;start(s,[it],"choice",0);console.log(s,"off:",subText(it),"| has en:",txt().includes(it.en));
    showEn=true;render();console.log(s,"on :",subText(it));
  }
  showEn=false;tab="set";render();console.log("toggle present:",txt().includes("Показывать английский перевод"));
 },0);`)();
