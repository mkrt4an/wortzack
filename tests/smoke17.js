// localStorage persistence + export/import (outside Claude: no window.claude)
const h=require("fs").readFileSync("vt-test.html","utf8");
const js=h.split("<script>")[1].split("</script>")[0];
class E{constructor(t){this.tag=t;this.kids=[];this.className="";this._t="";this.attrs={};this.disabled=false;this.value=""}
 append(...k){this.kids.push(...k.map(x=>typeof x==="string"?Object.assign(new E("#t"),{_t:x}):x))} setAttribute(k,v){this.attrs[k]=v} getAttribute(){return""} focus(){} select(){} setRangeText(){}
 set textContent(v){this._t=v;this.kids=[]} get textContent(){return this._t}
 click(){if(!this.disabled&&this.onclick)this.onclick()}}
const store=new Map();
global.localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
let fails=0;const ok=global.ok=(c,m)=>{if(!c){fails++;console.log("FAIL",m)}};
function session(body){
  return new Promise(res=>{
    const ids={};const view=new E("div");ids.view=view;global.window={};
    global.document={createElement:t=>new E(t),getElementById:i=>ids[i]||(ids[i]=new E("x")),addEventListener(){},querySelectorAll:()=>[]};
    global.view=view;global.walk=function w(n,out=[]){if(n instanceof E){out.push(n);n.kids.forEach(k=>w(k,out))}return out};
    global.finish=res;
    new Function(js+`;setTimeout(()=>{${body}},50)`)();
  });
}
(async()=>{
  // session 1: answer some words
  await session(`
    ok(local===true,"local mode on without window.claude");
    go("inf");
    start("inf",blockItems("inf",0,"choice").slice(0,4),"choice",0);
    round.list.forEach((v,i)=>save(v,i%2===0,i%2===0?v.de:"x"));
    const raw=localStorage.getItem(LSKEY);ok(!!raw,"saved to localStorage");
    const o=JSON.parse(raw);const r=Object.values(o)[0];
    ok(r&&r.answers.length===4,"4 answers stored "+(r&&r.answers.length));
    global.rid=round.id;finish();`);
  // session 2: fresh page load -> progress is back
  await session(`
    ok(local===true,"local mode on (reload)");
    ok(Object.keys(rounds).length===1,"rounds restored "+Object.keys(rounds).length);
    const r=Object.values(rounds)[0];ok(r.answers.length===4&&r.answers[1].ok===false,"answers intact");
    // settings has data card
    go("set");
    ok(walk(view).some(e=>e.tag==="textarea"),"textarea in settings");
    ok(walk(view).some(e=>e.tag==="button"&&e.textContent==="Экспорт"),"export button");
    // export -> wipe -> import
    const exp=exportData();ok(exp.includes('"app":"wortzack"'),"export format");
    rounds={};ok(importData(exp)===1,"import 1 record");ok(Object.keys(rounds).length===1,"restored by import");
    ok(importData("garbage")===-1,"garbage rejected");
    ok(importData('{"x":1}')===0,"foreign json: 0 records");
    ok(importData(JSON.stringify({a:{section:"inf",answers:[]}}))===1,"bare rounds object accepted");
    ok(JSON.parse(localStorage.getItem(LSKEY)).a,"import persisted");
    finish();`);
  // storage blocked -> falls back to "not saved" message, no crash
  const real=global.localStorage;global.localStorage={getItem(){throw new Error("x")},setItem(){throw new Error("blocked")},removeItem(){}};
  await session(`ok(local===false,"no local mode when storage blocked");ok(typeof rounds==="object","still runs");finish();`);
  global.localStorage=real;
  console.log("failures",fails);process.exit(fails?1:0);
})();
