"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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

export default function IdeasPage() {
  const cacheKey = "personal:ideas";
  const cachedNotes = getCachedJson<Note[]>(cacheKey);

  const [notes, setNotes] = useState<Note[]>(() => cachedNotes ?? []);
  const [loading, setLoading] = useState<boolean>(() => cachedNotes === undefined);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function load() {
    setLoading(getCachedJson<Note[]>(cacheKey) === undefined);
    void fetchJsonCached<Note[]>(cacheKey, "/api/personal/notes?category=Ideas").then((data) => {
      if (Array.isArray(data)) setNotes(data);
      setLoading(false);
    });
  }
  async function refresh() {
    const data = await refetchJson<Note[]>(cacheKey, "/api/personal/notes?category=Ideas");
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
        body: JSON.stringify({
          title,
          content,
          category: "Ideas",
          tags: tags || undefined,
        }),
      });
      setTitle("");
      setContent("");
      setTags("");
      setShowForm(false);
      await refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="section-heading">Ideas / Brain Dump</h2>
        <button
          onClick={() => setShowForm(!showForm)}
          className="btn-primary"
        >
          {showForm ? "Cancel" : "Add idea"}
        </button>
      </div>
      <p className="text-sm text-[var(--muted)]">
        Quick place for startup ideas, business concepts, research topics. Full notes live in{" "}
        <Link href="/dashboard/personal/notes" className="text-[var(--primary)] hover:underline">
          Notes
        </Link>
        .
      </p>

      {showForm && (
        <form onSubmit={handleAdd} className="card p-5 space-y-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            placeholder="Idea title (e.g. Paper Cup Business Plan)"
            className="input-field"
          />
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={4}
            placeholder="Details…"
            className="input-field"
          />
          <input
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="Tags (optional)"
            className="input-field"
          />
          <button
            type="submit"
            disabled={submitting}
            className="btn-primary disabled:opacity-60"
          >
            {submitting ? "Saving…" : "Save"}
          </button>
        </form>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {notes.map((n) => (
          <div key={n.id} className="card p-4">
            <h3 className="font-semibold text-[var(--foreground)] text-sm leading-tight mb-2">
              {n.title}
            </h3>
            <p className="text-sm text-[var(--muted)] whitespace-pre-wrap line-clamp-4 mb-2">
              {n.content}
            </p>
            {n.tags && (
              <p className="text-xs text-[var(--muted)] mb-2">{n.tags}</p>
            )}
            <Link
              href="/dashboard/personal/notes"
              className="text-xs text-[var(--primary)] font-medium hover:underline"
            >
              Edit in Notes →
            </Link>
          </div>
        ))}
      </div>
      {notes.length === 0 && !showForm && (
        <p className="text-[var(--muted)] text-sm">
          No ideas yet. Add one above or add a note with category &quot;Ideas&quot; in Notes.
        </p>
      )}
    </div>
  );
}
