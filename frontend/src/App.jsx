import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight, Check, CirclePlus, Command,
  FileText, Layers3, LoaderCircle, Plus, Search, Sparkles, X
} from "lucide-react";

const API = "/api/notes";

function formatDate(value) {
  return new Intl.DateTimeFormat("en", {
    month: "short", day: "numeric", hour: "numeric", minute: "2-digit"
  }).format(new Date(value));
}

export default function App() {
  const [notes, setNotes] = useState([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadNotes() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(API);
      if (!response.ok) throw new Error("Could not load notes.");
      setNotes(await response.json());
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadNotes(); }, []);

  async function addNote(event) {
    event.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const response = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), content: content.trim() })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Could not save note.");
      setNotes(current => [data, ...current]);
      setTitle("");
      setContent("");
      setSuccess("Your note has been saved.");
      window.setTimeout(() => setSuccess(""), 2600);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  const filteredNotes = useMemo(() => {
    const query = search.toLowerCase();
    return notes.filter(note =>
      note.title.toLowerCase().includes(query) ||
      note.content.toLowerCase().includes(query)
    );
  }, [notes, search]);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Layers3 size={19} /></div>
          <span>noteflow</span>
          <span className="brand-tag">WORKSPACE</span>
        </div>

        <div className="workspace-card">
          <div className="workspace-avatar">M</div>
          <div><strong>My workspace</strong><small>Personal space</small></div>
          <span className="chevron">⌄</span>
        </div>

        <div className="side-label">WORKSPACE</div>
        <nav className="nav">
          <a className="nav-item active" href="#notes"><FileText size={17} /> All notes <span>{notes.length}</span></a>
          <a className="nav-item" href="#new-note"><CirclePlus size={17} /> Create note</a>
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon"><Sparkles size={16} /></div>
            <strong>Keep ideas moving.</strong>
            <p>A simple space for the things you don't want to forget.</p>
          </div>
          <div className="profile">
            <div className="profile-avatar">M</div>
            <div><strong>My account</strong><small>Free workspace</small></div>
            <span className="profile-dots">•••</span>
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="breadcrumbs">Workspace <span>/</span> <strong>All notes</strong></div>
          <div className="topbar-right">
            <div className="system-status"><span /> All systems operational</div>
            <div className="top-avatar">M</div>
          </div>
        </header>

        <section className="content">
          <div className="page-heading">
            <div>
              <div className="eyebrow"><span className="eyebrow-line" /> YOUR PERSONAL SPACE</div>
              <h1>Good ideas start <span>here.</span></h1>
              <p className="subtitle">Capture a thought, save a plan, or keep track of what matters.</p>
            </div>
            <div className="heading-decoration"><div className="deco-circle circle-one" /><div className="deco-circle circle-two" /><Sparkles size={25} /></div>
          </div>

          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon purple"><FileText size={18} /></div>
              <div><span className="stat-label">TOTAL NOTES</span><strong>{notes.length.toString().padStart(2, "0")}</strong><small>Saved in your workspace</small></div>
              <div className="stat-corner"><ArrowUpRight size={16} /></div>
            </div>
          </div>

          <div className="section-title" id="new-note">
            <div><h2>Create something</h2><p>Put your thoughts into words.</p></div>
            <span className="section-count"><Command size={13} /> QUICK ENTRY</span>
          </div>

          <form className="composer" onSubmit={addNote}>
            <div className="composer-top">
              <div className="composer-icon"><Plus size={19} /></div>
              <div><strong>New note</strong><small>Only you can see what you save here.</small></div>
              <span className="private-pill"><span /> PRIVATE</span>
            </div>
            <input
              className="title-input"
              placeholder="Give your note a title..."
              value={title}
              onChange={e => setTitle(e.target.value)}
              maxLength={120}
              required
            />
            <textarea
              placeholder="Start writing something worth remembering..."
              value={content}
              onChange={e => setContent(e.target.value)}
              maxLength={5000}
              rows={3}
            />
            <div className="composer-footer">
              <span className="char-count">{content.length}/5000 characters</span>
              <button className="save-button" type="submit" disabled={saving || !title.trim()}>
                {saving ? <LoaderCircle className="spin" size={16} /> : <Plus size={16} />}
                {saving ? "Saving..." : "Save note"}
              </button>
            </div>
          </form>

          {error && <div className="message error"><X size={16} /> {error}</div>}
          {success && <div className="message success"><Check size={16} /> {success}</div>}

          <div className="notes-heading" id="notes">
            <div><h2>Your notes <span>{notes.length}</span></h2><p>Your thoughts, all in one place.</p></div>
            <label className="search-box"><Search size={16} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search notes..." /><kbd>⌘ K</kbd></label>
          </div>

          {loading ? (
            <div className="empty-state"><LoaderCircle className="spin" size={24} /><p>Loading your notes...</p></div>
          ) : filteredNotes.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon"><FileText size={22} /></div>
              <strong>{search ? "No matching notes" : "Your page is still fresh."}</strong>
              <p>{search ? "Try another search term." : "Your first note is just a few words away. Add one above to get started."}</p>
            </div>
          ) : (
            <div className="notes-grid">
              {filteredNotes.map((note, index) => (
                <article className={`note-card note-tone-${index % 4}`} key={note.id}>
                  <div className="note-card-top"><span className="note-type"><FileText size={13} /> NOTE</span><span className="note-id">#{String(note.id).padStart(3, "0")}</span></div>
                  <h3>{note.title}</h3>
                  <p>{note.content || "No additional details."}</p>
                  <div className="note-card-footer"><span>{formatDate(note.created_at)}</span><span className="note-dot" /></div>
                </article>
              ))}
            </div>
          )}

          <footer className="footer"><span>Made for focused thinking.</span></footer>
        </section>
      </main>
    </div>
  );
}
