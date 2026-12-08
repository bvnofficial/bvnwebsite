/* Keighran HQ v2. Runs in the browser; data saves on this device until it is connected to GoHighLevel. */
(function(){
"use strict";
const KEY="kl_hq_v2";
const S=window.HQ_SEED;
const STAGES=S.STAGES;
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid=p=>(p||"id")+Math.random().toString(36).slice(2,8);
const DAY=864e5;
const money=n=>"$"+Math.round(n||0).toLocaleString("en-AU");
const daysSince=iso=>Math.floor((Date.now()-new Date(iso).getTime())/DAY);
const daysTo=d=>Math.ceil((new Date(d+"T09:00:00").getTime()-Date.now())/DAY);
const fmtD=iso=>new Date(iso).toLocaleDateString("en-AU",{weekday:"short",day:"numeric",month:"short"});
const rel=iso=>{const n=daysSince(iso);return n<=0?"Today":n===1?"Yesterday":n+" days ago"};

/* ---------- follow up rules (match the automation plan) ---------- */
const RULES={
 0:[{id:"n1",day:0,kind:"Task",label:"Reply and log the referrer"}],
 1:[{id:"r1",day:1,kind:"Task",label:"Send the capability statement or costs agreement"}],
 2:[{id:"cs1",day:2,kind:"Email",label:"Follow up 1"},{id:"cs2",day:5,kind:"Email",label:"Follow up 2"},{id:"cs3",day:10,kind:"Call",label:"Call them"}],
 3:[{id:"ca1",day:2,kind:"Email",label:"Reminder 1"},{id:"ca2",day:5,kind:"Email",label:"Reminder 2"},{id:"ca3",day:8,kind:"Call",label:"Call them"}],
 4:[{id:"a1",day:0,kind:"Task",label:"Send the engagement email and start AML/CTF checks"}],
 5:[{id:"m1",day:3,kind:"Task",label:"Chase identity documents"}],
 6:[{id:"t1",day:2,kind:"Task",label:"Request trust funds"}]
};

/* ---------- state ---------- */
let st;
function seed(){
  const s=JSON.parse(JSON.stringify(S));
  return {v:2,enq:s.ENQ,team:s.TEAM,onb:s.ONB,renewals:s.RENEWALS,templates:s.TEMPLATES,users:s.USERS,
    me:"cindy",dash:{},trackers:[sampleTracker()],brand:{logo:null,accent:"#C24C27",name:"Keighran Legal + Advisory"},
    cost:{enq:5,items:s.COSTITEMS,status:"Draft",signed:null},cap:{enq:2,area:"Hotels",services:[],team:["t1","t4"],intro:""},
    activity:[{at:new Date().toISOString(),by:"cindy",what:"HQ set up with sample data"}]};
}
function sampleTracker(){return {id:"tr1",name:"Government matters",cols:[{k:"c1",label:"Department",type:"Text"},{k:"c2",label:"Instruction received",type:"Date"},{k:"c3",label:"Lawyer",type:"Person"},{k:"c4",label:"Status",type:"Status",opts:"Instruction in,Forms prepared,With department,Complete"},{k:"c5",label:"Standard forms checked",type:"Yes/No"}],
  rows:[{id:"x1",c1:"Department of Regional Housing (sample)",c2:new Date().toISOString().slice(0,10),c3:"Duane Keighran",c4:"Instruction in",c5:false},{id:"x2",c1:"Transport agency (sample)",c2:"",c3:"Associate (sample)",c4:"With department",c5:true}]}}
function load(){try{const r=JSON.parse(localStorage.getItem(KEY));if(r&&r.v===2)return r}catch(e){}return seed()}
function save(){try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){toast("Could not save on this device")}}
function log(what){st.activity.unshift({at:new Date().toISOString(),by:st.me,what});st.activity=st.activity.slice(0,80)}
st=load();
(function(){let q=[];try{q=JSON.parse(localStorage.getItem("kl_hq_pending")||"[]")}catch(e){}if(!q.length)return;q.forEach(x=>{const id=Math.max(0,...st.enq.map(e=>e.id))+1;st.enq.push({id,name:x.name,contact:x.contact,email:x.email,area:x.area,matter:x.matter,value:0,src:x.src,ref:x.ref,via:x.via,received:x.at,stage:0,stageAt:x.at,owner:"caitlin",fu:[],lost:null,notes:"",history:[{at:x.at,by:"caitlin",what:"Logged from the phone ("+x.via+")"}]});st.activity.unshift({at:x.at,by:"caitlin",what:"New phone enquiry: "+x.name})});localStorage.removeItem("kl_hq_pending");try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}})();

const me=()=>st.users.find(u=>u.id===st.me)||st.users[0];
const userName=id=>(st.users.find(u=>u.id===id)||{}).short||id;
const isOwner=()=>me().access==="Owner";
const isAdmin=()=>["Owner","Admin"].includes(me().access);

/* ---------- follow ups ---------- */
function nextStep(e){
  if(e.stage<0||e.paused)return null;
  const rules=RULES[e.stage]||[];const age=daysSince(e.stageAt);
  for(const r of rules){if(!e.fu.includes(r.id))return Object.assign({},r,{dueIn:r.day-age,age});}
  return null;
}
function dueList(owner){return st.enq.map(e=>({e,s:nextStep(e)})).filter(x=>x.s&&x.s.dueIn<=0&&(!owner||x.e.owner===owner)).sort((a,b)=>a.s.dueIn-b.s.dueIn)}
function upcoming(){return st.enq.map(e=>({e,s:nextStep(e)})).filter(x=>x.s&&x.s.dueIn>0).sort((a,b)=>a.s.dueIn-b.s.dueIn)}
const openEnq=()=>st.enq.filter(e=>e.stage>=0&&e.stage<4);
const won=()=>st.enq.filter(e=>e.stage>=4);
const lost=()=>st.enq.filter(e=>e.stage<0);

/* ---------- ui helpers ---------- */
function toast(t){const el=$("#toast");el.textContent=t;el.classList.add("show");clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove("show"),2400)}
function modal(title,body,buttons,wide){
  $("#modal").innerHTML=`<div class="mh"><h2>${esc(title)}</h2><button class="btn ghost" data-close>Close</button></div><div class="mb">${body}</div>${buttons&&buttons.length?`<div class="mf">${buttons.map((b,i)=>`<button class="btn ${b.cls||""}" data-mb="${i}">${esc(b.label)}</button>`).join("")}</div>`:""}`;
  $("#modal").style.width=wide?"min(900px,96vw)":"";
  $("#modal").classList.add("show");$("#scrim").classList.add("show");
  $("#modal").querySelectorAll("[data-close]").forEach(b=>b.onclick=closeModal);
  (buttons||[]).forEach((b,i)=>{$("#modal").querySelector(`[data-mb="${i}"]`).onclick=()=>{if(b.fn()!==false)closeModal()}});
  const f=$("#modal").querySelector("input,select,textarea");if(f)setTimeout(()=>f.focus(),30);
}
function closeModal(){$("#modal").classList.remove("show");$("#scrim").classList.remove("show")}
const val=id=>{const el=document.getElementById(id);return el?(el.type==="checkbox"?el.checked:el.value.trim()):""};
function download(name,text,type){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type:type||"text/plain"}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
function csv(rows){return rows.map(r=>r.map(c=>{c=String(c==null?"":c);return /[",\n]/.test(c)?'"'+c.replace(/"/g,'""')+'"':c}).join(",")).join("\n")}
function parseCSV(t){const out=[];let row=[],cur="",q=false;for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c=='"'){if(t[i+1]=='"'){cur+='"';i++}else q=false}else cur+=c}else if(c=='"')q=true;else if(c==","){row.push(cur);cur=""}else if(c=="\n"||c=="\r"){if(c=="\r"&&t[i+1]=="\n")i++;row.push(cur);out.push(row);row=[];cur=""}else cur+=c}if(cur||row.length){row.push(cur);out.push(row)}return out.filter(r=>r.some(x=>x.trim()))}
function stagePill(e){if(e.stage<0)return`<span class="pill bad">Lost</span>`;return`<span class="pill ${e.stage>=6?"good":e.stage>=4?"info":e.stage>=2?"ochre":""}">${STAGES[e.stage]}</span>`}
function fill(t,e,extra){const m=Object.assign({contact:e?e.contact.split(" ")[0]:"",name:e?e.name:"",matter:e?e.matter.toLowerCase():"",referrer:e&&e.ref?e.ref.replace(/ \(.*\)$/,""):"",link:"https://sign.keighranlegal.com/ca/"+(e?e.id:"")+"x7",documents:e?(S.DOCS[e.area]||[]).map(d=>"   "+d).join("\n"):""},extra||{});return t.replace(/\{(\w+)\}/g,(a,k)=>m[k]!=null?m[k]:a)}
const logo=()=>st.brand.logo||"assets/kla-logo.png";

/* ---------- widgets ---------- */
const W={
 welcome:{bare:1,name:"Welcome",desc:"Greeting and today's date",size:12,render(){const h=new Date().getHours();return`<div class="row" style="justify-content:space-between"><div><div style="font-size:20px;font-weight:700">Good ${h<12?"morning":h<17?"afternoon":"evening"}, ${esc(me().short)}</div><div class="muted">${new Date().toLocaleDateString("en-AU",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</div></div><div class="row"><span class="pill ochre">${dueList(st.me==="duane"?null:st.me).length} follow ups for you</span><span class="pill info">${openEnq().length} open enquiries</span></div></div>`}},
 kpi_open:{bare:1,name:"Open enquiries",desc:"Enquiries not yet accepted",size:3,render(){return kpi("Open enquiries",openEnq().length,st.enq.filter(e=>daysSince(e.received)<=7).length+" came in this week")}},
 kpi_fu:{bare:1,name:"Follow ups due",desc:"Due today or overdue",size:3,render(){const d=dueList();return kpi("Follow ups due",d.length,d.filter(x=>x.e.owner===st.me).length+" are yours")}},
 kpi_value:{bare:1,name:"Pipeline value",desc:"Estimated fees on open enquiries",size:3,render(){return kpi("Pipeline value",money(openEnq().reduce((a,e)=>a+e.value,0)),"Estimated fees, open enquiries")}},
 kpi_won:{bare:1,name:"Won this month",desc:"Accepted enquiries",size:3,render(){const w=won();return kpi("Won",w.length,money(w.reduce((a,e)=>a+e.value,0))+" in fees")}},
 kpi_conv:{bare:1,name:"Conversion",desc:"Won out of decided enquiries",size:3,render(){const w=won().length,l=lost().length;return kpi("Conversion",(w+l?Math.round(w/(w+l)*100):0)+"%",w+" won, "+l+" lost")}},
 kpi_renew:{bare:1,name:"Renewals in 60 days",desc:"Insurance, compliance, software",size:3,render(){const r=st.renewals.filter(r=>daysTo(r.due)<=60);return kpi("Renewals in 60 days",r.length,r.filter(x=>daysTo(x.due)<=14).length+" within 14 days")}},
 my_fu:{name:"My follow ups",desc:"What you need to chase today",size:8,render(){const d=dueList(st.me==="duane"?null:st.me).slice(0,6);return d.length?`<div class="list">${d.map(fuRow).join("")}</div>`:`<div class="empty">Nothing due. Nice work.</div>`},title(){return st.me==="duane"?"Follow ups due (team)":"My follow ups"},link:"followups"},
 pipe:{name:"Pipeline by stage",desc:"How many enquiries sit in each stage",size:4,render(){const mx=Math.max(1,...STAGES.map((s,i)=>st.enq.filter(e=>e.stage===i).length));return STAGES.map((s,i)=>{const n=st.enq.filter(e=>e.stage===i).length;return`<div class="brow"><span class="small">${s}</span><div class="bar"><span style="width:${n/mx*100}%"></span></div><b>${n}</b></div>`}).join("")},link:"pipeline"},
 sources:{name:"Where work comes from",desc:"Enquiries by source",size:6,render(){return bars(groupBy(st.enq,"src"))}},
 via:{name:"How enquiries arrive",desc:"Email to Duane, phone, info@, website",size:6,render(){return bars(groupBy(st.enq,"via"))}},
 recent:{name:"Latest enquiries",desc:"The newest five",size:4,render(){return`<div class="list">${st.enq.slice().sort((a,b)=>new Date(b.received)-new Date(a.received)).slice(0,5).map(e=>`<div class="it"><div><a href="#" data-enq="${e.id}" class="t">${esc(e.name)}</a><br><small class="muted">${esc(e.src)} · ${rel(e.received)}</small></div>${stagePill(e)}</div>`).join("")}</div>`},link:"tracker"},
 approvals:{name:"Waiting for Duane",desc:"Wording and costs agreements to approve",size:4,render(){const a=approvalsList();return a.length?`<div class="list">${a.map(x=>`<div class="it"><div><div class="t">${esc(x.t)}</div><small class="muted">${esc(x.s)}</small></div><button class="btn sm pri" data-go="${x.go}">Review</button></div>`).join("")}</div>`:`<div class="empty">Nothing waiting.</div>`}},
 ai_brief:{name:"Morning brief (AI assistant)",desc:"Duane's summary from email, calendar and HQ",size:8,cls:"ai",render(){return aiBrief()}},
 inbox:{name:"Inbox summary (AI assistant)",desc:"What needs a reply, with drafts ready",size:6,render(){return inboxList(4)}},
 calendar:{name:"Today's calendar",desc:"From Outlook",size:4,render(){return`<div class="list">${S.CAL.map(c=>`<div class="it"><div><div class="t">${c.t} ${esc(c.what)}</div><small class="muted">${esc(c.note)}</small></div></div>`).join("")}</div>`}},
 keydates:{name:"Key dates",desc:"Renewals and deadlines coming up",size:6,render(){return keyDates(6)}},
 renewals:{name:"Insurance and renewals",desc:"Next renewals due",size:6,render(){return`<div class="list">${st.renewals.slice().sort((a,b)=>a.due.localeCompare(b.due)).slice(0,5).map(r=>`<div class="it"><div><div class="t">${esc(r.t)}</div><small class="muted">${esc(r.cat)} · ${esc(r.owner)}</small></div>${duePill(r.due)}</div>`).join("")}</div>`},link:"renewals"},
 onboarding:{name:"New starter onboarding",desc:"Checklist progress",size:6,render(){const d=st.onb.filter(o=>o.done).length;return`<div class="row" style="justify-content:space-between"><b>Graduate Lawyer (sample), starts Feb 2027</b><span class="pill ${d===st.onb.length?"good":"warn"}">${d} of ${st.onb.length}</span></div><div class="bar" style="margin:10px 0"><span style="width:${d/st.onb.length*100}%"></span></div><div class="list">${st.onb.filter(o=>!o.done).slice(0,3).map(o=>`<div class="it"><span>${esc(o.t)}</span><small class="muted">${esc(o.who)}</small></div>`).join("")}</div>`},link:"team"},
 referrers:{name:"Top referrers",desc:"Who sends the most work",size:4,render(){return`<div class="list">${refStats().slice(0,5).map(r=>`<div class="it"><div><div class="t">${esc(r.name)}</div><small class="muted">${r.n} enquiries · ${money(r.value)}</small></div><span class="pill ${r.thanked?"good":"warn"}">${r.thanked?"Thanked":"Thank you due"}</span></div>`).join("")}</div>`},link:"referrers"},
 activity:{name:"Recent activity",desc:"What the team did in HQ",size:4,render(){return`<div class="list">${st.activity.slice(0,6).map(a=>`<div class="it"><div><div>${esc(a.what)}</div><small class="muted">${esc(userName(a.by))} · ${rel(a.at)}</small></div></div>`).join("")}</div>`}},
 note:{name:"Note",desc:"Your own text, for anything",size:4,cfg:{title:"Note",text:"Write anything here: reminders, targets, a message for the team."},render(c){return`<div style="white-space:pre-wrap">${esc(c.text)}</div>`},title(c){return c.title},edit:"note"},
 links:{name:"Quick links",desc:"Your own shortcuts",size:4,cfg:{title:"Quick links",items:[{t:"Atto",u:"https://atto.com.au"},{t:"Microsoft 365",u:"https://www.office.com"},{t:"Keighran Legal website",u:"https://keighranlegal.com"}]},render(c){return`<div class="list">${c.items.map(i=>`<div class="it"><a href="${esc(i.u)}" target="_blank" rel="noopener">${esc(i.t)}</a><small class="muted">Open</small></div>`).join("")||'<div class="empty">No links yet</div>'}</div>`},title(c){return c.title},edit:"links"},
 checklist:{name:"Checklist",desc:"A to do list you can tick off",size:4,cfg:{title:"My to do",items:[{t:"Send Caitlin's tracker export",d:false},{t:"Book IT contact for DNS records",d:false},{t:"Collect 3 capability statements",d:true}]},render(c,w){return c.items.map((i,k)=>`<label class="chk"><input type="checkbox" data-chk="${w.id}:${k}" ${i.d?"checked":""}><span style="${i.d?"text-decoration:line-through;color:#98A2B3":""}">${esc(i.t)}</span></label>`).join("")||'<div class="empty">Empty</div>'},title(c){return c.title},edit:"checklist"},
 tracker:{name:"One of your pages",desc:"Show a page you built, like Government matters",size:6,cfg:{tid:"tr1"},render(c){const t=st.trackers.find(x=>x.id===c.tid);if(!t)return`<div class="empty">This page was deleted</div>`;const cols=t.cols.slice(0,3);return`<table><thead><tr>${cols.map(x=>`<th>${esc(x.label)}</th>`).join("")}</tr></thead><tbody>${t.rows.slice(0,5).map(r=>`<tr>${cols.map(x=>`<td>${cell(x,r[x.k])}</td>`).join("")}</tr>`).join("")||`<tr><td colspan="${cols.length}" class="empty">No rows yet</td></tr>`}</tbody></table>`},title(c){const t=st.trackers.find(x=>x.id===c.tid);return t?t.name:"Page"},edit:"tracker",linkf(c){return "page:"+c.tid}}
};
function kpi(l,v,d){return`<div class="kpi"><div class="l">${esc(l)}</div><div class="v">${v}</div><div class="d">${esc(d)}</div></div>`}
function groupBy(arr,k){const o={};arr.forEach(e=>o[e[k]]=(o[e[k]]||0)+1);return o}
function bars(o){const ent=Object.entries(o).sort((a,b)=>b[1]-a[1]);const mx=Math.max(1,...ent.map(x=>x[1]));return ent.map(([k,v])=>`<div class="brow"><span class="small">${esc(k)}</span><div class="bar"><span style="width:${v/mx*100}%"></span></div><b>${v}</b></div>`).join("")}
function duePill(d){const n=daysTo(d);return`<span class="pill ${n<0?"bad":n<=14?"warn":n<=60?"ochre":""}">${n<0?Math.abs(n)+" days overdue":n===0?"Today":"In "+n+" days"}</span>`}
function fuRow(x){const e=x.e,s=x.s;return`<div class="it"><div><a href="#" data-enq="${e.id}" class="t">${esc(e.name)}</a> <span class="pill ${s.kind==="Call"?"warn":s.kind==="Email"?"ochre":"info"}">${s.kind}</span><br><small class="muted">${esc(s.label)} · ${esc(STAGES[e.stage])} ${s.age} days · ${esc(userName(e.owner))}${s.dueIn<0?` · <b style="color:var(--bad)">${-s.dueIn} days late</b>`:""}</small></div><button class="btn sm pri" data-fu="${e.id}">${s.kind==="Email"?"Preview and send":"Done"}</button></div>`}
function approvalsList(){const a=st.templates.filter(t=>!t.approved).map(t=>({t:"Email wording: "+t.name,s:"Needs Duane's OK before it can go out",go:"emails"}));if(st.cost.status==="Waiting for Duane")a.unshift({t:"Costs agreement: "+(st.enq.find(e=>e.id==st.cost.enq)||{}).name,s:"Line items ready for approval",go:"costs"});return a}
function keyDates(n){const items=st.renewals.map(r=>({d:r.due,t:r.t,s:r.cat})).concat([{d:iso(4),t:"Saltwater Resorts: exchange (sample)",s:"Matter date"},{d:iso(11),t:"Pacific Crown Hotels: HMA signing (sample)",s:"Matter date"}]).sort((a,b)=>a.d.localeCompare(b.d)).slice(0,n);return`<div class="list">${items.map(i=>`<div class="it"><div><div class="t">${esc(i.t)}</div><small class="muted">${esc(i.s)} · ${fmtD(i.d+"T09:00:00")}</small></div>${duePill(i.d)}</div>`).join("")}</div>`}
function iso(days){return new Date(Date.now()+days*DAY).toISOString().slice(0,10)}
function refStats(){const o={};st.enq.filter(e=>e.ref).forEach(e=>{const k=e.ref.replace(/ \(.*\)$/,"");o[k]=o[k]||{name:k,n:0,value:0,won:0,last:e.received,thanked:false};o[k].n++;o[k].value+=e.value;if(e.stage>=4)o[k].won++;if(e.received>o[k].last)o[k].last=e.received;if(e.thanked)o[k].thanked=true});return Object.values(o).sort((a,b)=>b.n-a.n||b.value-a.value)}
function aiBrief(){const d=dueList();const a=approvalsList();return`<div class="row" style="justify-content:space-between;margin-bottom:8px"><span class="tag">AI assistant pilot · sample</span><small class="muted">Prepared 6:00am from your email, calendar and HQ</small></div>
<div style="font-size:15px;line-height:1.6">Good morning Duane. You have <b>${S.CAL.length} meetings</b> today, the last one is the board at 4pm. <b>${S.INBOX.filter(i=>i.tag!=="FYI").length} emails</b> need you, and I have saved <b>${S.INBOX.filter(i=>i.draft).length} draft replies</b> in Outlook for you to check. JLL wants the Saltwater mark up by Monday. Cindy and Caitlin have <b>${d.length} follow ups</b> in hand, so nothing there needs you. <b>${a.length} items</b> are waiting for your approval.</div>
<div class="row" style="margin-top:12px"><button class="btn sm" data-go="ceo">Open CEO dashboard</button><button class="btn sm" data-drafts>See drafts</button></div>`}
function inboxList(n){return`<div class="list">${S.INBOX.slice(0,n).map((m,i)=>`<div class="it"><div><div class="t">${esc(m.subj)}</div><small class="muted">${esc(m.from)}: ${esc(m.sum)}</small></div><div class="row" style="flex-wrap:nowrap"><span class="pill ${m.tag==="Deadline"?"bad":m.tag==="FYI"?"":m.tag==="Referral"?"good":"ochre"}">${m.tag}</span>${m.draft?`<button class="btn sm" data-draft="${i}">Draft</button>`:""}</div></div>`).join("")}</div>`}
function cell(c,v){if(c.type==="Yes/No")return v?'<span class="pill good">Yes</span>':'<span class="pill">No</span>';if(c.type==="Date"&&v)return fmtD(v+"T09:00:00");if(c.type==="Status"&&v)return`<span class="pill ochre">${esc(v)}</span>`;if(c.type==="Number"&&v!=="")return Number(v).toLocaleString("en-AU");return esc(v)}

/* ---------- default dashboards ---------- */
function wd(type,size,cfg){const d=W[type];return{id:uid("w"),type,size:size||d.size,cfg:cfg||(d.cfg?JSON.parse(JSON.stringify(d.cfg)):{})}}
function defaults(u){
  if(u==="duane")return[{id:uid("d"),name:"My morning",widgets:[wd("ai_brief",8),wd("approvals",4),wd("kpi_value"),wd("kpi_open"),wd("kpi_won"),wd("kpi_conv"),wd("inbox",6),wd("keydates",6),wd("sources",6),wd("referrers",6)]},{id:uid("d"),name:"Firm pulse",widgets:[wd("pipe",6),wd("via",6),wd("activity",6),wd("renewals",6)]}];
  if(u==="cindy")return[{id:uid("d"),name:"My day",widgets:[wd("welcome"),wd("kpi_open"),wd("kpi_fu"),wd("kpi_value"),wd("kpi_renew"),wd("my_fu",8),wd("pipe",4),wd("renewals",6),wd("onboarding",6),wd("checklist",4),wd("tracker",8)]},{id:uid("d"),name:"Operations",widgets:[wd("renewals",6),wd("onboarding",6),wd("activity",6),wd("note",6)]}];
  if(u==="caitlin")return[{id:uid("d"),name:"My day",widgets:[wd("welcome"),wd("kpi_open"),wd("kpi_fu"),wd("kpi_won"),wd("kpi_conv"),wd("my_fu",8),wd("recent",4),wd("sources",6),wd("referrers",6)]}];
  return[{id:uid("d"),name:"My day",widgets:[wd("welcome"),wd("kpi_open"),wd("kpi_fu"),wd("my_fu",8),wd("recent",4)]}];
}
function myDash(){if(!st.dash[st.me])st.dash[st.me]=defaults(st.me);return st.dash[st.me]}
let curDash=0,editing=false;

/* ---------- navigation ---------- */
let view="home";
function navItems(){
  const d=dueList();
  const g=[
   ["Today",[["home","My dashboard"],["ceo","CEO dashboard"],["followups","Follow ups due",d.length]]],
   ["Enquiries",[["pipeline","Enquiry pipeline",openEnq().length],["tracker","Client tracker"],["referrers","Referrers"],["reports","Reports"]]],
   ["Documents",[["capability","Capability statements"],["costs","Costs agreements"],["emails","Email wording",st.templates.filter(t=>!t.approved).length]]],
   ["Running the firm",[["team","Team and onboarding"],["renewals","Insurance and renewals"]]],
   ["Your pages",st.trackers.map(t=>["page:"+t.id,t.name]).concat([["newpage","+ Build a new page"]])]
  ];
  if(isAdmin())g.push(["Admin",[["settings","Settings"]]]);
  return g;
}
function drawNav(){
  $("#nav").innerHTML=navItems().map(([g,items])=>`<div class="grp">${g}</div>`+items.map(([k,l,b])=>`<button class="nav ${k===view?"on":""}" data-nav="${k}"><span>${esc(l)}</span>${b?`<span class="b">${b}</span>`:""}</button>`).join("")).join("");
  $("#brandName").textContent=st.brand.name.replace(" + Advisory","");
  $("#brandLogo").src=st.brand.logo||"assets/kla-logo-white.png";$(".brand").classList.toggle("full",!st.brand.logo);
  const u=me();$("#whoAv").textContent=u.name.split(" ").map(x=>x[0]).join("").slice(0,2);$("#whoAv").style.background=u.color;$("#whoName").textContent=u.short;$("#whoRole").textContent=u.role;
  document.documentElement.style.setProperty("--ochre",st.brand.accent);
}
function go(k){if(k==="newpage"){newPage();return}view=k;editing=false;drawNav();render();window.scrollTo(0,0);$(".side").classList.remove("open")}
function head(t,s,extra){return`<div class="head"><div><h1>${esc(t)}</h1>${s?`<div class="sub">${esc(s)}</div>`:""}</div><div class="row">${extra||""}</div></div>`}

/* ---------- views ---------- */
const V={};
V.home=function(){
  const ds=myDash();if(curDash>=ds.length)curDash=0;const d=ds[curDash];
  return head(`${me().short}'s dashboard`,"Yours to arrange: add, move, resize or remove anything",`${editing?`<button class="btn" id="addW">+ Add a widget</button><button class="btn" id="renD">Rename</button>${ds.length>1?`<button class="btn danger" id="delD">Delete this dashboard</button>`:""}<button class="btn" id="resetD">Reset</button><button class="btn pri" id="editD">Done</button>`:`<button class="btn" id="newD">+ New dashboard</button><button class="btn pri" id="editD">Customise</button>`}`)+
  `<div class="dash-tabs">${ds.map((x,i)=>`<button class="${i===curDash?"on":""}" data-dash="${i}">${esc(x.name)}</button>`).join("")}</div>`+
  (editing?`<div class="note info">Customise mode: drag a card to move it, use the buttons on each card to resize, edit or remove it. Changes save on their own.</div>`:"")+
  `<div class="wgrid ${editing?"editing":""}" id="wgrid">${d.widgets.map(widgetHTML).join("")||'<div class="card empty" style="grid-column:span 12">This dashboard is empty. Click Customise, then Add a widget.</div>'}</div>`;
};
function widgetHTML(w){const def=W[w.type];if(!def)return"";const title=def.title?def.title(w.cfg,w):def.name;const link=def.linkf?def.linkf(w.cfg):def.link;
  return`<div class="w s${w.size} ${def.cls||""}" draggable="${editing}" data-w="${w.id}"><div class="wh"${def.bare&&!editing?' style="position:absolute;right:10px;top:8px"':""}>${def.cls==="ai"||def.bare?"":`<b>${esc(title)}</b>`}<div class="row" style="gap:4px">${!editing&&link?`<button class="btn sm ghost" data-go="${link}">Open</button>`:""}<div class="tools"><button class="tbtn" title="Move left" data-wm="-1">&lsaquo;</button><button class="tbtn" title="Move right" data-wm="1">&rsaquo;</button><button class="tbtn" title="Change size" data-ws>&#8596;</button>${def.edit?`<button class="tbtn" title="Edit" data-we>&#9998;</button>`:""}<button class="tbtn" title="Remove" data-wx>&times;</button></div></div></div>${def.render(w.cfg,w)}</div>`}

V.ceo=function(){
  const a=approvalsList();
  return head("CEO dashboard","Duane's view of the firm each morning")+
  `<div class="note info"><b>AI assistant pilot.</b> From January the brief, inbox summary and drafts come from Duane's own Microsoft 365. It only drafts and suggests. Nothing is sent without him. Below is sample data.</div>
  <div class="grid" style="grid-template-columns:2fr 1fr">
   <div class="card ai">${aiBrief()}</div>
   <div class="card"><h3>Today</h3><div class="list">${S.CAL.map(c=>`<div class="it"><div><div class="t">${c.t} ${esc(c.what)}</div><small class="muted">${esc(c.note)}</small></div></div>`).join("")}</div></div>
  </div>
  <div class="grid g4" style="margin-top:14px"><div class="card">${W.kpi_value.render()}</div><div class="card">${W.kpi_open.render()}</div><div class="card">${W.kpi_won.render()}</div><div class="card">${W.kpi_conv.render()}</div></div>
  <div class="grid g2" style="margin-top:14px">
   <div class="card"><h3>Inbox: what needs you <span class="pill info">${S.INBOX.filter(i=>i.draft).length} drafts in Outlook</span></h3>${inboxList(5)}</div>
   <div class="card"><h3>Waiting for your approval</h3>${a.length?`<div class="list">${a.map(x=>`<div class="it"><div><div class="t">${esc(x.t)}</div><small class="muted">${esc(x.s)}</small></div><button class="btn sm pri" data-go="${x.go}">Review</button></div>`).join("")}</div>`:'<div class="empty">Nothing waiting</div>'}</div>
   <div class="card"><h3>Key dates</h3>${keyDates(7)}</div>
   <div class="card"><h3>Where new work comes from</h3>${bars(groupBy(st.enq,"src"))}<h3 style="margin-top:14px">How it reaches the firm</h3>${bars(groupBy(st.enq,"via"))}</div>
   <div class="card"><h3>Biggest open enquiries</h3><div class="list">${openEnq().sort((a,b)=>b.value-a.value).slice(0,5).map(e=>`<div class="it"><div><a href="#" class="t" data-enq="${e.id}">${esc(e.name)}</a><br><small class="muted">${esc(e.matter)}</small></div><div style="text-align:right"><b>${money(e.value)}</b><br>${stagePill(e)}</div></div>`).join("")}</div></div>
   <div class="card"><h3>Connections</h3><div class="list">
    <div class="it"><div><div class="t">Microsoft 365 (email and calendar)</div><small class="muted">AI assistant pilot, drafts only</small></div><span class="pill warn">January</span></div>
    <div class="it"><div><div class="t">GoHighLevel (enquiries)</div><small class="muted">Feeds the pipeline, tracker and follow ups</small></div><span class="pill warn">Being set up</span></div>
    <div class="it"><div><div class="t">Atto (conveyancing)</div><small class="muted">Key dates, searches, deadlines</small></div><span class="pill">Checking how it connects</span></div>
    <div class="it"><div><div class="t">LEAP, then Clio</div><small class="muted">Matters stay there. Clio after the move</small></div><span class="pill">Later</span></div>
   </div></div>
  </div>`;
};

V.pipeline=function(){
  return head("Enquiry pipeline","Every enquiry from first contact to trust funds received. Drag a card to move it.",`<a class="btn" href="log-enquiry.html">Log a phone enquiry</a><button class="btn pri" id="addEnq">+ New enquiry</button>`)+
  `<div class="note">Duane copies the intake address into his first reply, so new enquiries land here on their own once GoHighLevel is connected. Nobody's inbox is connected. Phone enquiries take 30 seconds on the phone form.</div>
  <div class="kanban">${STAGES.map((s,i)=>col(s,i)).join("")}${col("Lost",-1)}</div>`;
  function col(s,i){const items=st.enq.filter(e=>e.stage===i);return`<div class="col" data-col="${i}"><h4><span>${s}</span><span>${items.length}</span></h4>${items.map(e=>{const n=nextStep(e);return`<div class="kc" draggable="true" data-card="${e.id}"><div class="t">${esc(e.name)}</div><small>${esc(e.matter)}</small><div class="meta"><span class="pill">${esc(e.area)}</span>${e.value?`<span class="pill info">${money(e.value)}</span>`:""}${n&&n.dueIn<=0?`<span class="pill warn">${esc(n.label)}</span>`:""}${e.lost?`<span class="pill bad">${esc(e.lost)}</span>`:""}</div><small style="margin-top:4px">${esc(e.src)}${e.ref?", "+esc(e.ref):""} · ${esc(userName(e.owner))}</small></div>`}).join("")||'<div class="empty">None</div>'}</div>`}
};

V.followups=function(){
  const mine=V.followups.mine;const d=dueList(mine?st.me:null);const up=upcoming().slice(0,8);
  return head("Follow ups due","What Cindy and Caitlin chase today. Duane never gets these.",`<button class="btn ${mine?"":"navy"}" id="fuAll">Everyone</button><button class="btn ${mine?"navy":""}" id="fuMine">Just mine</button>`)+
  `<div class="note">No reply to a capability statement: email on day 2 and day 5, then a call on day 10. Costs agreement not signed: reminders on day 2 and day 5, then a call on day 8. They stop the moment someone replies.</div>
  <div class="card"><h3>Due now <span class="pill ochre">${d.length}</span></h3>${d.length?`<div class="list">${d.map(fuRow).join("")}</div>`:'<div class="empty">Nothing due.</div>'}</div>
  <div class="card" style="margin-top:14px"><h3>Coming up</h3><table><thead><tr><th>Enquiry</th><th>Next step</th><th>Due</th><th>Owner</th></tr></thead><tbody>${up.map(x=>`<tr><td><a href="#" data-enq="${x.e.id}">${esc(x.e.name)}</a></td><td>${esc(x.s.label)} <span class="pill">${x.s.kind}</span></td><td>In ${x.s.dueIn} day${x.s.dueIn>1?"s":""}</td><td>${esc(userName(x.e.owner))}</td></tr>`).join("")||'<tr><td colspan="4" class="empty">Nothing scheduled</td></tr>'}</tbody></table></div>`;
};

V.tracker=function(){
  const f=V.tracker.f||{q:"",area:"",src:"",stage:""};V.tracker.f=f;
  const rows=st.enq.filter(e=>(!f.q||(e.name+e.contact+e.matter+e.ref).toLowerCase().includes(f.q.toLowerCase()))&&(!f.area||e.area===f.area)&&(!f.src||e.src===f.src)&&(f.stage===""||String(e.stage)===f.stage)).sort((a,b)=>new Date(b.received)-new Date(a.received));
  const opt=(arr,cur)=>arr.map(x=>`<option ${x===cur?"selected":""}>${esc(x)}</option>`).join("");
  return head("Client tracker","Caitlin's tracker, kept up to date from the pipeline. It replaces the Excel sheet.",`<button class="btn" id="impCsv">Import Caitlin's tracker (CSV)</button><button class="btn" id="expCsv">Export to Excel</button><button class="btn pri" id="addEnq">+ New enquiry</button>`)+
  `<div class="card"><div class="row" style="margin-bottom:10px"><input class="i" id="tq" placeholder="Search name, contact, matter or referrer" value="${esc(f.q)}" style="max-width:320px"><select class="i" id="ta" style="max-width:170px"><option value="">All areas</option>${opt(["Real Estate","Hotels","Construction","Government"],f.area)}</select><select class="i" id="ts" style="max-width:190px"><option value="">All sources</option>${opt([...new Set(st.enq.map(e=>e.src))],f.src)}</select><select class="i" id="tst" style="max-width:220px"><option value="">All stages</option>${STAGES.map((s,i)=>`<option value="${i}" ${String(i)===f.stage?"selected":""}>${s}</option>`).join("")}<option value="-1" ${f.stage==="-1"?"selected":""}>Lost</option></select><span class="muted small">${rows.length} of ${st.enq.length}</span></div>
  <div style="overflow-x:auto"><table><thead><tr><th>Client</th><th>Area</th><th>Matter</th><th>Source</th><th>Came in via</th><th>Received</th><th>Est. fees</th><th>Owner</th><th>Stage</th></tr></thead><tbody>
  ${rows.map(e=>`<tr><td><a href="#" data-enq="${e.id}"><b>${esc(e.name)}</b></a><br><small class="muted">${esc(e.contact)}</small></td><td>${esc(e.area)}</td><td>${esc(e.matter)}</td><td>${esc(e.src)}${e.ref?`<br><small class="muted">${esc(e.ref)}</small>`:""}</td><td>${esc(e.via)}</td><td>${fmtD(e.received)}</td><td>${money(e.value)}</td><td>${esc(userName(e.owner))}</td><td>${stagePill(e)}</td></tr>`).join("")||'<tr><td colspan="9" class="empty">No matches</td></tr>'}
  </tbody></table></div></div>`;
};

V.referrers=function(){
  const r=refStats();
  return head("Referrers","Who sends work to the firm, and who is due a thank you")+
  `<div class="grid g3" style="margin-bottom:14px"><div class="card">${kpi("Referrers",r.length,"Sent work this year")}</div><div class="card">${kpi("From referrals",st.enq.filter(e=>e.ref).length,"of "+st.enq.length+" enquiries")}</div><div class="card">${kpi("Thank yous due",r.filter(x=>!x.thanked).length,"Wording approved by Duane")}</div></div>
  <div class="card"><table><thead><tr><th>Referrer</th><th>Enquiries</th><th>Won</th><th>Est. fees</th><th>Last referral</th><th></th></tr></thead><tbody>${r.map(x=>`<tr><td><b>${esc(x.name)}</b></td><td>${x.n}</td><td>${x.won}</td><td>${money(x.value)}</td><td>${rel(x.last)}</td><td>${x.thanked?'<span class="pill good">Thanked</span>':`<button class="btn sm pri" data-thank="${esc(x.name)}">Send thank you</button>`}</td></tr>`).join("")}</tbody></table></div>`;
};

V.reports=function(){
  const w=won(),l=lost();const area=["Real Estate","Hotels","Construction","Government"];
  return head("Reports","Enquiries won and lost, and why")+
  `<div class="grid g4" style="margin-bottom:14px"><div class="card">${W.kpi_conv.render()}</div><div class="card">${W.kpi_won.render()}</div><div class="card">${kpi("Lost",l.length,money(l.reduce((a,e)=>a+e.value,0))+" in fees")}</div><div class="card">${W.kpi_value.render()}</div></div>
  <div class="grid g2"><div class="card"><h3>Enquiries by area</h3>${bars(groupBy(st.enq,"area"))}</div><div class="card"><h3>Estimated fees by area</h3>${area.map(a=>{const v=st.enq.filter(e=>e.area===a).reduce((s,e)=>s+e.value,0);return`<div class="brow"><span class="small">${a}</span><div class="bar"><span style="width:${v/Math.max(1,...area.map(x=>st.enq.filter(e=>e.area===x).reduce((s,e)=>s+e.value,0)))*100}%"></span></div><b class="small">${money(v/1000)}k</b></div>`}).join("")}</div>
  <div class="card"><h3>Why work was lost</h3><div class="list">${l.map(e=>`<div class="it"><div><div class="t">${esc(e.name)}</div><small class="muted">${esc(e.matter)}</small></div><span class="pill bad">${esc(e.lost)}</span></div>`).join("")||'<div class="empty">Nothing lost</div>'}</div></div>
  <div class="card"><h3>Where work comes from</h3>${bars(groupBy(st.enq,"src"))}</div></div>`;
};

V.capability=function(){
  const c=st.cap;const e=st.enq.find(x=>x.id==c.enq);const area=c.area;const svc=S.SERVICES[area]||[];if(!c.services.length)c.services=svc.slice(0,3);
  const team=st.team.filter(t=>c.team.includes(t.id));
  const intro=c.intro||`Keighran Legal + Advisory is an Aboriginal owned and run corporate law firm in Sydney. We act for developers, hotel owners and operators, investors and government on ${area.toLowerCase()} work, and we give commercially pragmatic advice.`;
  return head("Capability statements","Tailored to each client in a few minutes, so nobody needs InDesign",`<button class="btn" id="capPrint">Download PDF</button><button class="btn pri" id="capSend">Send to client</button>`)+
  `<div class="grid" style="grid-template-columns:330px 1fr;align-items:start"><div class="card">
   <label class="f"><span>Client</span><select class="i" id="capEnq">${st.enq.filter(x=>x.stage>=0).map(x=>`<option value="${x.id}" ${x.id==c.enq?"selected":""}>${esc(x.name)}</option>`).join("")}</select></label>
   <label class="f"><span>Area</span><select class="i" id="capArea">${Object.keys(S.SERVICES).map(a=>`<option ${a===area?"selected":""}>${a}</option>`).join("")}</select></label>
   <div class="f"><span style="font-size:12px;font-weight:600;color:#475467">Services to show</span>${svc.map(s=>`<label class="chk"><input type="checkbox" data-svc="${esc(s)}" ${c.services.includes(s)?"checked":""}><span>${esc(s)}</span></label>`).join("")}</div>
   <div class="f"><span style="font-size:12px;font-weight:600;color:#475467">Team on this matter</span>${st.team.filter(t=>!t.onb).map(t=>`<label class="chk"><input type="checkbox" data-tm="${t.id}" ${c.team.includes(t.id)?"checked":""}><span>${esc(t.name)} <small class="muted">${esc(t.role)}</small></span></label>`).join("")}</div>
   <label class="f"><span>Opening paragraph</span><textarea class="i" id="capIntro">${esc(intro)}</textarea></label>
   <p class="small muted">Sample wording. The firm's own capability statements become the template once Cindy sends them.</p>
  </div>
  <div class="doc" id="capDoc"><div class="dh"><div class="row"><img src="${logo()}" style="height:40px;width:auto;max-width:190px;object-fit:contain"><div><div style="font-weight:700;font-size:16px;color:var(--navy)">${esc(st.brand.name)}</div><div class="small muted">Level 25, 259 George Street, Sydney NSW 2000</div></div></div><div style="text-align:right" class="small muted">Capability statement<br>Prepared for ${esc(e?e.name:"")}</div></div>
   <h2>${esc(e?e.matter:"")}</h2><p>${esc(intro)}</p>
   <h4>How we can help</h4><ul>${c.services.filter(s=>svc.includes(s)).map(s=>`<li>${esc(s)}</li>`).join("")}</ul>
   <h4>Your team</h4>${team.map(t=>`<p style="margin:4px 0"><b>${esc(t.name)}</b>, ${esc(t.role)}${t.id==="t1"?". Former partner and deputy head of property at Colin Biggers &amp; Paisley, with earlier roles at Gilbert + Tobin, Freshfields and Jones Day.":""}</p>`).join("")}
   <h4>Recognition</h4><p>Ranked by Legal 500 for Real Estate. Best Lawyers recognition for Duane Keighran since 2021.</p>
   <h4>Next step</h4><p>We would be glad to talk through ${esc(e?e.matter.toLowerCase():"your matter")} and prepare a costs agreement.</p>
   <p class="small muted" style="margin-top:18px">Duane Keighran, Managing Director · +61 2 8231 9900 · keighranlegal.com</p></div></div>`;
};

V.costs=function(){
  const c=st.cost;const e=st.enq.find(x=>x.id==c.enq)||st.enq[0];
  const sub=c.items.reduce((a,i)=>a+lineAmt(i),0);const gst=Math.round(sub*0.1);
  const canApprove=isOwner();
  return head("Costs agreements","Itemised, approved by Duane, signed online",`<span class="pill ${c.status==="Signed"?"good":c.status==="Approved"||c.status==="Sent"?"info":c.status==="Waiting for Duane"?"warn":""}">${esc(c.status)}</span>`)+
  `<div class="grid" style="grid-template-columns:1fr 340px;align-items:start"><div class="card">
   <div class="row" style="margin-bottom:12px"><label class="f" style="margin:0;flex:1"><span>Client</span><select class="i" id="caEnq">${st.enq.filter(x=>x.stage>=0).map(x=>`<option value="${x.id}" ${x.id==c.enq?"selected":""}>${esc(x.name)}: ${esc(x.matter)}</option>`).join("")}</select></label></div>
   <table><thead><tr><th>Item</th><th>Type</th><th>Rate or amount</th><th>Hours</th><th style="text-align:right">Amount</th><th></th></tr></thead><tbody>
   ${c.items.map((i,k)=>`<tr><td><input class="i" data-ci="${k}:d" value="${esc(i.d)}"></td><td><select class="i" data-ci="${k}:type">${["Fixed","Hourly","Disbursement"].map(t=>`<option ${t===i.type?"selected":""}>${t}</option>`).join("")}</select></td><td><input class="i" type="number" data-ci="${k}:${i.type==="Hourly"?"rate":"amt"}" value="${i.type==="Hourly"?i.rate:i.amt}" style="width:110px"></td><td>${i.type==="Hourly"?`<input class="i" type="number" data-ci="${k}:hrs" value="${i.hrs}" style="width:70px">`:""}</td><td style="text-align:right">${money(lineAmt(i))}</td><td><button class="tbtn" data-cdel="${k}">&times;</button></td></tr>`).join("")}
   </tbody></table><button class="btn sm" id="caAdd" style="margin-top:8px">+ Add line item</button>
   <p class="small muted" style="margin-top:14px">Line items come from the KLA quote builder once Cindy sends it. The agreement includes the costs disclosure required under the Legal Profession Uniform Law.</p>
  </div>
  <div class="card"><h3>Summary</h3><div class="list"><div class="it"><span>Professional fees and disbursements</span><b>${money(sub)}</b></div><div class="it"><span>GST</span><b>${money(gst)}</b></div><div class="it"><span>Estimated total</span><b style="font-size:18px">${money(sub+gst)}</b></div></div>
   <div style="display:grid;gap:8px;margin-top:12px">
   ${c.status==="Draft"?`<button class="btn pri" id="caAsk">Ask Duane to approve</button>`:""}
   ${c.status==="Waiting for Duane"?(canApprove?`<button class="btn pri" id="caApprove">Approve</button>`:`<div class="note" style="margin:0">Waiting for Duane to approve. Switch to Duane (top right) to see his side.</div>`):""}
   ${c.status==="Approved"?`<button class="btn pri" id="caSend">Send as a link</button>`:""}
   ${c.status==="Sent"?`<button class="btn pri" id="caClient">Open the client's view</button><div class="small muted">Sent to ${esc(e.contact)}. Reminders on day 2 and 5, then a call on day 8.</div>`:""}
   ${c.status==="Signed"?`<div class="note info" style="margin:0">Signed by ${esc(c.signed)}. The enquiry moved to Accepted and the engagement email is queued.</div><button class="btn" id="caNew">Start a new agreement</button>`:""}
   </div></div></div>`;
};
function lineAmt(i){return i.type==="Hourly"?(+i.rate||0)*(+i.hrs||0):(+i.amt||0)}

V.emails=function(){
  return head("Email wording","Every automatic email. Duane approves the wording before anything goes out.")+
  `<div class="note">Words in curly brackets fill in on their own: {contact}, {name}, {matter}, {referrer}, {link}, {documents}.</div>
  <div class="grid g2">${st.templates.map(t=>`<div class="card"><h3><span>${esc(t.name)}</span><span class="pill ${t.approved?"good":"warn"}">${t.approved?"Approved":"Needs Duane's OK"}</span></h3><div class="small muted">${esc(t.stage)}</div><div style="margin:8px 0;font-weight:600">${esc(t.subject)}</div><div class="small" style="white-space:pre-wrap;max-height:140px;overflow:hidden;color:#475467">${esc(t.body)}</div><div class="row" style="margin-top:10px"><button class="btn sm" data-tedit="${t.id}">Edit</button>${!t.approved&&isOwner()?`<button class="btn sm pri" data-tok="${t.id}">Approve</button>`:""}</div></div>`).join("")}</div>`;
};

V.team=function(){
  const d=st.onb.filter(o=>o.done).length;
  return head("Team and onboarding","Who's who, and every new starter gets the same start",isAdmin()?`<button class="btn pri" id="addPerson">+ Add a team member</button>`:"")+
  `<div class="grid" style="grid-template-columns:1.3fr 1fr;align-items:start"><div class="card"><h3>Team</h3><table><thead><tr><th>Name</th><th>Role</th><th>Area</th><th>Practising certificate</th></tr></thead><tbody>${st.team.map(t=>`<tr><td><b>${esc(t.name)}</b>${t.onb?' <span class="pill warn">New starter</span>':""}</td><td>${esc(t.role)}</td><td>${esc(t.area)}</td><td>${t.pc?duePill(t.pc):'<span class="muted">n/a</span>'}</td></tr>`).join("")}</tbody></table></div>
  <div class="card"><h3>New starter: Graduate Lawyer (sample) <span class="pill ${d===st.onb.length?"good":"warn"}">${d} of ${st.onb.length}</span></h3>${st.onb.map(o=>`<label class="chk"><input type="checkbox" data-onb="${o.id}" ${o.done?"checked":""}><span>${esc(o.t)} <small class="muted">· ${esc(o.who)}</small></span></label>`).join("")}<div class="row" style="margin-top:8px"><input class="i" id="onbNew" placeholder="Add a step"><button class="btn" id="onbAdd">Add</button></div></div></div>`;
};

V.renewals=function(){
  const r=st.renewals.slice().sort((a,b)=>a.due.localeCompare(b.due));
  return head("Insurance and renewals","Reminders go to the owner 60, 30 and 7 days before",`<button class="btn pri" id="addRen">+ Add a renewal</button>`)+
  `<div class="card"><table><thead><tr><th>What</th><th>Type</th><th>Due</th><th></th><th>Owner</th><th>Notes</th><th></th></tr></thead><tbody>${r.map(x=>`<tr><td><b>${esc(x.t)}</b></td><td>${esc(x.cat)}</td><td>${fmtD(x.due+"T09:00:00")}</td><td>${duePill(x.due)}</td><td>${esc(x.owner)}</td><td class="small muted">${esc(x.notes)}</td><td class="row" style="flex-wrap:nowrap"><button class="btn sm" data-renok="${x.id}">Renewed</button><button class="btn sm ghost" data-redit="${x.id}">Edit</button></td></tr>`).join("")}</tbody></table></div>`;
};

V.settings=function(){
  const tab=V.settings.tab||"users";V.settings.tab=tab;
  const tabs=[["users","People and access"],["brand","Look and logo"],["data","Data"],["about","What's connected"]];
  let body="";
  if(tab==="users")body=`<div class="card"><h3>People who use HQ <button class="btn sm pri" id="addPerson">+ Add a person</button></h3><table><thead><tr><th>Name</th><th>Role</th><th>Email</th><th>Access</th><th></th></tr></thead><tbody>${st.users.map(u=>`<tr><td><span class="av" style="background:${u.color};width:26px;height:26px;font-size:11px">${esc(u.name.split(" ").map(x=>x[0]).join("").slice(0,2))}</span> <b>${esc(u.name)}</b></td><td>${esc(u.role)}</td><td>${esc(u.email)}</td><td><select class="i" data-acc="${u.id}" style="width:120px" ${u.id==="duane"?"disabled":""}>${["Owner","Admin","Team"].map(a=>`<option ${a===u.access?"selected":""}>${a}</option>`).join("")}</select></td><td>${["duane","cindy","caitlin"].includes(u.id)?"":`<button class="btn sm danger" data-udel="${u.id}">Remove</button>`}</td></tr>`).join("")}</tbody></table><p class="small muted">Each person gets their own dashboard. Owner and Admin can change settings. Team members see enquiries and their own follow ups.</p></div>`;
  if(tab==="brand")body=`<div class="card"><h3>Logo</h3><div class="row"><img src="${logo()}" style="height:64px;width:auto;max-width:260px;object-fit:contain;border:1px solid var(--line);border-radius:12px;padding:6px;background:#fff"><label class="btn">Upload a new logo<input type="file" id="logoUp" accept="image/*" hidden></label>${st.brand.logo?`<button class="btn ghost" id="logoReset">Use the K mark</button>`:""}</div>
   <h3 style="margin-top:18px">Accent colour</h3><div class="row">${["#C24C27","#B5651D","#003A45","#1F7A4D","#7A3E9D","#1F6573"].map(c=>`<button class="swatch" data-acc-c="${c}" style="background:${c};${c===st.brand.accent?"box-shadow:0 0 0 3px var(--ink)":""}"></button>`).join("")}<input type="color" id="accPick" value="${st.brand.accent}"></div>
   <h3 style="margin-top:18px">Firm name</h3><input class="i" id="firmName" value="${esc(st.brand.name)}" style="max-width:360px"></div>`;
  if(tab==="data")body=`<div class="card"><h3>Your data</h3><p>HQ saves on this device for the demo. Once GoHighLevel is connected, enquiries and the tracker come from there.</p><div class="row"><button class="btn" id="expAll">Download a backup</button><label class="btn">Restore a backup<input type="file" id="impAll" accept=".json" hidden></label><button class="btn danger" id="resetAll">Reset to sample data</button></div></div>`;
  if(tab==="about")body=`<div class="card"><h3>What feeds HQ</h3><table><thead><tr><th>System</th><th>What HQ uses it for</th><th>Status</th></tr></thead><tbody>
   <tr><td><b>GoHighLevel</b></td><td>Enquiries, pipeline, follow ups, templates, online signing</td><td><span class="pill warn">Stage 1, being set up</span></td></tr>
   <tr><td><b>Microsoft 365</b></td><td>Duane's AI assistant: summaries, drafts, calendar suggestions. Drafts only, never sends</td><td><span class="pill warn">Pilot, January</span></td></tr>
   <tr><td><b>Atto</b></td><td>Conveyancing key dates, searches and deadlines</td><td><span class="pill">Checking how it connects</span></td></tr>
   <tr><td><b>LEAP and Clio</b></td><td>Matters stay there. Clio after the move</td><td><span class="pill">Later</span></td></tr></tbody></table></div>`;
  return head("Settings","Change how HQ looks and who uses it")+`<div class="dash-tabs">${tabs.map(([k,l])=>`<button class="${k===tab?"on":""}" data-stab="${k}">${l}</button>`).join("")}</div>`+body;
};

V.page=function(id){
  const t=st.trackers.find(x=>x.id===id);if(!t)return head("Page not found","");
  const q=(V.page.q||"").toLowerCase();const rows=t.rows.filter(r=>!q||t.cols.some(c=>String(r[c.k]||"").toLowerCase().includes(q)));
  return head(t.name,"A page your team built. Add rows, change columns, or put it on a dashboard.",`<button class="btn" id="pgCols">Edit columns</button><button class="btn" id="pgDash">Add to my dashboard</button><button class="btn" id="pgExp">Export to Excel</button><button class="btn danger" id="pgDel">Delete page</button><button class="btn pri" id="pgAdd">+ Add a row</button>`)+
  `<div class="card"><input class="i" id="pgQ" placeholder="Search this page" value="${esc(V.page.q||"")}" style="max-width:300px;margin-bottom:10px"><div style="overflow-x:auto"><table><thead><tr>${t.cols.map(c=>`<th>${esc(c.label)}</th>`).join("")}<th></th></tr></thead><tbody>${rows.map(r=>`<tr>${t.cols.map(c=>`<td>${cell(c,r[c.k])}</td>`).join("")}<td class="row" style="flex-wrap:nowrap"><button class="btn sm" data-redit-row="${r.id}">Edit</button><button class="btn sm ghost danger" data-rdel="${r.id}">Delete</button></td></tr>`).join("")||`<tr><td colspan="${t.cols.length+1}" class="empty">No rows yet. Click Add a row.</td></tr>`}</tbody></table></div></div>`;
};

/* ---------- render and events ---------- */
function render(){
  const k=view.startsWith("page:")?"page":view;
  $("#content").innerHTML=k==="page"?V.page(view.slice(5)):(V[k]||V.home)();
  bind();save();
}
function bind(){
  const C=$("#content");
  C.querySelectorAll("[data-go]").forEach(b=>b.onclick=ev=>{ev.preventDefault();go(b.dataset.go)});
  C.querySelectorAll("[data-enq]").forEach(b=>b.onclick=ev=>{ev.preventDefault();openEnqModal(+b.dataset.enq)});
  C.querySelectorAll("[data-fu]").forEach(b=>b.onclick=()=>doFollowUp(+b.dataset.fu));
  C.querySelectorAll("[data-draft]").forEach(b=>b.onclick=()=>showDraft(+b.dataset.draft));
  C.querySelectorAll("[data-drafts]").forEach(b=>b.onclick=()=>showDraft(0));
  C.querySelectorAll("[data-chk]").forEach(b=>b.onchange=()=>{const[wid,k]=b.dataset.chk.split(":");const w=findW(wid);if(w){w.cfg.items[+k].d=b.checked;render()}});
  const on=(id,fn)=>{const el=document.getElementById(id);if(el)el.onclick=fn};
  on("addEnq",addEnq);
  // dashboard
  C.querySelectorAll("[data-dash]").forEach(b=>b.onclick=()=>{curDash=+b.dataset.dash;render()});
  on("editD",()=>{editing=!editing;render()});
  on("newD",()=>modal("New dashboard",`<label class="f"><span>Name</span><input class="i" id="dn" placeholder="For example: Hotels work, Monday meeting"></label><label class="f"><span>Start with</span><select class="i" id="dt"><option value="blank">An empty dashboard</option><option value="copy">A copy of this one</option></select></label>`,[{label:"Create",cls:"pri",fn(){const n=val("dn")||"New dashboard";const ds=myDash();const cp=val("dt")==="copy";ds.push({id:uid("d"),name:n,widgets:cp?JSON.parse(JSON.stringify(ds[curDash].widgets)).map(w=>Object.assign(w,{id:uid("w")})):[]});curDash=ds.length-1;editing=!cp;log("Created a dashboard: "+n);render()}}]));
  on("renD",()=>modal("Rename dashboard",`<input class="i" id="dn" value="${esc(myDash()[curDash].name)}">`,[{label:"Save",cls:"pri",fn(){myDash()[curDash].name=val("dn")||"Dashboard";render()}}]));
  on("delD",()=>modal("Delete this dashboard?",`<p>"${esc(myDash()[curDash].name)}" and its widgets will be removed. Your data stays.</p>`,[{label:"Delete",cls:"pri",fn(){myDash().splice(curDash,1);curDash=0;render()}}]));
  on("resetD",()=>modal("Reset your dashboards?",`<p>This puts ${esc(me().short)}'s dashboards back to the starting layout.</p>`,[{label:"Reset",cls:"pri",fn(){st.dash[st.me]=defaults(st.me);curDash=0;render()}}]));
  on("addW",addWidget);
  const grid=$("#wgrid");
  if(grid){grid.querySelectorAll(".w").forEach(el=>{const id=el.dataset.w;
    el.querySelectorAll("[data-wm]").forEach(b=>b.onclick=()=>moveW(id,+b.dataset.wm));
    el.querySelectorAll("[data-ws]").forEach(b=>b.onclick=()=>{const w=findW(id);const sz=[3,4,6,8,12];w.size=sz[(sz.indexOf(w.size)+1)%sz.length];render()});
    el.querySelectorAll("[data-wx]").forEach(b=>b.onclick=()=>{const d=myDash()[curDash];d.widgets=d.widgets.filter(w=>w.id!==id);render()});
    el.querySelectorAll("[data-we]").forEach(b=>b.onclick=()=>editWidget(id));
    if(editing){el.ondragstart=ev=>{ev.dataTransfer.setData("text/plain",id);el.classList.add("dragging")};el.ondragend=()=>el.classList.remove("dragging");el.ondragover=ev=>ev.preventDefault();el.ondrop=ev=>{ev.preventDefault();const from=ev.dataTransfer.getData("text/plain");if(from&&from!==id){const ws=myDash()[curDash].widgets;const a=ws.findIndex(w=>w.id===from),b2=ws.findIndex(w=>w.id===id);const [m]=ws.splice(a,1);ws.splice(b2,0,m);render()}}}
  })}
  // pipeline drag
  C.querySelectorAll("[data-card]").forEach(el=>{el.ondragstart=ev=>ev.dataTransfer.setData("text/plain",el.dataset.card);el.ondblclick=()=>openEnqModal(+el.dataset.card);el.onclick=()=>openEnqModal(+el.dataset.card)});
  C.querySelectorAll("[data-col]").forEach(col=>{col.ondragover=ev=>{ev.preventDefault();col.classList.add("drop")};col.ondragleave=()=>col.classList.remove("drop");col.ondrop=ev=>{ev.preventDefault();col.classList.remove("drop");const id=+ev.dataTransfer.getData("text/plain");const to=+col.dataset.col;if(to===-1)markLost(id);else setStage(id,to)}});
  // follow ups
  on("fuAll",()=>{V.followups.mine=false;render()});on("fuMine",()=>{V.followups.mine=true;render()});
  // tracker
  const tq=$("#tq");if(tq){tq.oninput=()=>{V.tracker.f.q=tq.value;const p=tq.selectionStart;render();const n=$("#tq");n.focus();n.setSelectionRange(p,p)};["ta","ts","tst"].forEach((id,i)=>document.getElementById(id).onchange=ev=>{V.tracker.f[["area","src","stage"][i]]=ev.target.value;render()})}
  on("expCsv",()=>{download("Keighran client tracker.csv",csv([["Client","Contact","Email","Area","Matter","Source","Referrer","Came in via","Received","Est fees","Owner","Stage"]].concat(st.enq.map(e=>[e.name,e.contact,e.email,e.area,e.matter,e.src,e.ref,e.via,e.received.slice(0,10),e.value,userName(e.owner),e.stage<0?"Lost":STAGES[e.stage]]))),"text/csv");toast("Tracker downloaded. It opens in Excel.")});
  on("impCsv",importCsv);
  // referrers
  C.querySelectorAll("[data-thank]").forEach(b=>b.onclick=()=>thankRef(b.dataset.thank));
  // capability
  const ce=$("#capEnq");if(ce){ce.onchange=()=>{st.cap.enq=+ce.value;const e=st.enq.find(x=>x.id==ce.value);if(e&&S.SERVICES[e.area]){st.cap.area=e.area;st.cap.services=[]}render()};$("#capArea").onchange=ev=>{st.cap.area=ev.target.value;st.cap.services=[];render()};
    C.querySelectorAll("[data-svc]").forEach(b=>b.onchange=()=>{const s=b.dataset.svc;st.cap.services=b.checked?st.cap.services.concat(s):st.cap.services.filter(x=>x!==s);render()});
    C.querySelectorAll("[data-tm]").forEach(b=>b.onchange=()=>{const s=b.dataset.tm;st.cap.team=b.checked?st.cap.team.concat(s):st.cap.team.filter(x=>x!==s);render()});
    $("#capIntro").onchange=ev=>{st.cap.intro=ev.target.value;render()}}
  on("capPrint",()=>printDoc($("#capDoc").outerHTML,"Capability statement"));
  on("capSend",()=>{const e=st.enq.find(x=>x.id==st.cap.enq);const t=st.templates.find(x=>x.id==="cs_cover");modal("Send capability statement",`<p class="small muted">From the firm address, with the PDF attached. Logged against ${esc(e.name)} and the stage moves on its own.</p><label class="f"><span>To</span><input class="i" value="${esc(e.contact)} <${esc(e.email)}>" disabled></label><label class="f"><span>Subject</span><input class="i" id="ms" value="${esc(fill(t.subject,e))}"></label><label class="f"><span>Message</span><textarea class="i" id="mb" style="min-height:180px">${esc(fill(t.body,e))}</textarea></label>`,[{label:"Send",cls:"pri",fn(){if(e.stage<2)setStage(e.id,2,true);log("Sent capability statement to "+e.name);toast("Sent. Follow ups start in 2 days if there's no reply.");render()}}])});
  // costs
  const ca=$("#caEnq");if(ca){ca.onchange=()=>{st.cost.enq=+ca.value;if(st.cost.status==="Signed"){st.cost.status="Draft";st.cost.signed=null}render()};
    C.querySelectorAll("[data-ci]").forEach(inp=>inp.onchange=()=>{const[k,f]=inp.dataset.ci.split(":");const it=st.cost.items[+k];it[f]=inp.type==="number"?+inp.value:inp.value;if(f==="type"){if(it.type==="Hourly"){it.rate=it.rate||650;it.hrs=it.hrs||1}else it.amt=it.amt||0}if(st.cost.status!=="Draft"&&st.cost.status!=="Signed"){st.cost.status="Draft";toast("Changed, so it needs Duane's OK again")}render()});
    C.querySelectorAll("[data-cdel]").forEach(b=>b.onclick=()=>{st.cost.items.splice(+b.dataset.cdel,1);render()})}
  on("caAdd",()=>{st.cost.items.push({d:"New item",type:"Fixed",amt:0});render()});
  on("caAsk",()=>{st.cost.status="Waiting for Duane";log("Asked Duane to approve a costs agreement");toast("Duane has it on his dashboard");render()});
  on("caApprove",()=>{st.cost.status="Approved";log("Approved a costs agreement");toast("Approved");render()});
  on("caSend",()=>{const e=st.enq.find(x=>x.id==st.cost.enq);st.cost.status="Sent";if(e.stage<3)setStage(e.id,3,true);log("Sent costs agreement to "+e.name);toast("Sent as a link to "+e.contact);render()});
  on("caClient",clientView);
  on("caNew",()=>{st.cost.status="Draft";st.cost.signed=null;render()});
  // emails
  C.querySelectorAll("[data-tok]").forEach(b=>b.onclick=()=>{const t=st.templates.find(x=>x.id===b.dataset.tok);t.approved=true;log("Approved wording: "+t.name);toast("Approved");render()});
  C.querySelectorAll("[data-tedit]").forEach(b=>b.onclick=()=>{const t=st.templates.find(x=>x.id===b.dataset.tedit);modal("Edit: "+t.name,`<label class="f"><span>Subject</span><input class="i" id="ts1" value="${esc(t.subject)}"></label><label class="f"><span>Message</span><textarea class="i" id="tb1" style="min-height:240px">${esc(t.body)}</textarea></label><p class="small muted">Saving changes means Duane approves it again.</p>`,[{label:"Save",cls:"pri",fn(){t.subject=val("ts1");t.body=document.getElementById("tb1").value;t.approved=isOwner();log("Edited wording: "+t.name);render()}}])});
  // team
  C.querySelectorAll("[data-onb]").forEach(b=>b.onchange=()=>{const o=st.onb.find(x=>x.id===b.dataset.onb);o.done=b.checked;render()});
  on("onbAdd",()=>{const t=val("onbNew");if(t){st.onb.push({id:uid("o"),t,who:"Cindy",done:false});render()}});
  on("addPerson",addPerson);
  // renewals
  on("addRen",()=>renModal());
  C.querySelectorAll("[data-redit]").forEach(b=>b.onclick=()=>renModal(b.dataset.redit));
  C.querySelectorAll("[data-renok]").forEach(b=>b.onclick=()=>{const r=st.renewals.find(x=>x.id===b.dataset.renok);const d=new Date(r.due+"T09:00:00");d.setFullYear(d.getFullYear()+1);r.due=d.toISOString().slice(0,10);log("Renewed: "+r.t);toast("Next due "+fmtD(r.due+"T09:00:00"));render()});
  // settings
  C.querySelectorAll("[data-stab]").forEach(b=>b.onclick=()=>{V.settings.tab=b.dataset.stab;render()});
  C.querySelectorAll("[data-acc]").forEach(s=>s.onchange=()=>{st.users.find(u=>u.id===s.dataset.acc).access=s.value;drawNav();render()});
  C.querySelectorAll("[data-udel]").forEach(b=>b.onclick=()=>{st.users=st.users.filter(u=>u.id!==b.dataset.udel);delete st.dash[b.dataset.udel];render()});
  const lu=$("#logoUp");if(lu)lu.onchange=()=>{const f=lu.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{st.brand.logo=r.result;drawNav();render();toast("Logo updated")};r.readAsDataURL(f)};
  on("logoReset",()=>{st.brand.logo=null;drawNav();render()});
  C.querySelectorAll("[data-acc-c]").forEach(b=>b.onclick=()=>{st.brand.accent=b.dataset.accC;drawNav();render()});
  const ap=$("#accPick");if(ap)ap.onchange=()=>{st.brand.accent=ap.value;drawNav();render()};
  const fn=$("#firmName");if(fn)fn.onchange=()=>{st.brand.name=fn.value||"Keighran Legal + Advisory";drawNav();render()};
  on("expAll",()=>download("Keighran HQ backup "+new Date().toISOString().slice(0,10)+".json",JSON.stringify(st,null,1),"application/json"));
  const ia=$("#impAll");if(ia)ia.onchange=()=>{const f=ia.files[0];if(!f)return;f.text().then(t=>{try{const d=JSON.parse(t);if(d.v!==2)throw 0;st=d;drawNav();render();toast("Backup restored")}catch(e){toast("That file isn't an HQ backup")}})};
  on("resetAll",()=>modal("Reset to sample data?",`<p>Everything on this device goes back to the sample data, including dashboards and pages you built. Download a backup first if you want to keep it.</p>`,[{label:"Reset",cls:"pri",fn(){st=seed();curDash=0;drawNav();render();toast("Reset")}}]));
  // pages
  if(view.startsWith("page:")){const t=st.trackers.find(x=>"page:"+x.id===view);if(t){
    on("pgAdd",()=>rowModal(t));C.querySelectorAll("[data-redit-row]").forEach(b=>b.onclick=()=>rowModal(t,b.dataset.reditRow));
    C.querySelectorAll("[data-rdel]").forEach(b=>b.onclick=()=>{t.rows=t.rows.filter(r=>r.id!==b.dataset.rdel);render()});
    on("pgCols",()=>newPage(t));on("pgExp",()=>download(t.name+".csv",csv([t.cols.map(c=>c.label)].concat(t.rows.map(r=>t.cols.map(c=>c.type==="Yes/No"?(r[c.k]?"Yes":"No"):r[c.k])))),"text/csv"));
    on("pgDash",()=>{myDash()[0].widgets.push(wd("tracker",6,{tid:t.id}));toast("Added to "+myDash()[0].name);log("Added "+t.name+" to a dashboard")});
    on("pgDel",()=>modal("Delete "+t.name+"?",`<p>The page and its ${t.rows.length} rows will be deleted.</p>`,[{label:"Delete",cls:"pri",fn(){st.trackers=st.trackers.filter(x=>x!==t);go("home")}}]));
    const q=$("#pgQ");if(q)q.oninput=()=>{V.page.q=q.value;const p=q.selectionStart;render();const n=$("#pgQ");n.focus();n.setSelectionRange(p,p)};
  }}
}
function findW(id){for(const d of myDash()){const w=d.widgets.find(x=>x.id===id);if(w)return w}return null}
function moveW(id,dir){const ws=myDash()[curDash].widgets;const i=ws.findIndex(w=>w.id===id);const j=i+dir;if(j<0||j>=ws.length)return;[ws[i],ws[j]]=[ws[j],ws[i]];render()}
function addWidget(){
  modal("Add a widget",`<div class="lib">${Object.entries(W).map(([k,w])=>`<button data-lib="${k}"><b>${esc(w.name)}</b><span class="small muted">${esc(w.desc)}</span></button>`).join("")}</div>`,[],true);
  $("#modal").querySelectorAll("[data-lib]").forEach(b=>b.onclick=()=>{const k=b.dataset.lib;const w=wd(k);if(k==="tracker"&&st.trackers[0])w.cfg.tid=st.trackers[0].id;myDash()[curDash].widgets.push(w);closeModal();render();toast(W[k].name+" added");if(W[k].edit)editWidget(w.id)});
}
function editWidget(id){const w=findW(id);const def=W[w.type];const c=w.cfg;
  if(def.edit==="note")modal("Edit note",`<label class="f"><span>Title</span><input class="i" id="e1" value="${esc(c.title)}"></label><label class="f"><span>Text</span><textarea class="i" id="e2">${esc(c.text)}</textarea></label>`,[{label:"Save",cls:"pri",fn(){c.title=val("e1");c.text=document.getElementById("e2").value;render()}}]);
  if(def.edit==="links")modal("Edit quick links",`<label class="f"><span>Title</span><input class="i" id="e1" value="${esc(c.title)}"></label><label class="f"><span>One link per line: name, then a comma, then the web address</span><textarea class="i" id="e2">${esc(c.items.map(i=>i.t+", "+i.u).join("\n"))}</textarea></label>`,[{label:"Save",cls:"pri",fn(){c.title=val("e1");c.items=document.getElementById("e2").value.split("\n").map(l=>l.split(",")).filter(p=>p[0].trim()).map(p=>({t:p[0].trim(),u:(p.slice(1).join(",").trim()||"#").replace(/^(?!https?:|#)/,"https://")}));render()}}]);
  if(def.edit==="checklist")modal("Edit checklist",`<label class="f"><span>Title</span><input class="i" id="e1" value="${esc(c.title)}"></label><label class="f"><span>One item per line</span><textarea class="i" id="e2">${esc(c.items.map(i=>i.t).join("\n"))}</textarea></label>`,[{label:"Save",cls:"pri",fn(){c.title=val("e1");const old=c.items;c.items=document.getElementById("e2").value.split("\n").map(t=>t.trim()).filter(Boolean).map(t=>({t,d:(old.find(o=>o.t===t)||{}).d||false}));render()}}]);
  if(def.edit==="tracker")modal("Which page?",`<select class="i" id="e1">${st.trackers.map(t=>`<option value="${t.id}" ${t.id===c.tid?"selected":""}>${esc(t.name)}</option>`).join("")}</select>`,[{label:"Save",cls:"pri",fn(){c.tid=val("e1");render()}}]);
}

/* ---------- enquiries ---------- */
function setStage(id,to,quiet){const e=st.enq.find(x=>x.id===id);if(!e||e.stage===to)return;const from=e.stage;e.stage=to;e.stageAt=new Date().toISOString();e.fu=[];e.paused=false;e.lost=to<0?e.lost:null;e.history.push({at:e.stageAt,by:st.me,what:"Moved to "+(to<0?"Lost":STAGES[to])});log(e.name+" moved to "+(to<0?"Lost":STAGES[to]));
  if(!quiet){if(to===4)toast("Accepted. The engagement email is ready for approval.");else if(to===2||to===3)toast("Follow ups start in 2 days if there's no reply");else toast(e.name+": "+STAGES[to])}
  if(from<0&&to>=0)e.lost=null;drawNav();render()}
function markLost(id){const e=st.enq.find(x=>x.id===id);modal("Why didn't "+e.name+" go ahead?",`<select class="i" id="lr"><option>Went with their existing lawyers</option><option>Fee too high</option><option>Timing</option><option>Not our area</option><option>No reply</option><option>Other</option></select><label class="chk" style="margin-top:10px"><input type="checkbox" id="lf" checked><span>Send the feedback email</span></label>`,[{label:"Mark as lost",cls:"pri",fn(){e.lost=val("lr");setStage(id,-1,true);if(val("lf"))log("Feedback email sent to "+e.name);toast("Marked as lost"+(val("lf")?". Feedback email sent.":""))}}])}
function openEnqModal(id){const e=st.enq.find(x=>x.id===id);if(!e)return;const n=nextStep(e);
  modal(e.name,`<div class="row" style="margin-bottom:10px">${stagePill(e)}<span class="pill">${esc(e.area)}</span><span class="pill info">${money(e.value)}</span>${n?`<span class="pill ${n.dueIn<=0?"warn":""}">Next: ${esc(n.label)} ${n.dueIn<=0?"(due)":"in "+n.dueIn+" days"}</span>`:""}</div>
  <div class="frow"><label class="f"><span>Contact</span><input class="i" id="m_contact" value="${esc(e.contact)}"></label><label class="f"><span>Email</span><input class="i" id="m_email" value="${esc(e.email)}"></label></div>
  <label class="f"><span>Matter</span><input class="i" id="m_matter" value="${esc(e.matter)}"></label>
  <div class="frow"><label class="f"><span>Stage</span><select class="i" id="m_stage">${STAGES.map((s,i)=>`<option value="${i}" ${i===e.stage?"selected":""}>${s}</option>`).join("")}<option value="-1" ${e.stage<0?"selected":""}>Lost</option></select></label><label class="f"><span>Owner</span><select class="i" id="m_owner">${st.users.map(u=>`<option value="${u.id}" ${u.id===e.owner?"selected":""}>${esc(u.name)}</option>`).join("")}</select></label></div>
  <div class="frow"><label class="f"><span>Source</span><input class="i" id="m_src" value="${esc(e.src)}"></label><label class="f"><span>Referred by</span><input class="i" id="m_ref" value="${esc(e.ref)}"></label></div>
  <div class="frow"><label class="f"><span>Came in via</span><input class="i" id="m_via" value="${esc(e.via)}"></label><label class="f"><span>Estimated fees (AUD)</span><input class="i" type="number" id="m_val" value="${e.value}"></label></div>
  <label class="f"><span>Notes</span><textarea class="i" id="m_notes" style="min-height:70px">${esc(e.notes)}</textarea></label>
  <div class="row" style="margin:6px 0 12px"><button class="btn sm" id="m_cap">Capability statement</button><button class="btn sm" id="m_cost">Costs agreement</button><button class="btn sm" id="m_rep">They replied</button><button class="btn sm danger" id="m_lost">Mark as lost</button></div>
  <h3 style="font-size:13px">History</h3><div class="list small">${e.history.slice().reverse().map(h=>`<div class="it"><span>${esc(h.what)}</span><small class="muted">${esc(userName(h.by))} · ${fmtD(h.at)}</small></div>`).join("")}</div>`,
  [{label:"Delete",cls:"danger",fn(){st.enq=st.enq.filter(x=>x!==e);log("Deleted "+e.name);drawNav();render()}},{label:"Save",cls:"pri",fn(){Object.assign(e,{contact:val("m_contact"),email:val("m_email"),matter:val("m_matter"),owner:val("m_owner"),src:val("m_src"),ref:val("m_ref"),via:val("m_via"),value:+val("m_val")||0,notes:document.getElementById("m_notes").value});const s=+val("m_stage");if(s!==e.stage){if(s<0){closeModal();markLost(e.id);return false}setStage(e.id,s)}else{log("Updated "+e.name);render()}}}]);
  $("#m_cap").onclick=()=>{st.cap.enq=e.id;if(S.SERVICES[e.area]){st.cap.area=e.area;st.cap.services=[]}closeModal();go("capability")};
  $("#m_cost").onclick=()=>{st.cost.enq=e.id;if(st.cost.status==="Signed"){st.cost.status="Draft";st.cost.signed=null}closeModal();go("costs")};
  $("#m_rep").onclick=()=>{e.paused=true;e.history.push({at:new Date().toISOString(),by:st.me,what:"They replied, follow ups stopped"});if(e.stage===0)setStage(e.id,1,true);closeModal();toast("Follow ups stopped for "+e.name);drawNav();render()};
  $("#m_lost").onclick=()=>{closeModal();markLost(e.id)};
}
function addEnq(){
  modal("New enquiry",`<p class="small muted">Once GoHighLevel is connected this happens on its own: Duane copies the intake address, or whoever took the call fills in this form on the phone app.</p>
  <div class="frow"><label class="f"><span>Client or company</span><input class="i" id="n_name"></label><label class="f"><span>Contact person</span><input class="i" id="n_contact"></label></div>
  <div class="frow"><label class="f"><span>Email</span><input class="i" id="n_email"></label><label class="f"><span>Area</span><select class="i" id="n_area"><option>Real Estate</option><option>Hotels</option><option>Construction</option><option>Government</option></select></label></div>
  <label class="f"><span>What it's about</span><input class="i" id="n_matter"></label>
  <div class="frow"><label class="f"><span>Source</span><select class="i" id="n_src"><option>Referral</option><option>Hotel agent</option><option>Past client</option><option>Duane's network</option><option>Government panel</option><option>Website form</option><option>Event</option></select></label><label class="f"><span>Referred by</span><input class="i" id="n_ref" placeholder="For example: CBRE Hotels"></label></div>
  <div class="frow"><label class="f"><span>Came in via</span><select class="i" id="n_via"><option>Email to Duane</option><option>Phone call to Duane</option><option>info@</option><option>Website</option></select></label><label class="f"><span>Estimated fees (AUD)</span><input class="i" type="number" id="n_val"></label></div>
  <label class="f"><span>Owner</span><select class="i" id="n_owner">${st.users.map(u=>`<option value="${u.id}" ${u.id==="caitlin"?"selected":""}>${esc(u.name)}</option>`).join("")}</select></label>`,
  [{label:"Add enquiry",cls:"pri",fn(){const name=val("n_name");if(!name){toast("Add the client's name");return false}const id=Math.max(0,...st.enq.map(e=>e.id))+1;const now=new Date().toISOString();const contact=val("n_contact")||name;st.enq.push({id,name,contact,email:val("n_email"),area:val("n_area"),matter:val("n_matter")||"New matter",value:+val("n_val")||0,src:val("n_src"),ref:val("n_ref"),via:val("n_via"),received:now,stage:0,stageAt:now,owner:val("n_owner"),fu:[],lost:null,notes:"",history:[{at:now,by:st.me,what:"Enquiry logged ("+val("n_via")+")"}]});log("New enquiry: "+name);toast(name+" added. "+userName(val("n_owner"))+" has a task to reply.");drawNav();render()}}]);
}
function doFollowUp(id){const e=st.enq.find(x=>x.id===id);const s=nextStep(e);if(!s)return;
  if(s.kind==="Email"){const t=st.templates.find(x=>x.id===s.id)||st.templates.find(x=>x.stage===STAGES[e.stage]&&x.id!=="cs_cover"&&x.id!=="ca_cover")||st.templates[1];
    modal(s.label+": "+e.name,`<p class="small muted">Wording approved by Duane. Sends from the firm address and stops the moment they reply.</p><label class="f"><span>To</span><input class="i" value="${esc(e.contact)} <${esc(e.email)}>" disabled></label><label class="f"><span>Subject</span><input class="i" value="${esc(fill(t.subject,e))}"></label><label class="f"><span>Message</span><textarea class="i" style="min-height:170px">${esc(fill(t.body,e))}</textarea></label>`,[{label:"They replied instead",fn(){e.paused=true;e.history.push({at:new Date().toISOString(),by:st.me,what:"They replied, follow ups stopped"});drawNav();render()}},{label:"Send",cls:"pri",fn(){e.fu.push(s.id);e.history.push({at:new Date().toISOString(),by:st.me,what:s.label+" sent"});log(s.label+" sent to "+e.name);toast("Sent");drawNav();render()}}]);
  }else{modal(s.label+": "+e.name,`<p>${esc(s.label)} for <b>${esc(e.name)}</b> (${esc(e.contact)}).</p><label class="f"><span>What happened?</span><textarea class="i" id="fn1" placeholder="Short note for the history"></textarea></label>`,[{label:"Mark done",cls:"pri",fn(){e.fu.push(s.id);const note=val("fn1");e.history.push({at:new Date().toISOString(),by:st.me,what:s.label+" done"+(note?": "+note:"")});log(s.label+" done for "+e.name);if(e.stage===0)setStage(e.id,1,true);toast("Done");drawNav();render()}}])}
}
function showDraft(i){const m=S.INBOX[i];const drafts={0:"Hi James,\n\nThanks for your note. Under the draft HMA the owner approves the annual budget, with the operator able to refer a dispute to an expert. I'm free Thursday at 10am or 2pm if a call suits.\n\nKind regards,\nDuane",1:"Thanks, noted the new exchange date of 19 December. We'll have the marked up contract to you by Monday.\n\nKind regards,\nDuane",3:"Thank you for the introduction to Harbourline. Caitlin will be in touch today to set up a call.\n\nKind regards,\nDuane"};
  modal("Draft reply: "+m.subj,`<div class="note info">The AI assistant saved this to Duane's Outlook drafts. It never sends. Duane edits and sends it himself.</div><div class="small muted">To: ${esc(m.from)}</div><textarea class="i" style="min-height:180px;margin-top:8px">${esc(drafts[i]||"Thanks for your email. I'll come back to you shortly.\n\nDuane")}</textarea>`,[{label:"Open in Outlook",cls:"pri",fn(){toast("In the pilot this opens the draft in Outlook")}}])}
function thankRef(name){const t=st.templates.find(x=>x.id==="ref_thanks");const e=st.enq.find(x=>x.ref&&x.ref.startsWith(name));
  modal("Thank you to "+name,`${t.approved?"":'<div class="note">This wording still needs Duane\'s OK. You can send it once he approves it in Email wording.</div>'}<label class="f"><span>Subject</span><input class="i" value="${esc(t.subject)}"></label><label class="f"><span>Message</span><textarea class="i" style="min-height:150px">${esc(fill(t.body,e,{referrer:name.split(" ")[0]}))}</textarea></label>`,t.approved?[{label:"Send",cls:"pri",fn(){st.enq.filter(x=>x.ref&&x.ref.startsWith(name)).forEach(x=>x.thanked=true);log("Thanked "+name);toast("Thank you sent");render()}}]:[{label:"Go to Email wording",cls:"pri",fn(){go("emails")}}])}
function clientView(){const c=st.cost;const e=st.enq.find(x=>x.id==c.enq);const sub=c.items.reduce((a,i)=>a+lineAmt(i),0);
  modal("What "+e.contact+" sees",`<div class="doc" style="padding:20px"><div class="dh"><div class="row"><img src="${logo()}" style="height:30px;width:auto;max-width:160px;object-fit:contain"><b>${esc(st.brand.name)}</b></div><span class="small muted">Costs agreement</span></div><p><b>${esc(e.name)}</b>: ${esc(e.matter)}</p><table><tbody>${c.items.map(i=>`<tr><td>${esc(i.d)}${i.type==="Hourly"?` <small class="muted">(${i.hrs} hours at ${money(i.rate)})</small>`:""}</td><td style="text-align:right">${money(lineAmt(i))}</td></tr>`).join("")}<tr><td>GST</td><td style="text-align:right">${money(sub*0.1)}</td></tr><tr><td><b>Estimated total</b></td><td style="text-align:right"><b>${money(sub*1.1)}</b></td></tr></tbody></table><p class="small muted">This agreement includes our costs disclosure. Hourly work is an estimate. We will tell you promptly if it changes.</p><label class="f"><span>Type your full name to sign</span><input class="i" id="sigName" value="${esc(e.contact)}"></label><label class="chk"><input type="checkbox" id="sigOk"><span>I have read and accept this costs agreement</span></label></div>`,[{label:"Sign",cls:"pri",fn(){if(!val("sigOk")){toast("Tick the box to accept");return false}c.status="Signed";c.signed=val("sigName");setStage(e.id,4,true);log(e.name+" signed the costs agreement");toast("Signed. Cindy and Duane are notified.");render()}}],true)}
function importCsv(){modal("Import Caitlin's tracker",`<p>Choose the CSV export of the Excel tracker. HQ matches the columns it knows (client, contact, email, area, matter, source, referrer, status) and skips the rest.</p><input type="file" id="csvf" accept=".csv,text/csv" class="i"><p class="small muted">To make a CSV in Excel: File, Save As, then choose CSV.</p>`,[{label:"Import",cls:"pri",fn(){const f=document.getElementById("csvf").files[0];if(!f){toast("Choose a file first");return false}f.text().then(t=>{const rows=parseCSV(t);if(rows.length<2){toast("No rows found");return}const h=rows[0].map(x=>x.toLowerCase().trim());const find=(...k)=>h.findIndex(x=>k.some(y=>x.includes(y)));const ix={name:find("client","company","name"),contact:find("contact"),email:find("email"),area:find("area","practice","type"),matter:find("matter","description","about"),src:find("source"),ref:find("referr"),status:find("status","stage")};let n=0;const now=new Date().toISOString();rows.slice(1).forEach(r=>{const g=k=>ix[k]>=0?(r[ix[k]]||"").trim():"";if(!g("name"))return;const stt=g("status").toLowerCase();const stage=stt.includes("lost")?-1:Math.max(0,STAGES.findIndex(s=>stt&&s.toLowerCase().includes(stt)));const id=Math.max(0,...st.enq.map(e=>e.id))+1;st.enq.push({id,name:g("name"),contact:g("contact")||g("name"),email:g("email"),area:g("area")||"Real Estate",matter:g("matter")||"Imported",value:0,src:g("src")||"Imported",ref:g("ref"),via:"Imported from tracker",received:now,stage,stageAt:now,owner:"caitlin",fu:[],lost:stage<0?"From old tracker":null,notes:"",history:[{at:now,by:st.me,what:"Imported from Caitlin's tracker"}],paused:true});n++});log("Imported "+n+" rows from the tracker");toast(n+" rows imported");drawNav();render()})}}])}
function addPerson(){modal("Add a person",`<p class="small muted">They get their own dashboard and an email invite to log in.</p><div class="frow"><label class="f"><span>Full name</span><input class="i" id="p_name"></label><label class="f"><span>Email</span><input class="i" id="p_email"></label></div><div class="frow"><label class="f"><span>Role</span><input class="i" id="p_role" placeholder="For example: Associate"></label><label class="f"><span>Access</span><select class="i" id="p_acc"><option>Team</option><option>Admin</option></select></label></div><label class="chk"><input type="checkbox" id="p_onb"><span>Start the new starter checklist</span></label>`,[{label:"Add",cls:"pri",fn(){const name=val("p_name");if(!name){toast("Add their name");return false}const id=uid("u");const cols=["#7A3E9D","#1F6573","#B5651D","#0F766E"];st.users.push({id,name,short:name.split(" ")[0],role:val("p_role")||"Team member",access:val("p_acc"),email:val("p_email"),color:cols[st.users.length%cols.length]});st.team.push({id:uid("t"),name,role:val("p_role")||"Team member",area:"",start:"New",pc:"",onb:val("p_onb")});log("Added "+name+" to HQ");toast(name+" added with their own dashboard. Invite sent.");drawNav();render()}}])}
function renModal(id){const r=id?st.renewals.find(x=>x.id===id):{t:"",cat:"Insurance",due:iso(30),owner:"Cindy",notes:""};
  modal(id?"Edit renewal":"Add a renewal",`<label class="f"><span>What</span><input class="i" id="r_t" value="${esc(r.t)}"></label><div class="frow"><label class="f"><span>Type</span><select class="i" id="r_c">${["Insurance","Compliance","Premises","Software","Other"].map(c=>`<option ${c===r.cat?"selected":""}>${c}</option>`).join("")}</select></label><label class="f"><span>Due</span><input class="i" type="date" id="r_d" value="${r.due}"></label></div><div class="frow"><label class="f"><span>Owner</span><input class="i" id="r_o" value="${esc(r.owner)}"></label><label class="f"><span>Notes</span><input class="i" id="r_n" value="${esc(r.notes)}"></label></div>`,
  (id?[{label:"Delete",cls:"danger",fn(){st.renewals=st.renewals.filter(x=>x!==r);render()}}]:[]).concat([{label:"Save",cls:"pri",fn(){if(!val("r_t")||!val("r_d")){toast("Add what it is and the due date");return false}Object.assign(r,{t:val("r_t"),cat:val("r_c"),due:val("r_d"),owner:val("r_o"),notes:val("r_n")});if(!id){r.id=uid("r");st.renewals.push(r)}log("Saved renewal: "+r.t);render()}}]))}

/* ---------- build your own page ---------- */
function newPage(t){const edit=!!t;t=t||{name:"",cols:[{k:"c1",label:"Name",type:"Text"},{k:"c2",label:"Due",type:"Date"},{k:"c3",label:"Status",type:"Status",opts:"Not started,In progress,Done"}]};
  const types=["Text","Number","Date","Person","Status","Yes/No"];
  const rowH=(c,i)=>`<div class="frow" style="grid-template-columns:1fr 130px 1fr 34px;align-items:center;margin-bottom:6px" data-crow="${i}"><input class="i" data-cl value="${esc(c.label)}" placeholder="Column name"><select class="i" data-ct>${types.map(x=>`<option ${x===c.type?"selected":""}>${x}</option>`).join("")}</select><input class="i" data-co value="${esc(c.opts||"")}" placeholder="Status choices, with commas"><button class="tbtn" data-cx>&times;</button></div>`;
  modal(edit?"Edit columns":"Build a new page",`${edit?"":'<p class="small muted">Make your own tracker for anything: government matters, leave, marketing events, Coastrek. It appears in the menu under Your pages and can go on any dashboard.</p>'}<label class="f"><span>Page name</span><input class="i" id="pg_n" value="${esc(t.name)}" placeholder="For example: Hotel deals 2027"></label><div class="f"><span style="font-size:12px;font-weight:600;color:#475467">Columns</span><div id="pgcols">${t.cols.map(rowH).join("")}</div><button class="btn sm" id="pgcAdd">+ Add a column</button></div>`,[{label:edit?"Save":"Create page",cls:"pri",fn(){const name=val("pg_n");if(!name){toast("Give the page a name");return false}const cols=[...document.querySelectorAll("[data-crow]")].map((r,i)=>{const old=t.cols[+r.dataset.crow];return{k:old&&edit?old.k:"c"+uid(""),label:r.querySelector("[data-cl]").value.trim()||"Column "+(i+1),type:r.querySelector("[data-ct]").value,opts:r.querySelector("[data-co]").value}});if(!cols.length){toast("Add at least one column");return false}if(edit){t.name=name;t.cols=cols;render()}else{const nt={id:uid("tr"),name,cols,rows:[]};st.trackers.push(nt);log("Built a new page: "+name);go("page:"+nt.id)}drawNav()}}]);
  const box=$("#pgcols");const wire=()=>box.querySelectorAll("[data-cx]").forEach(b=>b.onclick=()=>b.parentElement.remove());wire();
  $("#pgcAdd").onclick=()=>{box.insertAdjacentHTML("beforeend",rowH({label:"",type:"Text"},t.cols.length+box.children.length+100));wire()};
}
function rowModal(t,rid){const r=rid?t.rows.find(x=>x.id===rid):{};
  modal(rid?"Edit row":"Add a row",t.cols.map(c=>{const v=r[c.k];const nm="rf_"+c.k;
   if(c.type==="Yes/No")return`<label class="chk"><input type="checkbox" id="${nm}" ${v?"checked":""}><span>${esc(c.label)}</span></label>`;
   if(c.type==="Status")return`<label class="f"><span>${esc(c.label)}</span><select class="i" id="${nm}">${(c.opts||"").split(",").map(o=>o.trim()).filter(Boolean).map(o=>`<option ${o===v?"selected":""}>${esc(o)}</option>`).join("")}</select></label>`;
   if(c.type==="Person")return`<label class="f"><span>${esc(c.label)}</span><select class="i" id="${nm}"><option></option>${st.team.map(p=>`<option ${p.name===v?"selected":""}>${esc(p.name)}</option>`).join("")}</select></label>`;
   return`<label class="f"><span>${esc(c.label)}</span><input class="i" id="${nm}" type="${c.type==="Date"?"date":c.type==="Number"?"number":"text"}" value="${esc(v==null?"":v)}"></label>`}).join(""),
  [{label:"Save",cls:"pri",fn(){const o=rid?r:{id:uid("x")};t.cols.forEach(c=>o[c.k]=val("rf_"+c.k));if(!rid)t.rows.push(o);log((rid?"Updated a row in ":"Added a row to ")+t.name);render()}}])}

/* ---------- print ---------- */
function printDoc(html,title){const w=window.open("","_blank");if(!w){toast("Allow pop ups to download the PDF");return}w.document.write(`<!DOCTYPE html><html><head><title>${esc(title)}</title><link rel="stylesheet" href="assets/hq.css"><style>body{background:#fff}.doc{border:0;box-shadow:none;margin:0 auto}@page{margin:14mm}</style></head><body>${html}<script>setTimeout(()=>print(),400)<\/script></body></html>`);w.document.close()}

/* ---------- search and shell ---------- */
function setupShell(){
  $("#nav").onclick=ev=>{const b=ev.target.closest("[data-nav]");if(b)go(b.dataset.nav)};
  $("#who").onclick=ev=>{ev.stopPropagation();$("#whoMenu").innerHTML=`<div class="small muted" style="padding:6px 8px">View HQ as</div>`+st.users.map(u=>`<button data-as="${u.id}"><span class="av" style="background:${u.color}">${esc(u.name.split(" ").map(x=>x[0]).join("").slice(0,2))}</span><span><b>${esc(u.name)}</b><br><small class="muted">${esc(u.role)} · ${esc(u.access)}</small></span></button>`).join("");$("#whoMenu").classList.toggle("show");$("#whoMenu").querySelectorAll("[data-as]").forEach(b=>b.onclick=()=>{st.me=b.dataset.as;curDash=0;$("#whoMenu").classList.remove("show");if(view==="settings"&&!isAdmin())view="home";drawNav();render();toast("Now viewing as "+me().short)})};
  document.addEventListener("click",()=>{$("#whoMenu").classList.remove("show");$("#sres").classList.add("hide")});
  $("#scrim").onclick=closeModal;document.addEventListener("keydown",ev=>{if(ev.key==="Escape")closeModal()});
  const q=$("#q");q.oninput=()=>{const t=q.value.toLowerCase().trim();const r=$("#sres");if(!t){r.classList.add("hide");return}const hits=st.enq.filter(e=>(e.name+" "+e.contact+" "+e.matter+" "+e.ref).toLowerCase().includes(t)).slice(0,6);r.innerHTML=hits.length?hits.map(e=>`<button data-sr="${e.id}"><span><b>${esc(e.name)}</b><br><small class="muted">${esc(e.matter)}</small></span></button>`).join(""):`<div class="empty">No enquiries match</div>`;r.classList.remove("hide");r.querySelectorAll("[data-sr]").forEach(b=>b.onclick=()=>{r.classList.add("hide");q.value="";openEnqModal(+b.dataset.sr)})};
  q.onclick=ev=>ev.stopPropagation();
  $("#burger").onclick=()=>$(".side").classList.toggle("open");
}
setupShell();
if(me().id==="duane")view="home";
drawNav();render();
window.KLHQ={go,state:()=>st};
})();
