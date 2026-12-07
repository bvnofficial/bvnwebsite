/* Sample demo only. Answers the dashboard's /api calls inside the browser from made up data
   (demo-data.js), so the page can be shown on a website with no Microsoft 365, no AI service and no
   server. The real assistant runs in the firm's own Azure. Nothing here leaves the browser. */
"use strict";
(function () {
  const D = window.KLA_DEMO;
  const sydToday = new Date().toLocaleDateString("en-CA", {timeZone: "Australia/Sydney"});
  const keys = Object.keys(D.days).sort();
  const dayKey = D.days[sydToday] ? sydToday : (sydToday < keys[0] ? keys[0] : keys[keys.length - 1]);
  const S = D.days[dayKey];
  const KEY = "kla_demo_" + dayKey;
  const saved = JSON.parse(sessionStorage.getItem(KEY) || "null");
  const st = saved || {tasks: S.tasks, drafts: {}, held: []};
  const save = () => sessionStorage.setItem(KEY, JSON.stringify(st));
  const team = D.team;
  const nowIso = () => new Date().toISOString();
  
  const pad = (n) => String(n).padStart(2, "0");
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const addDays = (iso, n) => { const d = new Date(iso + "T00:00:00"); d.setDate(d.getDate() + n); return ymd(d); };
  const longDate = (iso) => new Date(iso + "T00:00:00").toLocaleDateString("en-AU", {weekday: "long", day: "numeric", month: "long"});
  const member = (s) => {
    const k = String(s || "").trim().toLowerCase();
    return team.find((p) => [p.email.toLowerCase(), p.name.toLowerCase(), p.name.split(" ")[0].toLowerCase()].includes(k));
  };
  const person = (email) => (member(email) || {}).name || email || "Not assigned";

  /* ---------------- data views */
  function tasksView() {
    const today = dayKey, soon = addDays(dayKey, 2);
    const items = st.tasks.map((t) => ({...t,
      overdue: !!(t.due && t.due < today && t.status === "open"),
      due_soon: !!(t.due && t.due >= today && t.due <= soon && t.status === "open")}));
    const key = (t) => (t.due || "9999") + t.created;
    const by = {};
    items.filter((t) => t.status === "open").sort((a, b) => key(a) < key(b) ? -1 : 1)
      .forEach((t) => (by[t.assignee] = by[t.assignee] || []).push(t));
    return {to_approve: items.filter((t) => t.status === "suggested").sort((a, b) => key(a) < key(b) ? -1 : 1),
      open_by_person: by,
      done_recently: items.filter((t) => t.status === "done").sort((a, b) => a.updated < b.updated ? 1 : -1).slice(0, 10),
      team};
  }

  function heldEvent(h) {
    return {id: h.id, subject: "Suggested: " + h.title, start: h.start, end: h.end, all_day: false, location: "",
      suggested: true, web_link: "", categories: ["Suggested by assistant"],
      time: fmtTime(h.start), end_time: fmtTime(h.end)};
  }
  function fmtTime(iso) {
    const d = new Date(iso);
    let h = d.getHours(); const m = pad(d.getMinutes()); const ap = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    return `${h}:${m} ${ap}`;
  }
  function calendar(view) {
    const base = JSON.parse(JSON.stringify(view === "week" ? S.week : S.day));
    st.held.forEach((h) => {
      const d = base.days.find((x) => x.date === h.start.slice(0, 10));
      if (d) { d.events.push(heldEvent(h)); d.events.sort((a, b) => a.start < b.start ? -1 : 1); }
    });
    return base;
  }
  function inbox() {
    const box = JSON.parse(JSON.stringify(S.inbox));
    ["needs_reply", "for_info", "internal"].forEach((k) => box[k].forEach((r) => { if (st.drafts[r.id]) r.draft = st.drafts[r.id]; }));
    return box;
  }
  function keyDates() {
    const extra = st.held.filter((h) => /settle|exchange|notice|lodg|deadline|renewal|sunset/i.test(h.title))
      .map((h) => ({subject: "Suggested: " + h.title, date: h.start.slice(0, 10),
        when: new Date(h.start).toLocaleDateString("en-AU", {weekday: "short", day: "2-digit", month: "short"}), suggested: true, web_link: ""}));
    return S.key_dates.concat(extra).sort((a, b) => a.date < b.date ? -1 : 1);
  }

  function addTask(text, email, due, source) {
    const rec = {id: Math.random().toString(16).slice(2, 12), task: String(text).trim().slice(0, 300),
      assignee_email: email, assignee: person(email), due: due || null, status: "open", source: source || "manual",
      source_ref: null, source_title: "Added by hand", created: nowIso(), updated: nowIso()};
    if (!rec.task) throw new Error("A task needs some text.");
    st.tasks.push(rec); save();
    return rec;
  }

  /* ---------------- plain English dates and times */
  const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
  function parseDate(text) {
    let m = /\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b(?:\s+(\d{4}))?/i.exec(text);
    const today = new Date(dayKey + "T00:00:00");
    if (m) {
      let d = new Date(+(m[3] || today.getFullYear()), MONTHS.indexOf(m[2].toLowerCase()), +m[1]);
      if (!m[3] && d < new Date(today.getTime() - 60 * 864e5)) d.setFullYear(d.getFullYear() + 1);
      return ymd(d);
    }
    m = /\b(today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i.exec(text);
    if (!m) return null;
    const w = m[1].toLowerCase();
    if (w === "today") return dayKey;
    if (w === "tomorrow") return addDays(dayKey, 1);
    const wd = (today.getDay() + 6) % 7;
    const ahead = (DAYS.indexOf(w) - wd + 7) % 7;
    return addDays(dayKey, ahead || 7);
  }
  function parseTime(text) {
    const m = /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i.exec(text);
    if (!m) return null;
    const h = (+m[1] % 12) + (m[3].toLowerCase() === "pm" ? 12 : 0);
    return `${pad(h)}:${m[2] || "00"}`;
  }

  /* ---------------- firm documents: simple word match over the sample library */
  const STOP = new Set("what which when where does do we our the and for with that this from have your you about usually see a an of to in on is are be it by or as at how".split(" "));
  const words = (s) => (String(s).toLowerCase().match(/[a-z0-9]+/g) || []).filter((w) => w.length > 2 && !STOP.has(w)).map((w) => w.replace(/(ing|ed|es|s)$/, ""));
  function askDocs(q) {
    const qw = new Set(words(q));
    let best = null;
    D.docs.forEach((c) => {
      const nameWords = new Set(words(c.name));
      c.text.split(/(?<=[.!?])\s+|\n+/).forEach((sent) => {
        const score = words(sent).filter((w) => qw.has(w) && !nameWords.has(w)).length + words(sent).filter((w) => qw.has(w)).length * 0.3;
        if (score > 0 && (!best || score > best.score)) best = {score, sent: sent.trim(), name: c.name};
      });
    });
    if (!best) return "I couldn't find anything on that in the firm's documents.";
    return `${best.sent}\n\nFrom: ${best.name}`;
  }

  /* ---------------- the sample chat (the live assistant uses the firm's own Azure OpenAI) */
  const first = D.owner;
  function chat(message) {
    const msg = String(message || "").trim();
    if (!msg) throw new Error("Say or type something first.");
    const low = msg.toLowerCase();
    const actions = [];
    const mem = team.find((p) => new RegExp("\\b" + p.name.split(" ")[0].toLowerCase() + "\\b").test(low) && p.email !== D.owner_email);

    let m = /\b(?:ask|remind|tell|get|have)\s+(\w+)\s+to\s+(.+)/i.exec(msg);
    if (m || low.includes("add a task")) {
      const who = m ? member(m[1]) : mem;
      if (who) {
        let text = m ? m[2] : msg.replace(/.*add a task( for \w+)?:?\s*/i, "");
        const due = parseDate(text);
        text = text.replace(/\s*\b(by|on|before)\s+(today|tomorrow|monday|tuesday|wednesday|thursday|friday|\d{1,2}\s+\w+)\b.*$/i, "").replace(/[ .]+$/, "");
        const rec = addTask(text.charAt(0).toUpperCase() + text.slice(1), who.email, due);
        actions.push({kind: "task", text: `Task for ${rec.assignee}: ${rec.task}` + (rec.due ? ` (due ${rec.due})` : "")});
        return {reply: `Done. I've added a task for ${rec.assignee}: ${rec.task}${rec.due ? ", due " + longDate(rec.due) : ""}.`, actions};
      }
    }

    m = /\b(?:draft|write|reply)\b.*?\bto\s+([A-Za-z]+)/i.exec(msg);
    if (m && /draft|reply/.test(low)) {
      const name = m[1].toLowerCase();
      const all = S.inbox.needs_reply.concat(S.inbox.for_info, S.inbox.internal);
      const hit = all.find((e) => (e.from_name || e.from_email).toLowerCase().includes(name) || e.subject.toLowerCase().includes(name));
      if (hit) {
        const say = /\b(?:saying|to say|that)\s+(.+)$/i.exec(msg);
        const body = say ? say[1].trim().replace(/\.$/, "") + "." : "thanks for your email. I'll come back to you shortly.";
        st.drafts[hit.id] = {id: "draft-" + hit.id, web_link: ""};
        save();
        actions.push({kind: "draft", text: `Draft reply to ${hit.from_name} saved in Outlook Drafts`});
        return {reply: `I've saved a draft reply to ${hit.from_name} about "${hit.subject}" in your Outlook Drafts. It says: "${body.charAt(0).toUpperCase() + body.slice(1)}" Have a look and send it when you're happy.`, actions};
      }
      return {reply: `I couldn't find a recent email from ${m[1]}.`, actions};
    }

    if (/\b(send|forward|delete|invite)\b/.test(low)) {
      return {reply: "I can't send, forward, delete or invite anyone. That always stays with you. I can save a draft reply in your Outlook Drafts for you to send.", actions};
    }

    if (/\b(hold|block|book|put)\b/.test(low) && parseDate(msg)) {
      const d = parseDate(msg), t = parseTime(msg) || "09:00";
      let title = / for /i.test(msg) ? msg.replace(/^.*?\bfor\b\s+/i, "") : "Time held";
      title = title.replace(/[ .]+$/, "").replace(/^the\s+/i, ""); title = title.charAt(0).toUpperCase() + title.slice(1);
      const start = `${d}T${t}:00`;
      const endD = new Date(start); endD.setMinutes(endD.getMinutes() + 30);
      st.held.push({id: "held" + st.held.length, title, start, end: `${ymd(endD)}T${pad(endD.getHours())}:${pad(endD.getMinutes())}:00`});
      save();
      const when = new Date(start).toLocaleDateString("en-AU", {weekday: "long", day: "numeric", month: "long"}) + " at " + fmtTime(start).replace(":00", "").toLowerCase().replace(" ", "");
      actions.push({kind: "event", text: `Held ${when}: ${title}`});
      return {reply: `Held ${when} for ${title}, as tentative with nobody invited.`, actions};
    }

    if (/clause|precedent|template|guide|usually|standard|typical|our (usual|position)|checklist/.test(low)) return {reply: askDocs(msg), actions};

    if (/enquir|pipeline|follow.?up|new work|leads?\b/.test(low)) {
      const e = S.enquiries;
      if (!e.connected) return {reply: e.message, actions};
      const lines = [`${e.new_this_week} new enquiries this week and ${e.open_count} open.`];
      if (e.follow_ups.length) {
        lines.push(`${e.follow_ups.length} need a follow up from Cindy or Caitlin:`);
        e.follow_ups.slice(0, 5).forEach((x) => lines.push(`- ${x.name}: ${x.follow_up.step.toLowerCase()} (${x.stage}, ${x.days_in_stage} working days)`));
      }
      return {reply: lines.join("\n"), actions};
    }

    if (/\btasks?\b|waiting on|overdue|to do|todo|working on|what.*(owe|doing)/.test(low) || mem) {
      const t = tasksView();
      const pick = (x) => !mem || (x.assignee || "").toLowerCase().includes(mem.name.split(" ")[0].toLowerCase());
      const open = Object.values(t.open_by_person).flat().filter(pick);
      const appr = t.to_approve.filter(pick);
      const who = mem ? mem.name.split(" ")[0] : "the team";
      const lines = [];
      if (open.length) { lines.push(`Open tasks for ${who}:`); open.slice(0, 6).forEach((x) => lines.push(`- ${x.assignee}: ${x.task}` + (x.due ? ` (due ${x.due}${x.overdue ? ", overdue" : ""})` : ""))); }
      if (appr.length) { lines.push(`${appr.length} suggested task${appr.length === 1 ? "" : "s"} waiting for your approval:`); appr.slice(0, 5).forEach((x) => lines.push(`- ${x.assignee}: ${x.task}`)); }
      return {reply: lines.join("\n") || `Nothing open for ${who}.`, actions};
    }

    if (/key date|deadline|settle|exchange|notice|lodg|renewal|due\b/.test(low)) {
      const kd = keyDates();
      if (!kd.length) return {reply: "No key dates in the next 14 days.", actions};
      return {reply: "Key dates in the next 14 days:\n" + kd.map((k) => `- ${k.when}: ${k.subject}` + (k.suggested ? " (suggested, not accepted yet)" : "")).join("\n"), actions};
    }

    if (/e-?mails?|inbox|mail\b|reply|replies|who wrote/.test(low)) {
      const em = S.inbox.needs_reply;
      if (!em.length) return {reply: "Nothing in your inbox needs a reply right now.", actions};
      return {reply: `${em.length} email${em.length === 1 ? " needs" : "s need"} your reply:\n` + em.slice(0, 5).map((e) => `- ${e.from_name}: ${e.subject}. ${e.summary}`).join("\n") + "\nDrafts are waiting in Outlook for each one.", actions};
    }

    if (/\bweek\b/.test(low)) {
      const lines = calendar("week").days.filter((d) => d.events.length).map((d) => `- ${d.label}: ` + d.events.map((e) => `${e.time} ${e.subject}`).join("; "));
      return {reply: lines.length ? "Your week:\n" + lines.join("\n") : "Nothing booked this week.", actions};
    }

    if (/tomorrow|today|calendar|meeting|schedule|diary|free|busy|monday|tuesday|wednesday|thursday|friday|saturday|sunday|\b\d{1,2}\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/.test(low)) {
      const d = parseDate(msg) || dayKey;
      const snap = D.days[d];
      const label = d === dayKey ? "today" : longDate(d);
      const inWeek = S.week.days.find((x) => x.date === d);
      let evs = inWeek ? inWeek.events.filter((e) => !/^held/.test(e.id || "")).slice() : snap ? snap.day.days[0].events.slice() : [];
      st.held.filter((h) => h.start.slice(0, 10) === d).forEach((h) => evs.push(heldEvent(h)));
      evs.sort((a, b) => a.start < b.start ? -1 : 1);
      if (!snap && !inWeek && !evs.length) return {reply: `I can only see the next few weeks in this sample.`, actions};
      if (!evs.length) return {reply: `Nothing booked ${label}.`, actions};
      return {reply: `Here's ${label}:\n` + evs.map((e) => `- ${e.time} ${e.subject}` + (e.location ? ` (${e.location})` : "")).join("\n"), actions};
    }

    if (/summary|morning|brief|catch me up|what'?s (on|happening|new)|update me|anything i/.test(low)) return {reply: S.brief ? S.brief.text : "No summary yet today.", actions};

    if (/^(hi|hello|hey|g'?day|good (morning|afternoon|evening))\b/.test(low)) {
      return {reply: `Hi ${first}. Ask me about your day, your emails, the tasks you've given out, key dates, enquiries, or anything in the firm's documents.`, actions};
    }
    return {reply: askDocs(msg), actions};
  }

  /* ---------------- router */
  function handle(method, path, body) {
    const url = new URL(path, location.href);
    const p = url.pathname.replace(/.*\/api\//, "/api/");
    if (method === "GET" && p === "/api/me") return {user: D.owner_email, owner: D.owner, firm: D.firm, mode: "sample", team};
    if (method === "GET" && p === "/api/brief") return {brief: S.brief};
    if (method === "POST" && p === "/api/brief/refresh") return {brief: S.brief};
    if (method === "GET" && p === "/api/inbox") return inbox();
    if (method === "GET" && p === "/api/calendar") return calendar(url.searchParams.get("view") === "week" ? "week" : "day");
    if (method === "GET" && p === "/api/key-dates") return {key_dates: keyDates()};
    if (method === "GET" && p === "/api/tasks") return tasksView();
    if (method === "POST" && p === "/api/tasks") return {task: addTask(body.task, body.assignee_email, body.due)};
    const tm = /^\/api\/tasks\/([A-Za-z0-9]+)$/.exec(p);
    if (method === "PATCH" && tm) {
      const t = st.tasks.find((x) => x.id === tm[1]);
      if (!t) throw new Error("That item no longer exists.");
      if (body.status) t.status = body.status;
      if ("assignee_email" in body) { t.assignee_email = body.assignee_email; t.assignee = person(body.assignee_email); }
      if ("due" in body) t.due = body.due || null;
      t.updated = nowIso(); save();
      return {task: t};
    }
    if (method === "GET" && p === "/api/enquiries") return S.enquiries;
    if (method === "POST" && p === "/api/chat") return chat(body.message);
    return null;
  }

  const realFetch = window.fetch.bind(window);
  window.fetch = async function (input, init = {}) {
    const path = typeof input === "string" ? input : input.url;
    if (!/^\/api\//.test(path)) return realFetch(input, init);
    const method = (init.method || "GET").toUpperCase();
    let body = {};
    try { body = init.body ? JSON.parse(init.body) : {}; } catch (e) { body = {}; }
    await new Promise((r) => setTimeout(r, method === "POST" && /chat/.test(path) ? 450 : 60));
    try {
      const out = handle(method, path, body);
      if (out === null) return new Response(JSON.stringify({error: "Not found"}), {status: 404, headers: {"Content-Type": "application/json"}});
      return new Response(JSON.stringify(out), {status: 200, headers: {"Content-Type": "application/json"}});
    } catch (e) {
      return new Response(JSON.stringify({error: e.message}), {status: 400, headers: {"Content-Type": "application/json"}});
    }
  };
})();
