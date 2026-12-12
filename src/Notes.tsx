import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { createNote, listenToNotes, updateNote, deleteNote } from "./noteService";
import type { Note } from "./noteService";
import { Icon } from "./Icons";

function Notes({ uid, newRequest = 0 }: { uid: string; newRequest?: number }) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const titleRef = useRef<HTMLInputElement>(null);
  const lastRequest = useRef(newRequest);
  useEffect(() => {
    if (newRequest === lastRequest.current) return;
    lastRequest.current = newRequest;
    setTitle(""); setContent(""); setEditing(null); setError(""); setStatus("");
    titleRef.current?.focus();
  }, [newRequest]);

  useEffect(() => {
    setLoading(true);
    return listenToNotes(uid, (items) => { setNotes(items); setLoading(false); }, (err) => {setError(err.message); setLoading(false);});
  }, [uid]);

  function resetEditor() {setTitle(""); setContent(""); setEditing(null);}
  function newNote() {resetEditor(); setError(""); setStatus(""); titleRef.current?.focus();}
  function edit(note: Note) {setEditing(note.id); setTitle(note.title); setContent(note.content); setError(""); setStatus(""); titleRef.current?.focus();}
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim() || !content.trim() || busy) return;
    setBusy(true); setError(""); setStatus("");
    try {
      if (editing) await updateNote(uid, editing, title.trim(), content.trim());
      else await createNote(uid, title.trim(), content.trim());
      setStatus(editing ? "Changes saved." : "Note saved."); resetEditor();
    } catch (err) {setError(err instanceof Error ? err.message : String(err));}
    finally {setBusy(false);}
  }
  async function remove(note: Note) {
    if (busy || !window.confirm(`Delete “${note.title}”? This cannot be undone.`)) return;
    setBusy(true); setError(""); setStatus("");
    try {await deleteNote(uid, note.id); if (editing === note.id) resetEditor(); setStatus("Note deleted.");}
    catch (err) {setError(err instanceof Error ? err.message : String(err));}
    finally {setBusy(false);}
  }
  const query = search.trim().toLowerCase();
  const filtered = notes.filter((note) => `${note.title} ${note.content}`.toLowerCase().includes(query));
  return <article className="panel notes-panel">
    <header className="panel-header"><div className="panel-title"><div className="section-icon"><Icon name="note"/></div><div><h2>My notes</h2><p>Private notebook</p></div></div><span className="count-label">{notes.length} {notes.length === 1 ? "note" : "notes"}</span></header>
    <div className="notes-layout">
      <div className="editor-area">
        <div className="section-heading"><h3>{editing ? "Edit note" : "Write a note"}</h3>{editing && <button className="text-button" onClick={newNote} disabled={busy}>New note</button>}</div>
        <form className="note-form" onSubmit={save}>
          <label htmlFor="note-title">Title</label><input id="note-title" ref={titleRef} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Linear regression" required disabled={busy}/>
          <label htmlFor="note-content">Note</label><textarea id="note-content" rows={5} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Write your thoughts, formulas or summaries…" required disabled={busy}/>
          <div className="editor-actions"><span className="microcopy">{content.trim() ? content.trim().split(/\s+/).length : 0} words</span><div>{editing && <button type="button" className="btn btn-secondary btn-small" onClick={resetEditor} disabled={busy}>Cancel</button>}<button className="btn btn-primary btn-small" disabled={busy || !title.trim() || !content.trim()}><Icon name={editing ? "check" : "plus"} width="16" height="16"/>{busy ? "Saving…" : editing ? "Save changes" : "Save note"}</button></div></div>
        </form>
        {error && <p className="notice error" role="alert">{error}</p>}
        {status && <p className="status-line" role="status"><Icon name="check" width="15" height="15"/>{status}</p>}
      </div>
      <div className="notes-list-area">
        <div className="section-heading"><h3>Saved notes</h3><span className="microcopy">{notes.length} total</span></div>
        <div className="search-field"><Icon name="search" width="17" height="17"/><input aria-label="Search notes" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search notes…"/>{search && <button className="icon-button" aria-label="Clear search" onClick={() => setSearch("")}><Icon name="close" width="15" height="15"/></button>}</div>
        {loading ? <p className="empty-message">Loading notes…</p> : filtered.length === 0 ? <div className="empty-state"><Icon name={query ? "search" : "note"} width="26" height="26"/><h4>{query ? "No matching notes" : "Your notebook is empty"}</h4><p>{query ? "Try a different search." : "Save your first note to get started."}</p></div> : <div className="note-list">{filtered.map((note) => <div className={`note-row ${editing === note.id ? "selected" : ""}`} key={note.id}><button className="note-open" onClick={() => edit(note)} disabled={busy}><strong>{note.title}</strong><span>{note.content || "No content"}</span></button><div className="note-actions"><button className="icon-button" title="Edit note" aria-label={`Edit ${note.title}`} disabled={busy} onClick={() => edit(note)}><Icon name="edit" width="17" height="17"/></button><button className="icon-button danger-hover" title="Delete note" aria-label={`Delete ${note.title}`} disabled={busy} onClick={() => remove(note)}><Icon name="trash" width="17" height="17"/></button></div></div>)}</div>}
      </div>
    </div>
  </article>;
}
export default Notes;
