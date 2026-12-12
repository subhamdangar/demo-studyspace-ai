
import {
    collection,
    addDoc,
    doc,
    updateDoc,
    deleteDoc,
    onSnapshot,
    serverTimestamp
} from "firebase/firestore";

import { db } from "./firebase";

export interface Note {
    id: string;
    title: string;
    content: string;
}

// CREATE
export async function createNote(
    uid: string,
    title: string,
    content: string
) {
    const notesRef = collection(db, "users", uid, "notes");

    await addDoc(notesRef, {
        title,
        content,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
    });
}

// READ - Real-time listener
export function listenToNotes(
    uid: string,
    callback: (notes: Note[]) => void,
    onError: (error: Error) => void
) {
    const notesRef = collection(db, "users", uid, "notes");

    return onSnapshot(notesRef, (snapshot) => {

        const notes = snapshot.docs.map((document) => {
            const data = document.data();

            return {
                id: document.id,
                title: data.title,
                content: data.content
            };
        });

        callback(notes);

    }, onError);
}

// UPDATE
export async function updateNote(
    uid: string,
    noteId: string,
    title: string,
    content: string
) {
    const noteRef = doc(db, "users", uid, "notes", noteId);

    await updateDoc(noteRef, {
        title,
        content,
        updatedAt: serverTimestamp()
    });
}

// DELETE
export async function deleteNote(
    uid: string,
    noteId: string
) {
    const noteRef = doc(db, "users", uid, "notes", noteId);

    await deleteDoc(noteRef);
}
