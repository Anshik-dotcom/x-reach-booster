const $=id=>document.getElementById(id);
const KEY="xrb-mobile-v1";
let posts=JSON.parse(localStorage.getItem(KEY)||"[]");
function scorePost(text){
 const t=text.trim(), words=t?t.split(/\s+/):[], tags=(t.match(/#/g)||[]).length;
 let score=35, tips=[];
 if(!t)return {score:0,tips:["Write something to analyse."]};
 if(t.length>=60&&t.length<=240){score+=12;tips.push("A readable length: concise but gives room for context.");}
 else if(t.length<45)tips.push("Consider adding a little context or a specific detail.");
 if(words.length>=8&&words.length<=35)score+=12;
 if(/\b(why|how|honestly|unpopular opinion|finally|deserves|remember|never|always|imagine|what a)\b/i.test(t)){score+=12;tips.push("There is a curiosity or opinion-led hook.");}
 if(/[?!]/.test(t)){score+=6;tips.push("A clear question may invite a genuine response.");}
 if(/\b(RR|Rajasthan Royals|cricket|Team India|IPL|Rohit|Sanju|Jaiswal)\b/i.test(t)){score+=8;tips.push("The topic is recognisable to cricket audiences.");}
 if(tags>3){score-=10;tips.push("Try fewer hashtags; use only the most relevant ones.");}
 if(/https?:\/\//i.test(t)){score-=5;tips.push("Consider whether the link is necessary in the main post.");}
 if(words.length>45)tips.push("This may work better as a thread or a shorter single post.");
 if(!tips.length)tips.push("Make the point more specific and give readers a reason to care.");
 return {score:Math.max(0,Math.min(100,score)),tips};
}
function persist(){localStorage.setItem(KEY,JSON.stringify(posts));render();}
function render(){
 $("total").textContent=posts.length;
 const avg=posts.length?Math.round(posts.reduce((s,p)=>s+p.score,0)/posts.length):null;
 $("average").textContent=avg===null?"—":avg+"/100";
 const withMetrics=posts.filter(p=>p.impressions>0);
 const er=withMetrics.length?withMetrics.reduce((s,p)=>s+((p.likes+p.reposts+p.replies)/p.impressions*100),0)/withMetrics.length:null;
 $("engagement").textContent=er===null?"—":er.toFixed(1)+"%";
 $("empty").hidden=posts.length>0;
 $("posts").innerHTML="";
 posts.slice().reverse().forEach(p=>{
  const el=document.createElement("article");el.className="post";
  const top=document.createElement("div");top.className="posttop";
  const date=document.createElement("span");date.className="submeta";date.textContent=new Date(p.created).toLocaleString();
  const badge=document.createElement("span");badge.className="tag";badge.textContent=p.score+"/100 writing";
  top.append(date,badge);
  const body=document.createElement("div");body.className="posttext";body.textContent=p.text;
  const bottom=document.createElement("div");bottom.className="postbottom";
  const metrics=document.createElement("span");metrics.textContent=p.impressions!=null?`Views ${p.impressions} · ♥ ${p.likes||0} · Reposts ${p.reposts||0} · Replies ${p.replies||0}`:"Metrics not entered";
  const del=document.createElement("button");del.className="delete";del.textContent="Delete";del.onclick=()=>{if(confirm("Delete this saved post?")){posts=posts.filter(x=>x.id!==p.id);persist();}};
  bottom.append(metrics,del);el.append(top,body,bottom);$("posts").append(el);
 });
 const select=$("metricPost"), old=select.value;select.innerHTML='<option value="">Choose a saved post</option>';
 posts.forEach(p=>{const o=document.createElement("option");o.value=p.id;o.textContent=p.text.slice(0,65)+(p.text.length>65?"…":"");select.append(o)});
 if(posts.some(p=>p.id===old))select.value=old;
}
function analyseDraft(){
 const text=$("postText").value, r=scorePost(text);
 $("charCount").textContent=text.length+" / 280";
 $("score").textContent=text.trim()?"Score: "+r.score+"/100":"Score: —";
 $("feedback").innerHTML="";
 const ul=document.createElement("ul");
 r.tips.forEach(t=>{const li=document.createElement("li");li.textContent=t;ul.append(li)});
 $("feedback").append(ul);
}
$("postText").addEventListener("input",analyseDraft);
$("savePost").onclick=()=>{
 const text=$("postText").value.trim();if(!text){alert("Paste or write a post first.");return;}
 const r=scorePost(text);posts.push({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),text,score:r.score,created:new Date().toISOString(),impressions:null,likes:0,reposts:0,replies:0});
 persist();$("postText").value="";analyseDraft();alert("Post saved to this device.");
};
$("clearDraft").onclick=()=>{$("postText").value="";analyseDraft();};
$("saveMetrics").onclick=()=>{
 const id=$("metricPost").value;if(!id){alert("Choose a saved post.");return;}
 const p=posts.find(x=>x.id===id);if(!p)return;
 for(const k of ["impressions","likes","reposts","replies"]){const v=$(k).value;p[k]=v===""?0:Math.max(0,Number(v));}
 persist();alert("Metrics saved.");
};
$("metricPost").onchange=()=>{
 const p=posts.find(x=>x.id===$("metricPost").value);if(!p)return;
 ["impressions","likes","reposts","replies"].forEach(k=>$(k).value=p[k]??"");
};
$("export").onclick=()=>{
 const esc=v=>'"'+String(v??"").replace(/"/g,'""')+'"';
 const rows=[["text","date","writing_score","impressions","likes","reposts","replies"],...posts.map(p=>[p.text,p.created,p.score,p.impressions,p.likes,p.reposts,p.replies])];
 const blob=new Blob([rows.map(r=>r.map(esc).join(",")).join("\n")],{type:"text/csv"});
 const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="x-reach-booster.csv";a.click();URL.revokeObjectURL(a.href);
};
render();analyseDraft();
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));