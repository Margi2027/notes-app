
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  CirclePlus,
  Command,
  FileText,
  Layers3,
  LoaderCircle,
  Plus,
  Search,
  Sparkles,
  X,
  Trash2,
  Eye,
} from "lucide-react";

const API = "/api/notes";

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export default function App() {
  const [notes, setNotes] = useState([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [selectedNote, setSelectedNote] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const titleInputRef = useRef(null);
  const notesRef = useRef(null);

  // Load notes from backend.
  async function loadNotes() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(API);

      if (!response.ok) {
        throw new Error("Could not load notes.");
      }

      const data = await response.json();

      setNotes(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadNotes();
  }, []);

  // Focus title field when create popup opens.
  useEffect(() => {
    if (showCreateModal) {
      titleInputRef.current?.focus();
    }
  }, [showCreateModal]);

  // Open create note popup.
  function goToCreateNote() {
    setSelectedNote(null);
    setError("");
    setSuccess("");
    setTitle("");
    setContent("");
    setShowCreateModal(true);
  }

  // Close create note popup.
  function closeCreateModal() {
    if (saving) return;

    setShowCreateModal(false);
    setTitle("");
    setContent("");
    setError("");
  }

  // Navigate to All notes.
  function goToAllNotes() {
    setSelectedNote(null);

    notesRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  // Create a new note.
  async function addNote(event) {
    event.preventDefault();

    if (!title.trim()) {
      setError("Please enter a note title.");
      titleInputRef.current?.focus();
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not save note.");
      }

      setNotes((current) => [
        data,
        ...current.filter((note) => note.id !== data.id),
      ]);

      setTitle("");
      setContent("");
      setShowCreateModal(false);

      setSuccess("Your note has been saved.");

      window.setTimeout(() => {
        setSuccess("");
      }, 3000);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  // Delete a note.
  async function deleteNote(note) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${note.title}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(note.id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`${API}/${note.id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        let message = "Could not delete note.";

        try {
          const data = await response.json();
          message = data.detail || message;
        } catch {
          // DELETE may return an empty response.
        }

        throw new Error(message);
      }

      setNotes((current) =>
        current.filter((item) => item.id !== note.id)
      );

      setSelectedNote((current) =>
        current?.id === note.id ? null : current
      );

      setSuccess("Note deleted successfully.");

      window.setTimeout(() => {
        setSuccess("");
      }, 3000);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setDeletingId(null);
    }
  }

  // Search notes.
  const filteredNotes = useMemo(() => {
    const query = search.toLowerCase().trim();

    return notes.filter(
      (note) =>
        (note.title || "").toLowerCase().includes(query) ||
        (note.content || "").toLowerCase().includes(query)
    );
  }, [notes, search]);

  return (
    <div className="app-shell">

      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <Layers3 size={19} />
          </div>

          <span>noteflow</span>
          <span className="brand-tag">WORKSPACE</span>
        </div>

        <div className="workspace-card">
          <div className="workspace-avatar">M</div>

          <div>
            <strong>My workspace</strong>
            <small>Personal space</small>
          </div>

          <span className="chevron">⌄</span>
        </div>

        <div className="side-label">WORKSPACE</div>

        <nav className="nav" aria-label="Workspace navigation">
          <button
            type="button"
            className="nav-item active"
            onClick={goToAllNotes}
          >
            <FileText size={17} />
            <span className="nav-text">All notes</span>
            <span className="nav-count">{notes.length}</span>
          </button>

          <button
            type="button"
            className="nav-item"
            onClick={goToCreateNote}
          >
            <CirclePlus size={17} />
            <span className="nav-text">Create note</span>
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon">
              <Sparkles size={16} />
            </div>

            <strong>Keep ideas moving.</strong>

            <p>
              A simple space for the things you don't want to forget.
            </p>
          </div>

          <div className="profile">
            <div className="profile-avatar">M</div>

            <div>
              <strong>My account</strong>
              <small>Free workspace</small>
            </div>

            <span className="profile-dots">•••</span>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="main">

        <header className="topbar">
          <div className="breadcrumbs">
            Workspace <span>/</span> <strong>All notes</strong>
          </div>

          <div className="topbar-right">
            <div className="system-status">
              <span />
              All systems operational
            </div>

            <div className="top-avatar">M</div>
          </div>
        </header>

        <section className="content">

          {/* PAGE HEADING */}
          <div className="page-heading">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-line" />
                YOUR PERSONAL SPACE
              </div>

              <h1>
                Good ideas start <span>here.</span>
              </h1>

              <p className="subtitle">
                Capture a thought, save a plan, or keep track of what matters.
              </p>
            </div>

            <div className="heading-decoration">
              <div className="deco-circle circle-one" />
              <div className="deco-circle circle-two" />
              <Sparkles size={25} />
            </div>
          </div>

          {/* TOTAL NOTES */}
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon purple">
                <FileText size={18} />
              </div>

              <div>
                <span className="stat-label">TOTAL NOTES</span>

                <strong>
                  {notes.length.toString().padStart(2, "0")}
                </strong>

                <small>Saved in your workspace</small>
              </div>

              <div className="stat-corner">
                <ArrowUpRight size={16} />
              </div>
            </div>
          </div>

          {/* SUCCESS MESSAGE */}
          {success && (
            <div className="message success" role="status">
              <Check size={16} />
              {success}
            </div>
          )}

          {/* ERROR MESSAGE */}
          {error && !showCreateModal && (
            <div className="message error" role="alert">
              <X size={16} />
              {error}
            </div>
          )}

          {/* NOTES SECTION */}
          <div
            className="notes-heading"
            id="notes"
            ref={notesRef}
          >
            <div>
              <h2>
                Your notes <span>{notes.length}</span>
              </h2>

              <p>Your thoughts, all in one place.</p>
            </div>

            <label className="search-box">
              <Search size={16} />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search notes..."
              />

              <kbd>⌘ K</kbd>
            </label>
          </div>

          {/* LOADING AND NOTES */}
          {loading ? (
            <div className="empty-state">
              <LoaderCircle className="spin" size={24} />
              <p>Loading your notes...</p>
            </div>
          ) : filteredNotes.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">
                <FileText size={22} />
              </div>

              <strong>
                {search
                  ? "No matching notes"
                  : "Your page is still fresh."}
              </strong>

              <p>
                {search
                  ? "Try another search term."
                  : "Click Create note in the sidebar to get started."}
              </p>
            </div>
          ) : (
            <div className="notes-grid">
              {filteredNotes.map((note, index) => (
                <article
                  className={`note-card note-tone-${index % 4}`}
                  key={note.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedNote(note)}
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" ||
                      event.key === " "
                    ) {
                      event.preventDefault();
                      setSelectedNote(note);
                    }
                  }}
                  aria-label={`Open note: ${note.title}`}
                >
                  <div className="note-card-top">
                    <span className="note-type">
                      <FileText size={13} />
                      NOTE
                    </span>

                    <div className="note-card-actions">
                      <span className="note-id">
                        #{String(note.id).padStart(3, "0")}
                      </span>

                      <button
                        className="delete-note-button"
                        type="button"
                        title="Delete note"
                        aria-label={`Delete ${note.title}`}
                        disabled={deletingId === note.id}
                        onClick={(event) => {
                          event.stopPropagation();
                          deleteNote(note);
                        }}
                      >
                        {deletingId === note.id ? (
                          <LoaderCircle
                            className="spin"
                            size={15}
                          />
                        ) : (
                          <Trash2 size={15} />
                        )}
                      </button>
                    </div>
                  </div>

                  <h3>{note.title}</h3>

                  <p>
                    {note.content || "No additional details."}
                  </p>

                  <div className="note-card-footer">
                    <span>{formatDate(note.created_at)}</span>
                    <span className="note-dot" />
                  </div>

                  <div className="open-note-hint">
                    <Eye size={12} />
                    Click to open
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* FOOTER */}
          <footer className="footer">
            <span>Made for focused thinking.</span>
          </footer>
        </section>
      </main>

      {/* CREATE NOTE MODAL */}
      {showCreateModal && (
        <div
          className="create-modal-backdrop"
          onClick={closeCreateModal}
        >
          <section
            className="create-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="create-modal-header">
              <div>
                <span className="create-modal-eyebrow">
                  NEW NOTE
                </span>

                <h2 id="create-modal-title">
                  Create something
                </h2>

                <p>Put your thoughts into words.</p>
              </div>

              <button
                type="button"
                className="modal-close-button"
                onClick={closeCreateModal}
                aria-label="Close create note popup"
                disabled={saving}
              >
                <X size={19} />
              </button>
            </div>

            <form className="composer" onSubmit={addNote}>
              <div className="composer-top">
                <div className="composer-icon">
                  <Plus size={19} />
                </div>

                <div>
                  <strong>New note</strong>
                  <small>Only you can see what you save here.</small>
                </div>

                <span className="private-pill">
                  <span />
                  PRIVATE
                </span>
              </div>

              <input
                ref={titleInputRef}
                className="title-input"
                placeholder="Give your note a title..."
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={120}
                required
              />

              <textarea
                placeholder="Start writing something worth remembering..."
                value={content}
                onChange={(event) => setContent(event.target.value)}
                maxLength={5000}
                rows={5}
              />

              <div className="composer-footer">
                <span className="char-count">
                  {content.length}/5000 characters
                </span>

                <button
                  className="save-button"
                  type="submit"
                  disabled={saving || !title.trim()}
                >
                  {saving ? (
                    <LoaderCircle className="spin" size={16} />
                  ) : (
                    <Plus size={16} />
                  )}

                  {saving ? "Saving..." : "Save note"}
                </button>
              </div>
            </form>

            {error && (
              <div className="message error" role="alert">
                <X size={16} />
                {error}
              </div>
            )}
          </section>
        </div>
      )}

      {/* NOTE DETAILS MODAL */}
      {selectedNote && (
        <div
          className="note-modal-backdrop"
          onClick={() => setSelectedNote(null)}
        >
          <section
            className="note-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="note-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="note-modal-header">
              <span className="note-type">
                <FileText size={14} />
                NOTE
              </span>

              <button
                className="modal-close-button"
                type="button"
                onClick={() => setSelectedNote(null)}
                aria-label="Close note"
              >
                <X size={19} />
              </button>
            </div>

            <div className="note-modal-id">
              NOTE #{String(selectedNote.id).padStart(3, "0")}
            </div>

            <h2 id="note-modal-title">
              {selectedNote.title}
            </h2>

            <div className="note-modal-date">
              Created {formatDate(selectedNote.created_at)}
            </div>

            <div className="note-modal-content">
              {selectedNote.content || "No additional details."}
            </div>

            <div className="note-modal-footer">
              <button
                className="modal-delete-button"
                type="button"
                disabled={deletingId === selectedNote.id}
                onClick={() => deleteNote(selectedNote)}
              >
                {deletingId === selectedNote.id ? (
                  <LoaderCircle className="spin" size={15} />
                ) : (
                  <Trash2 size={15} />
                )}

                Delete note
              </button>

              <button
                className="modal-done-button"
                type="button"
                onClick={() => setSelectedNote(null)}
              >
                Close
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
