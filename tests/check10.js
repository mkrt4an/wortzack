const h=require("fs").readFileSync("vt-test.html","utf8");
const js=h.split("<script>")[1].split("</script>")[0].replace(/init\(\);\s*$/,"");
class E{constructor(){this.kids=[];this.attrs={}} append(...k){this.kids.push(...k)} setAttribute(){} set textContent(v){} get textContent(){return""} click(){}}
global.window={};global.document={createElement:()=>new E,getElementById:()=>new E,addEventListener(){}};
const out=new Function(js+";return {ITEMS,VERBS,BYKEY,options,CONJ,EXS,PIC,BLOCKS,strip,plain,ALT}")();
const {ITEMS,VERBS,options,CONJ,EXS,PIC}=out;
console.log("verbs",VERBS.length,"inf",ITEMS.inf.length,"per",ITEMS.per.length,"perf",ITEMS.perf.length,"blocks",out.BLOCKS);
let bad=0;
for(const s of ["inf","per","perf"])ITEMS[s].forEach(v=>{
  if(!v.sde||!v.sru){bad++;console.log("no ex",s,v.q)}
  for(let i=0;i<10;i++){const o=options(v),de=o.map(x=>x.de);if(o.length!==4||new Set(de).size!==4||!de.includes(v.de)){bad++;console.log("opts",s,v.q,de);break}}});
VERBS.slice(100).forEach(v=>{if(!PIC[v.de])console.log("no pic",v.de)});
const refl=ITEMS.perf.filter(x=>x.mid);console.log("reflexive perf:",refl.map(x=>x.show).join(" | "));
const it=out.BYKEY.per[(VERBS.find(v=>v.de==="sich freuen").n)*10+0];console.log("per refl:",it.show,"| strip:",out.strip(it,"ich freue mich"),"|",out.strip(it,"freue mich"));
const pf=ITEMS.perf.find(x=>x.q==="Perfekt: sich freuen");console.log("options:",options(pf).map(x=>x.de).join(" / "));
const pz=ITEMS.perf.find(x=>x.q==="Perfekt: teilnehmen");console.log("options:",options(pz).map(x=>x.de).join(" / "));
console.log("problems",bad);
