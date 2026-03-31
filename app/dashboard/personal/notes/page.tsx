"use client";

import { useEffect, useState } from "react";
import { fetchJsonCached, getCachedJson, refetchJson } from "@/lib/clientJsonCache";

type Note = {
  id: string;
  title: string;
  content: string;
  category?: string | null;
  tags?: string | null;
  pinned: boolean;
  updatedAt: string;
};

export default function NotesPage() {
  const cacheKey = "personal:notes";
  const cachedNotes = getCachedJson<Note[]>(cacheKey);

  const [notes, setNotes] = useState<Note[]>(() => cachedNotes ?? []);
  const [loading, setLoading] = useState<boolean>(() => cachedNotes === undefined);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("");
  const [tags, setTags] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editTags, setEditTags] = useState("");

  function load() {
    setLoading(getCachedJson<Note[]>(cacheKey) === undefined);
    void fetchJsonCached<Note[]>(cacheKey, "/api/personal/notes").then((data) => {
      if (Array.isArray(data)) setNotes(data);
      setLoading(false);
    });
  }
  async function refresh() {
    const data = await refetchJson<Note[]>(cacheKey, "/api/personal/notes");
    if (Array.isArray(data)) setNotes(data);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await fetch("/api/personal/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content, category: category || undefined, tags: tags || undefined }),
      });
      setTitle(""); setContent(""); setCategory(""); setTags(""); setShowForm(false);
      await refresh();
    } finally { setSubmitting(false); }
  }

  async function togglePin(note: Note) {
    await fetch(`/api/personal/notes/${note.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pinned: !note.pinned }),
    });
    await refresh();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this note?")) return;
    await fetch(`/api/personal/notes/${id}`, { method: "DELETE" });
    await refresh();
  }

  async function startEdit(note: Note) {
    setEditId(note.id);
    setEditTitle(note.title);
    setEditContent(note.content);
    setEditCategory(note.category ?? "");
    setEditTags(note.tags ?? "");
  }

  async function handleEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editId) return;
    await fetch(`/api/personal/notes/${editId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: editTitle, content: editContent, category: editCategory || null, tags: editTags || null }),
    });
    setEditId(null);
    await refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="section-heading">Notes</h2>
        <button onClick={() => setShowForm(!showForm)}
          className="btn-primary">
          {showForm ? "Cancel" : "Add note"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleAdd} className="card p-5 space-y-3">
          <input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Title"
            className="input-field" />
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field">
              <option value="">—</option>
              <option value="Work">Work</option>
              <option value="Ideas">Ideas</option>
              <option value="Study">Study</option>
            </select>
          </div>
          <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={4} placeholder="Content…"
            className="input-field" />
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Tags (optional)</label>
            <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="e.g. business, research"
              className="input-field" />
          </div>
          <button type="submit" disabled={submitting}
            className="btn-primary disabled:opacity-60">
            {submitting ? "Saving…" : "Save"}
          </button>
        </form>
      )}

      {editId && (
        <form onSubmit={handleEdit} className="card p-5 space-y-3 border-[var(--primary)]/40">
          <p className="text-sm font-medium text-[var(--primary)]">Editing note</p>
          <input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} required
            className="input-field" />
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Category</label>
            <select value={editCategory} onChange={(e) => setEditCategory(e.target.value)} className="input-field">
              <option value="">—</option>
              <option value="Work">Work</option>
              <option value="Ideas">Ideas</option>
              <option value="Study">Study</option>
            </select>
          </div>
          <textarea value={editContent} onChange={(e) => setEditContent(e.target.value)} rows={4}
            className="input-field" />
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Tags</label>
            <input value={editTags} onChange={(e) => setEditTags(e.target.value)} className="input-field" />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="btn-primary">Save</button>
            <button type="button" onClick={() => setEditId(null)} className="btn-secondary">Cancel</button>
          </div>
        </form>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {notes.map((n) => (
          <div key={n.id} className={`card p-4 ${n.pinned ? "border-[var(--primary)]/50" : ""}`}>
            <div className="flex items-start justify-between gap-2 mb-2">
              <h3 className="font-semibold text-[var(--foreground)] text-sm leading-tight">{n.title}</h3>
              <span className="flex items-center gap-1.5 shrink-0">
                {n.category && <span className="text-xs text-[var(--muted)]">{n.category}</span>}
                {n.pinned && <span className="text-xs bg-[var(--primary)]/10 text-[var(--primary)] rounded px-1.5 py-0.5">Pinned</span>}
              </span>
            </div>
            <p className="text-sm text-[var(--muted)] whitespace-pre-wrap mb-3 line-clamp-4">{n.content}</p>
            {(n.tags || n.updatedAt) && (
              <p className="text-xs text-[var(--muted)] mb-2">
                {n.tags && <span>{n.tags}</span>}
                {n.tags && n.updatedAt && " · "}
                {n.updatedAt && <span>Updated {new Date(n.updatedAt).toLocaleDateString()}</span>}
              </p>
            )}
            <div className="flex gap-3 text-xs">
              <button onClick={() => startEdit(n)} className="text-[var(--primary)] font-medium hover:underline">Edit</button>
              <button onClick={() => togglePin(n)} className="text-[var(--muted)] hover:underline">{n.pinned ? "Unpin" : "Pin"}</button>
              <button onClick={() => handleDelete(n.id)} className="text-[var(--danger)] hover:underline">Delete</button>
            </div>
          </div>
        ))}
      </div>
      {notes.length === 0 && !showForm && (
        <p className="text-[var(--muted)] text-sm">No notes yet. Add one above.</p>
      )}
    </div>
  );
}
