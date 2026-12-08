import { NextRequest, NextResponse } from "next/server";
import { rmHqReqOk } from "@/lib/rm-hq-gate";

/**
 * Customer notes, call logs and follow up tasks for Revolution HQ.
 * Everything is stored on the contact in Jim's GoHighLevel account, so it shows
 * in GHL as well (Contacts > the customer > Notes / Tasks), and anything added
 * in GHL shows here. HQ keeps no copy.
 *
 * A call log is a GHL note whose first line starts with "Phone call".
 *
 * GET    ?id=<contactId>                      { ok, notes: [...], tasks: [...] }
 * POST   { id, kind: "note", text }
 *        { id, kind: "call", dir: "out"|"in", outcome, text }
 *        { id, kind: "task", title, text, due (ISO) }
 * PATCH  { id, noteId, text }                 edit a note or call log
 *        { id, taskId, title, text, due }     edit a task
 *        { id, taskId, completed: bool }      tick a task done / not done
 * DELETE { id, noteId } | { id, taskId }
 * All need the Revolution HQ sign in (cookie or key).
 */

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

const GHL = "https://services.leadconnectorhq.com";
const V = "2021-07-28";
const NOSTORE = { "cache-control": "no-store" };
const ID = /^[A-Za-z0-9_-]{6,64}$/;
const OUTCOMES = ["Spoke with them", "Left a message", "No answer", "Wrong number"];

// eslint-disable-next-line
type J = Record<string, any>;

const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status, headers: NOSTORE });
const text = (v: unknown, max: number) => String(v ?? "").replace(/\r\n/g, "\n").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max);
const ms = (v: unknown) => (typeof v === "number" ? v : Date.parse(String(v || "")) || 0);

async function ghl(method: string, path: string, body?: J): Promise<{ ok: boolean; status: number; data: J | null }> {
  const token = process.env.GHL_RM_TOKEN;
  if (!token) return { ok: false, status: 503, data: null };
  try {
    const res = await fetch(GHL + path, {
      method,
      headers: { Authorization: `Bearer ${token}`, Version: V, Accept: "application/json", ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
    const data = (await res.json().catch(() => null)) as J | null;
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 502, data: null };
  }
}

const noteOut = (n: J) => {
  const body = String(n.bodyText || n.body || "").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").trim();
  return { id: n.id, body, call: /^phone call/i.test(body), at: ms(n.dateAdded), edited: ms(n.dateUpdated) > ms(n.dateAdded) + 1000 ? ms(n.dateUpdated) : 0 };
};
const taskOut = (t: J) => ({ id: t.id || t._id, title: String(t.title || "Task"), body: String(t.body || ""), due: ms(t.dueDate), done: !!t.completed, c: t.contactId || "" });

function failed(r: { status: number; data: J | null }, what: string) {
  if (r.status === 401 || r.status === 403) return bad(`GoHighLevel refused to ${what}. The connection needs the Contacts permission.`, 502);
  if (r.status === 404) return bad("That customer or item is no longer in GoHighLevel. Refresh and try again.", 404);
  if (r.status === 503) return bad("GoHighLevel is not connected on the server.", 503);
  return bad(`Could not ${what} in GoHighLevel. Please try again.`, 502);
}

async function contactOk(id: string) {
  // the contact must belong to Revolution Materials' location
  const r = await ghl("GET", `/contacts/${id}`);
  return r.ok && r.data && r.data.contact && r.data.contact.locationId === process.env.GHL_RM_LOCATION;
}

function callBody(dir: string, outcome: string, note: string) {
  const head = `Phone call (${dir === "in" ? "incoming" : "outgoing"})${outcome ? ": " + outcome : ""}`;
  return note ? `${head}\n${note}` : head;
}

export async function GET(req: NextRequest) {
  if (!(await rmHqReqOk(req))) return bad("Sign in again.", 401);
  const id = req.nextUrl.searchParams.get("id") || "";
  if (!ID.test(id)) return bad("Unknown customer.");
  if (!(await contactOk(id))) return bad("That customer is no longer in GoHighLevel.", 404);
  const [n, t] = await Promise.all([ghl("GET", `/contacts/${id}/notes`), ghl("GET", `/contacts/${id}/tasks`)]);
  if (!n.ok) return failed(n, "load the notes");
  if (!t.ok) return failed(t, "load the tasks");
  const notes = ((n.data && n.data.notes) || []).map(noteOut).sort((a: J, b: J) => b.at - a.at);
  const tasks = ((t.data && t.data.tasks) || []).map(taskOut).sort((a: J, b: J) => Number(a.done) - Number(b.done) || a.due - b.due);
  return NextResponse.json({ ok: true, notes, tasks }, { headers: NOSTORE });
}

export async function POST(req: NextRequest) {
  if (!(await rmHqReqOk(req))) return bad("Sign in again.", 401);
  const b = (await req.json().catch(() => null)) as J | null;
  if (!b) return bad("Nothing to save.");
  const id = String(b.id || "");
  if (!ID.test(id)) return bad("Unknown customer.");
  if (!(await contactOk(id))) return bad("That customer is no longer in GoHighLevel.", 404);

  if (b.kind === "note" || b.kind === "call") {
    const note = text(b.text, 5000);
    let body = note;
    if (b.kind === "call") {
      const outcome = OUTCOMES.includes(String(b.outcome)) ? String(b.outcome) : "";
      body = callBody(String(b.dir), outcome, note);
    } else if (!note) return bad("Write the note first.");
    const r = await ghl("POST", `/contacts/${id}/notes`, { body });
    if (!r.ok || !r.data || !r.data.note) return failed(r, "save the note");
    return NextResponse.json({ ok: true, note: noteOut(r.data.note) }, { headers: NOSTORE });
  }

  if (b.kind === "task") {
    const title = text(b.title, 200);
    const due = ms(b.due);
    if (!title) return bad("Give the task a title.");
    if (!due) return bad("Pick a due date.");
    const r = await ghl("POST", `/contacts/${id}/tasks`, { title, body: text(b.text, 2000), dueDate: new Date(due).toISOString(), completed: false });
    if (!r.ok || !r.data || !r.data.task) return failed(r, "save the task");
    return NextResponse.json({ ok: true, task: taskOut(r.data.task) }, { headers: NOSTORE });
  }
  return bad("Unknown kind.");
}

export async function PATCH(req: NextRequest) {
  if (!(await rmHqReqOk(req))) return bad("Sign in again.", 401);
  const b = (await req.json().catch(() => null)) as J | null;
  if (!b) return bad("Nothing to save.");
  const id = String(b.id || "");
  if (!ID.test(id)) return bad("Unknown customer.");
  if (!(await contactOk(id))) return bad("That customer is no longer in GoHighLevel.", 404);

  if (b.noteId) {
    if (!ID.test(String(b.noteId))) return bad("Unknown note.");
    const body = text(b.text, 5000);
    if (!body) return bad("A note can't be empty. Delete it instead.");
    const r = await ghl("PUT", `/contacts/${id}/notes/${b.noteId}`, { body });
    if (!r.ok || !r.data || !r.data.note) return failed(r, "update the note");
    return NextResponse.json({ ok: true, note: noteOut(r.data.note) }, { headers: NOSTORE });
  }

  if (b.taskId) {
    if (!ID.test(String(b.taskId))) return bad("Unknown task.");
    if (typeof b.completed === "boolean" && b.title === undefined) {
      const r = await ghl("PUT", `/contacts/${id}/tasks/${b.taskId}/completed`, { completed: b.completed });
      if (!r.ok) return failed(r, "update the task");
      const t = r.data && r.data.task ? taskOut(r.data.task) : null;
      return NextResponse.json({ ok: true, task: t }, { headers: NOSTORE });
    }
    const title = text(b.title, 200);
    const due = ms(b.due);
    if (!title) return bad("Give the task a title.");
    if (!due) return bad("Pick a due date.");
    const r = await ghl("PUT", `/contacts/${id}/tasks/${b.taskId}`, { title, body: text(b.text, 2000), dueDate: new Date(due).toISOString() });
    if (!r.ok || !r.data || !r.data.task) return failed(r, "update the task");
    return NextResponse.json({ ok: true, task: taskOut(r.data.task) }, { headers: NOSTORE });
  }
  return bad("Nothing to update.");
}

export async function DELETE(req: NextRequest) {
  if (!(await rmHqReqOk(req))) return bad("Sign in again.", 401);
  const b = (await req.json().catch(() => null)) as J | null;
  if (!b) return bad("Nothing to delete.");
  const id = String(b.id || "");
  if (!ID.test(id)) return bad("Unknown customer.");
  if (!(await contactOk(id))) return bad("That customer is no longer in GoHighLevel.", 404);
  const sub = b.noteId ? `notes/${b.noteId}` : b.taskId ? `tasks/${b.taskId}` : "";
  if (!sub || !ID.test(String(b.noteId || b.taskId))) return bad("Nothing to delete.");
  const r = await ghl("DELETE", `/contacts/${id}/${sub}`);
  if (!r.ok) return failed(r, "delete it");
  return NextResponse.json({ ok: true }, { headers: NOSTORE });
}
