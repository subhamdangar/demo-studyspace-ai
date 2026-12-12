
import { useState, useEffect } from "react";

import {
    createNote,
    listenToNotes,
    updateNote,
    deleteNote
} from "./noteService";

import type { Note } from "./noteService";

function Notes({ uid }: { uid: string }) {

    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [notes, setNotes] = useState<Note[]>([]);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [message, setMessage] = useState("");
    const [busy, setBusy] = useState(false);

    // Listen for database changes
    useEffect(() => {

        const unsubscribe = listenToNotes(
            uid,
            setNotes,
            (error) => setMessage(error.message)
        );

        return unsubscribe;

    }, [uid]);

    // Create or update note
    const handleSave = async () => {

        if (!title.trim() || !content.trim()) {
            setMessage("Enter both title and content.");
            return;
        }

        setBusy(true);
        setMessage("");

        try {

            if (editingId) {
                await updateNote(
                    uid,
                    editingId,
                    title.trim(),
                    content.trim()
                );

                setMessage("Note updated successfully.");

            } else {
                await createNote(
                    uid,
                    title.trim(),
                    content.trim()
                );

                setMessage("Note created successfully.");
            }

            setTitle("");
            setContent("");
            setEditingId(null);

        } catch (error) {
            setMessage(String(error));
        } finally {
            setBusy(false);
        }
    };

    // Select a note for editing
    const handleEdit = (note: Note) => {

        setTitle(note.title);
        setContent(note.content);
        setEditingId(note.id);
        setMessage("");
    };

    // Delete a note
    const handleDelete = async (noteId: string) => {

        if (!window.confirm("Delete this note?")) {
            return;
        }

        setBusy(true);

        try {
            await deleteNote(uid, noteId);

            if (editingId === noteId) {
                setEditingId(null);
                setTitle("");
                setContent("");
            }

            setMessage("Note deleted successfully.");

        } catch (error) {
            setMessage(String(error));
        } finally {
            setBusy(false);
        }
    };

    return (
        <div>

            <hr />

            <h2>My Study Notes</h2>

            <input
                type="text"
                placeholder="Note title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                disabled={busy}
            />

            <br /><br />

            <textarea
                placeholder="Write your note..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={5}
                disabled={busy}
            />

            <br /><br />

            <button onClick={handleSave} disabled={busy}>
                {editingId ? "Update Note" : "Save Note"}
            </button>

            {editingId && (
                <button
                    disabled={busy}
                    onClick={() => {
                        setEditingId(null);
                        setTitle("");
                        setContent("");
                    }}
                >
                    Cancel
                </button>
            )}

            <p>{message}</p>

            <hr />

            <h3>Saved Notes ({notes.length})</h3>

            {notes.length === 0 && (
                <p>No notes found.</p>
            )}

            {notes.map((note) => (
                <div key={note.id}>

                    <h3>{note.title}</h3>

                    <p style={{ whiteSpace: "pre-wrap" }}>
                        {note.content}
                    </p>

                    <button
                        disabled={busy}
                        onClick={() => handleEdit(note)}
                    >
                        Edit
                    </button>

                    <button
                        disabled={busy}
                        onClick={() => handleDelete(note.id)}
                    >
                        Delete
                    </button>

                    <hr />

                </div>
            ))}

        </div>
    );
}

export default Notes;
