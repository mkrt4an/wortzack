const h=require("fs").readFileSync("vt-test.html","utf8");
const js=h.split("<script>")[1].split("</script>")[0];
class E{constructor(t){this.tag=t;this.kids=[];this.className="";this._t="";this.attrs={};this.disabled=false}
 append(...k){this.kids.push(...k.map(x=>typeof x==="string"?Object.assign(new E("#t"),{_t:x}):x))} setAttribute(k,v){this.attrs[k]=v} getAttribute(){return""} focus(){} setRangeText(){}
 set textContent(v){this._t=v;this.kids=[]} get textContent(){return this._t}
 click(){if(!this.disabled&&this.onclick)this.onclick()}}
const ids={};const view=new E("div");ids.view=view;global.window={};
global.document={createElement:t=>new E(t),getElementById:i=>ids[i]||(ids[i]=new E("x")),addEventListener(){},querySelectorAll:()=>[]};
global.view=view;global.walk=function w(n,out=[]){if(n instanceof E){out.push(n);n.kids.forEach(k=>w(k,out))}return out};
new Function(js+`;
 setTimeout(()=>{loaded=true;let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log("FAIL",m)}};
  const btns=()=>walk(view).filter(e=>e.tag==="button");
  const find=t=>btns().find(e=>e.textContent.startsWith(t));
  const txt=()=>walk(view).map(e=>e._t).join(" | ");
  ok(cool===5,"default 5 min "+cool);
  go("inf");
  // finish card pass of block 0 just now
  start("inf",blockItems("inf",0,"cards"),"cards",0);round.list.forEach(v=>save(v,true,""));round=null;render();
  ok(cdLeft("inf",0)>4*60000&&cdLeft("inf",0)<=5*60000,"cooldown ~5 min "+cdLeft("inf",0));
  const stage=btns().filter(b=>b.disabled&&b.textContent.startsWith("Через"));
  ok(stage.length===3,"3 stage buttons disabled "+stage.length+" "+stage.map(b=>b.textContent));
  ok(/^Через [45]:\\d\\d$/.test(stage[0].textContent),"countdown text "+stage[0].textContent);
  // other block is free
  selected.inf=1;render();ok(!btns().some(b=>b.disabled&&b.textContent.startsWith("Через")),"block 2 free");
  // end screen offers another block, not the resting one
  start("inf",blockItems("inf",0,"choice"),"choice",0);round.list.forEach(v=>save(v,true,""));round.i=round.list.length;render();
  const nx=find("Дальше:");ok(nx&&/блок 11–20/.test(nx.textContent),"next offers other block: "+(nx&&nx.textContent));
  // time passes -> free again
  round=null;selected.inf=0;
  const old=Object.values(rounds).filter(r=>r.answers);old.forEach(r=>r.answers.forEach(a=>a.t-=6*60000));
  render();ok(cdLeft("inf",0)===0&&!btns().some(b=>b.disabled&&b.textContent.startsWith("Через")),"free after 6 min");
  // off switch
  start("inf",blockItems("inf",0,"type"),"type",0);round.list.forEach(v=>save(v,true,""));round=null;
  cool=0;render();ok(cdLeft("inf",0)===0,"off");
  // unfinished round can be continued during rest
  cool=5;start("inf",blockItems("inf",2,"cards"),"cards",2);save(round.list[0],true,"");round=null;selected.inf=2;render();
  ok(!!find("Продолжить")&&!find("Продолжить").disabled,"resume allowed");
  // settings control present
  tab="set";render();ok(txt().includes("Охлаждение блоков")&&txt().includes("5 мин")&&txt().includes("24 ч"),"setting present");
  // toggle: off hides chips and removes rest, on shows them again
  const cb=walk(view).find(e=>e.id==="coolOn");ok(cb&&cb.checked===true,"toggle on by default");
  cb.checked=false;cb.onchange();ok(cool===0&&!txt().includes("24 ч"),"toggle off: no rest, no chips");
  walk(view).find(e=>e.id==="coolOn").checked=true;walk(view).find(e=>e.id==="coolOn").onchange();ok(cool===coolMin&&txt().includes("24 ч"),"toggle on again");
  console.log("failures",fails);
 },0);`)();
