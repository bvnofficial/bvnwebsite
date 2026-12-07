"use strict";
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
let TEAM = [];
let OWNER = "Duane";
let calView = "day";

async function api(path, opts = {}) {
  const res = await fetch(path, {
    method: opts.method || "GET",
    headers: opts.body ? {"Content-Type": "application/json"} : {},
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    credentials: "same-origin",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong");
  return data;
}

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2400);
}

const parseIso = (iso) => new Date(iso.length === 10 ? iso + "T00:00:00" : iso.slice(0, 19));
const fmtDate = (iso) => iso ? parseIso(iso).toLocaleDateString("en-AU", {weekday: "short", day: "numeric", month: "short"}) : "";
const fmtTime = (iso) => iso ? parseIso(iso).toLocaleTimeString("en-AU", {hour: "numeric", minute: "2-digit"}) : "";
const initials = (name) => String(name || "?").replace(/[^A-Za-z ]/g, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "?";
const colour = (name) => "c" + ([...String(name)].reduce((a, c) => a + c.charCodeAt(0), 0) % 5);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/* ---------------------------------------------------------------- header and hero */
async function loadMe() {
  const me = await api("/api/me");
  TEAM = me.team;
  OWNER = me.owner;
  const hour = new Date().getHours();
  const part = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  $("#hello").textContent = `${part}, ${me.owner}`;
  $("#today").textContent = new Date().toLocaleDateString("en-AU", {weekday: "long", day: "numeric", month: "long", year: "numeric"});
  if (me.mode !== "live") $("#mode").hidden = false;
  $("#addAssignee").innerHTML = TEAM.map((p) => `<option value="${esc(p.email)}">${esc(p.name)}</option>`).join("");
  if (!sessionStorage.getItem("kla_chat")) {
    addMsg("ai", `Hi ${me.owner}. I've been through your inbox, calendar and the enquiries. Ask me what's on, who's waiting on what, or anything in the firm's documents. You can type, or press the mic and just talk.`);
  }
}

const KPI = {};
function setKpi(id, n, hot) {
  KPI[id] = n;
  const el = $("#" + id);
  el.textContent = n;
  el.closest(".kpi").classList.toggle("hot", !!hot && n > 0);
  const parts = [];
  if (KPI.kMeet !== undefined) parts.push(KPI.kMeet ? plural(KPI.kMeet, "meeting", "meetings") + " today" : "a clear calendar today");
  if (KPI.kMail) parts.push(plural(KPI.kMail, "email waits", "emails wait") + " on your reply, drafts ready");
  if (KPI.kFollow) parts.push(plural(KPI.kFollow, "enquiry needs", "enquiries need") + " a follow up from the team");
  if (parts.length) $("#heroLine").textContent = parts.join(", ").replace(/^./, (c) => c.toUpperCase()) + ".";
}

/* ---------------------------------------------------------------- summary */
let briefText = "";
async function loadBrief() {
  const {brief} = await api("/api/brief");
  if (!brief) {
    briefText = "";
    $("#brief").innerHTML = `<div class="empty">Your summary is written at 6.30am each day. Press Update to write one now.</div>`;
    $("#briefTime").textContent = "";
    return;
  }
  briefText = brief.text;
  $("#brief").innerHTML = brief.text.split("\n").filter(Boolean).map((l) => `<p>${esc(l)}</p>`).join("");
  $("#briefTime").textContent = "Written " + fmtDate(brief.created) + ", " + fmtTime(brief.created);
}

/* ---------------------------------------------------------------- email */
function mailItem(r, showDraft) {
  const name = r.from_name || r.from_email;
  const links = [];
  if (showDraft && r.draft) links.push(`<a class="btn small" href="${esc(r.draft.web_link)}" target="_blank" rel="noopener">Open draft</a>`);
  if (r.web_link) links.push(`<a class="btn small" href="${esc(r.web_link)}" target="_blank" rel="noopener">Open</a>`);
  const meta = [];
  if (showDraft && r.draft) meta.push(`<span class="badge good">Draft ready</span>`);
  (r.suggested_events || []).forEach((e) => meta.push(`<span class="badge info">Held ${esc(fmtDate(e.date))}</span>`));
  return `<li><span class="av ${colour(name)}">${esc(initials(name))}</span>
    <div class="body"><div><span class="who">${esc(name)}</span> <span class="muted small">${esc(fmtTime(r.received || ""))}</span></div>
    <div class="subj">${esc(r.subject)}</div><div class="sum">${esc(r.summary || r.reason || "")}</div>
    ${meta.length ? `<div class="meta">${meta.join("")}</div>` : ""}</div>
    <div class="actions">${links.join("")}</div></li>`;
}

async function loadInbox() {
  const d = await api("/api/inbox");
  $("#mailStats").innerHTML = `<span><b>${d.needs_reply.length}</b>need a reply</span><span><b>${d.for_info.length}</b>for information</span>
    <span><b>${d.internal.length}</b>from the team</span><span><b>${d.moved.length}</b>moved out</span>`;
  $("#needsReply").innerHTML = d.needs_reply.map((r) => mailItem(r, true)).join("") || `<li class="empty">Nothing waiting on you.</li>`;
  $("#forInfo").innerHTML = d.for_info.concat(d.internal).map((r) => mailItem(r, false)).join("") || `<li class="empty">Nothing here.</li>`;
  $("#moved").innerHTML = d.moved.map((r) => mailItem({...r, summary: r.reason}, false)).join("") || `<li class="empty">Nothing moved.</li>`;
  setKpi("kMail", d.needs_reply.length, true);
}

/* ---------------------------------------------------------------- calendar */
async function loadCalendar() {
  const d = await api("/api/calendar?view=" + calView);
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
  $("#calendar").innerHTML = d.days.map((day) => `<div class="day ${day.is_today ? "today" : ""}">
    <h3>${esc(day.label)}${day.is_today ? ", today" : ""}</h3>
    ${day.events.map((e) => {
      const s = parseIso(e.start), en = parseIso(e.end);
      const now = day.is_today && s.getHours() * 60 + s.getMinutes() <= nowMin && en.getHours() * 60 + en.getMinutes() > nowMin;
      const title = e.web_link ? `<a href="${esc(e.web_link)}" target="_blank" rel="noopener">${esc(e.subject)}</a>` : esc(e.subject);
      return `<div class="ev ${e.suggested ? "sug" : ""} ${now ? "now" : ""}"><span class="t">${esc(e.time)}</span>
        <div class="s"><b>${title}</b><span class="small muted">${e.all_day ? "All day" : esc(e.time) + " to " + esc(e.end_time)}${e.location ? " | " + esc(e.location) : ""}</span></div></div>`;
    }).join("") || `<div class="empty small">Nothing booked.</div>`}
  </div>`).join("");
  if (calView === "day") setKpi("kMeet", d.days[0].events.filter((e) => !e.suggested).length);
}

async function loadKeyDates() {
  const {key_dates} = await api("/api/key-dates");
  $("#keyDates").innerHTML = key_dates.map((k) => {
    const dt = k.date ? parseIso(k.date) : null;
    return `<li class="${k.suggested ? "sug" : ""}"><div class="cal-chip"><div class="m">${dt ? esc(dt.toLocaleDateString("en-AU", {month: "short"})) : ""}</div>
      <div class="d">${dt ? dt.getDate() : ""}</div></div>
      <div class="body"><b>${esc(k.subject)}</b><span class="small muted">${esc(k.when)}${k.suggested ? " | suggested, accept it in Outlook" : ""}</span></div></li>`;
  }).join("") || `<li class="empty">No key dates in the next 14 days.</li>`;
  const week = new Date(); week.setDate(week.getDate() + 7);
  setKpi("kDates", key_dates.filter((k) => k.date && parseIso(k.date) <= week).length, true);
}

/* ---------------------------------------------------------------- tasks */
const personOptions = (selected) => TEAM.map((p) => `<option value="${esc(p.email)}" ${p.email === selected ? "selected" : ""}>${esc(p.name)}</option>`).join("");

async function loadTasks() {
  const d = await api("/api/tasks");
  $("#approveCount").textContent = d.to_approve.length;
  $("#toApprove").innerHTML = d.to_approve.map((t) => `<li data-id="${esc(t.id)}"><span class="av ${colour(t.assignee)}">${esc(initials(t.assignee))}</span><div class="body">
      <div class="title">${esc(t.task)}</div>
      <div class="src">From ${t.source === "meeting" ? "the meeting" : "your email"} "${esc(t.source_title)}"</div>
      <div class="row"><select data-f="assignee_email">${personOptions(t.assignee_email)}</select>
      <input type="date" data-f="due" value="${esc(t.due || "")}"></div></div>
      <div class="row"><button class="small primary" data-act="open">Approve</button><button class="small" data-act="dismissed">Dismiss</button></div></li>`).join("")
    || `<li class="empty">Nothing to approve.</li>`;
  const people = Object.keys(d.open_by_person);
  $("#openTasks").innerHTML = people.map((name) => `<div class="person"><h3><span class="av ${colour(name)}">${esc(initials(name))}</span>${esc(name)}
      <span class="badge muted">${d.open_by_person[name].length}</span></h3>
    ${d.open_by_person[name].map((t) => `<div class="task ${t.overdue ? "overdue" : ""}" data-id="${esc(t.id)}">
      <span class="txt">${esc(t.task)}</span>
      <span class="due">${t.due ? (t.overdue ? "Overdue " : "") + esc(fmtDate(t.due)) : ""}</span>
      ${t.due_soon ? `<span class="badge warn">Soon</span>` : ""}
      <button class="small" data-act="done" title="Mark done">Done</button></div>`).join("")}</div>`).join("")
    || `<div class="empty">No open tasks.</div>`;
  $("#doneTasks").innerHTML = d.done_recently.map((t) => `<li><span class="av ${colour(t.assignee)}">${esc(initials(t.assignee))}</span>
    <div class="body"><div class="subj">${esc(t.task)}</div><div class="sum">${esc(t.assignee)}</div></div></li>`).join("") || `<li class="empty">Nothing yet.</li>`;
  setKpi("kTasks", d.to_approve.length, true);
}

async function setTask(id, status, row) {
  const changes = {status};
  if (row) row.querySelectorAll("[data-f]").forEach((el) => (changes[el.dataset.f] = el.value || null));
  await api("/api/tasks/" + id, {method: "PATCH", body: changes});
  toast(status === "open" ? "Task approved" : status === "done" ? "Marked done" : "Dismissed");
  await Promise.all([loadTasks(), loadBrief()]);
}

/* ---------------------------------------------------------------- enquiries */
async function loadEnquiries() {
  const d = await api("/api/enquiries");
  if (!d.connected) {
    $("#enquiries").innerHTML = `<div class="empty">${esc(d.message)}</div>`;
    setKpi("kFollow", 0);
    return;
  }
  if (d.link) { $("#enqLink").href = d.link; $("#enqLink").hidden = false; }
  const max = Math.max(1, ...d.stages.map((s) => s.count));
  const funnel = d.stages.map((s) => `<div><div class="bar ${s.count ? "h" + Math.max(1, Math.ceil(s.count / max * 6)) : "zero"}"></div>
    <b>${s.count}</b><span>${esc(s.name)}</span></div>`).join("");
  const item = (x, badge) => `<li><span class="av ${colour(x.company || x.name)}">${esc(initials(x.company || x.name))}</span><div class="body">
    <div class="subj">${esc(x.name)}${x.company ? ` <span class="muted small">| ${esc(x.company)}</span>` : ""}</div>
    <div class="sum">${esc(x.stage)}${x.source ? " | " + esc(x.source) : ""} | ${plural(x.days_in_stage, "working day", "working days")} in stage</div></div>${badge || ""}</li>`;
  const fu = d.follow_ups.map((x) => item(x, `<span class="badge ${x.follow_up.last_step ? "bad" : "warn"}">${esc(x.follow_up.step)}</span>`)).join("")
    || `<li class="empty">No follow ups due.</li>`;
  const reasons = Object.entries(d.lost_reasons).map(([r, n]) => `${esc(r)} (${n})`).join(", ");
  $("#enquiries").innerHTML = `<div class="stat"><div><b>${d.new_this_week}</b>new this week</div><div><b>${d.open_count}</b>open</div>
      <div><b>${d.follow_ups.length}</b>follow ups due</div><div><b>${d.won_this_month}</b>won this month</div>
      <div><b>${d.lost_this_month}</b>lost this month</div></div>
    <div class="funnel">${funnel}</div>
    <div class="sub-h">Follow ups due</div><ul class="mail">${fu}</ul>
    <details><summary>All open enquiries</summary><ul class="mail">${d.open.map((x) => item(x)).join("") || `<li class="empty">None open.</li>`}</ul></details>
    ${reasons ? `<p class="note">Lost this month: ${reasons}</p>` : ""}`;
  setKpi("kFollow", d.follow_ups.length, true);
}

/* ---------------------------------------------------------------- chat */
let history = JSON.parse(sessionStorage.getItem("kla_chat") || "[]");
let speakOn = localStorage.getItem("kla_speak") === "1";

function renderMsg(m) {
  const el = document.createElement("div");
  el.className = "msg " + (m.role === "user" ? "me" : "ai");
  el.textContent = m.text;
  if (m.actions && m.actions.length) {
    const acts = document.createElement("div");
    acts.className = "acts";
    m.actions.forEach((a) => {
      const row = document.createElement("div");
      row.className = "act";
      row.textContent = a.text + " ";
      if (a.link) {
        const l = document.createElement("a");
        l.href = a.link; l.target = "_blank"; l.rel = "noopener"; l.textContent = "Open";
        row.appendChild(l);
      }
      acts.appendChild(row);
    });
    el.appendChild(acts);
  }
  $("#msgs").appendChild(el);
  $("#msgs").scrollTop = $("#msgs").scrollHeight;
  return el;
}

function addMsg(role, text, actions) {
  const m = {role: role === "user" ? "user" : "assistant", text, actions: actions || []};
  history.push(m);
  history = history.slice(-30);
  sessionStorage.setItem("kla_chat", JSON.stringify(history));
  renderMsg(m);
  if (history.filter((x) => x.role === "user").length) $("#suggest").hidden = true;
}

function pickVoice() {
  const voices = speechSynthesis.getVoices();
  return voices.find((v) => v.lang === "en-AU" && /natural|online/i.test(v.name))
    || voices.find((v) => v.lang === "en-AU") || voices.find((v) => v.lang.startsWith("en-GB")) || voices.find((v) => v.lang.startsWith("en"));
}
function speak(text) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/^- /gm, "").replace(/\n+/g, ". "));
  const v = pickVoice();
  if (v) u.voice = v;
  u.lang = v ? v.lang : "en-AU";
  u.rate = 1.03;
  speechSynthesis.speak(u);
}

let busy = false;
async function send(text) {
  text = (text || "").trim();
  if (!text || busy) return;
  busy = true;
  $("#chatInput").value = "";
  autosize();
  const past = history.map(({role, text}) => ({role, text}));
  addMsg("user", text);
  const wait = document.createElement("div");
  wait.className = "msg ai";
  wait.innerHTML = `<span class="typing"><i></i><i></i><i></i></span>`;
  $("#msgs").appendChild(wait);
  $("#msgs").scrollTop = $("#msgs").scrollHeight;
  try {
    const r = await api("/api/chat", {method: "POST", body: {message: text, history: past}});
    wait.remove();
    addMsg("ai", r.reply, r.actions);
    if (speakOn) speak(r.reply);
    if (r.actions && r.actions.length) refreshAfterAction(r.actions);
  } catch (err) {
    wait.remove();
    addMsg("ai", "Sorry, I couldn't do that just now. " + err.message);
  } finally {
    busy = false;
  }
}

function refreshAfterAction(actions) {
  const kinds = new Set(actions.map((a) => a.kind));
  const jobs = [];
  if (kinds.has("task")) jobs.push(loadTasks());
  if (kinds.has("draft")) jobs.push(loadInbox());
  if (kinds.has("event")) jobs.push(loadCalendar(), loadKeyDates());
  Promise.all(jobs).catch(() => {});
}

function autosize() {
  const t = $("#chatInput");
  t.style.height = "auto";
  t.style.height = Math.min(t.scrollHeight, 140) + "px";
}

/* voice input: Edge and Chrome. Edge uses Microsoft's speech service, Chrome uses Google's. */
const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null;
function setupMic() {
  const mic = $("#mic");
  if (!Rec) { mic.hidden = true; $("#chatStatus").textContent = "Ask me anything"; return; }
  mic.addEventListener("click", () => {
    if (rec) { rec.stop(); return; }
    rec = new Rec();
    rec.lang = "en-AU";
    rec.interimResults = true;
    rec.continuous = false;
    let finalText = "";
    mic.classList.add("on");
    $("#chatStatus").textContent = "Listening...";
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    rec.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) finalText += e.results[i][0].transcript;
        else interim += e.results[i][0].transcript;
      }
      $("#chatInput").value = (finalText + interim).trim();
      autosize();
    };
    rec.onerror = (e) => { if (e.error === "not-allowed") toast("Allow the microphone in your browser to talk to me"); };
    rec.onend = () => {
      mic.classList.remove("on");
      $("#chatStatus").textContent = "Type, or press the mic and talk";
      rec = null;
      if (finalText.trim()) send(finalText);
    };
    rec.start();
  });
}

function setSpeak(on) {
  speakOn = on;
  localStorage.setItem("kla_speak", on ? "1" : "0");
  $("#speakToggle").setAttribute("aria-pressed", String(on));
  $("#speakToggle").title = on ? "Reading replies aloud. Press to stop" : "Read replies aloud";
  if (!on && "speechSynthesis" in window) speechSynthesis.cancel();
}

/* ---------------------------------------------------------------- events */
document.addEventListener("click", async (e) => {
  const b = e.target.closest("button[data-act]");
  if (!b) return;
  const row = b.closest("[data-id]");
  b.disabled = true;
  try { await setTask(row.dataset.id, b.dataset.act, row); } catch (err) { toast(err.message); b.disabled = false; }
});

document.querySelectorAll(".seg button").forEach((b) => b.addEventListener("click", async () => {
  document.querySelectorAll(".seg button").forEach((x) => x.classList.toggle("on", x === b));
  calView = b.dataset.view;
  await loadCalendar();
}));

$("#addTask").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  try {
    await api("/api/tasks", {method: "POST", body: {task: f.get("task"), assignee_email: f.get("assignee_email"), due: f.get("due") || null}});
    e.target.reset();
    toast("Task added");
    await loadTasks();
  } catch (err) { toast(err.message); }
});

$("#briefRefresh").addEventListener("click", async () => {
  await api("/api/brief/refresh", {method: "POST"});
  await loadBrief();
  toast("Summary updated");
});
$("#briefListen").addEventListener("click", () => briefText ? speak(briefText) : toast("No summary yet"));

$("#chatForm").addEventListener("submit", (e) => { e.preventDefault(); send($("#chatInput").value); });
$("#chatInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send($("#chatInput").value); }
});
$("#chatInput").addEventListener("input", autosize);
$("#suggest").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) send(b.textContent); });
$("#speakToggle").addEventListener("click", () => setSpeak(!speakOn));
$("#chatOpen").addEventListener("click", () => { $("#chat").classList.add("open"); document.body.classList.add("chat-open"); $("#chatInput").focus(); });
$("#chatClose").addEventListener("click", () => { $("#chat").classList.remove("open"); document.body.classList.remove("chat-open"); });

async function loadAll() {
  try {
    await Promise.all([loadBrief(), loadInbox(), loadCalendar(), loadKeyDates(), loadTasks(), loadEnquiries()]);
    $("#updated").textContent = "Updated " + new Date().toLocaleTimeString("en-AU", {hour: "numeric", minute: "2-digit"});
  } catch (err) { toast(err.message); }
}
$("#reload").addEventListener("click", loadAll);

history.forEach(renderMsg);
if (history.some((x) => x.role === "user")) $("#suggest").hidden = true;
setSpeak(speakOn);
setupMic();
if ("speechSynthesis" in window) speechSynthesis.getVoices();
loadMe().then(loadAll).catch((err) => toast(err.message));
setInterval(loadAll, 5 * 60 * 1000);
