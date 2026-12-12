
import { useState, useEffect, useRef } from "react";

import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    onAuthStateChanged,
    signOut
} from "firebase/auth";

import type { User } from "firebase/auth";

import { localAuth } from "./localFirebase";

import {
    uploadFile,
    getFiles,
    downloadFile,
    deleteFile
} from "./storageService";

import type { StudyFile } from "./storageService";


// File management component
function Materials({ uid }: { uid: string }) {

    const [file, setFile] = useState<File | null>(null);
    const [files, setFiles] = useState<StudyFile[]>([]);
    const [progress, setProgress] = useState(0);
    const [message, setMessage] = useState("");
    const [busy, setBusy] = useState(false);

    const fileInput = useRef<HTMLInputElement>(null);

    // Load files
    useEffect(() => {

        getFiles(uid)
            .then(setFiles)
            .catch((error) => {
                setMessage(String(error));
            });

    }, [uid]);

    // Upload selected file
    const handleUpload = async () => {

        if (!file) {
            setMessage("Please select a file.");
            return;
        }

        const allowedTypes = [
            "application/pdf",
            "image/png",
            "image/jpeg"
        ];

        if (!allowedTypes.includes(file.type)) {
            setMessage("Only PDF, PNG and JPEG are allowed.");
            return;
        }

        if (file.size >= 10 * 1024 * 1024) {
            setMessage("File must be smaller than 10 MB.");
            return;
        }

        if (file.size === 0) {
            setMessage("File cannot be empty.");
            return;
        }

        if (files.some((item) => item.name === file.name)) {
            if (!window.confirm("Replace existing file?")) {
                return;
            }
        }

        setBusy(true);
        setProgress(0);
        setMessage("");

        try {

            await uploadFile(uid, file, setProgress);

            setFiles(await getFiles(uid));

            setMessage("File uploaded successfully.");

            setFile(null);

            if (fileInput.current) {
                fileInput.current.value = "";
            }

        } catch (error) {
            setMessage(String(error));

        } finally {
            setBusy(false);
        }
    };

    // Download file
    const handleDownload = async (item: StudyFile) => {

        setBusy(true);

        try {

            await downloadFile(item.path, item.name);

            setMessage("Download started.");

        } catch (error) {
            setMessage(String(error));

        } finally {
            setBusy(false);
        }
    };

    // Delete file
    const handleDelete = async (path: string) => {

        if (!window.confirm("Delete this file?")) {
            return;
        }

        setBusy(true);

        try {

            await deleteFile(path);

            setFiles(await getFiles(uid));

            setMessage("File deleted successfully.");

        } catch (error) {
            setMessage(String(error));

        } finally {
            setBusy(false);
        }
    };

    return (
        <div>

            <h2>My Study Materials</h2>

            <input
                ref={fileInput}
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                disabled={busy}
                onChange={(e) => {
                    setFile(e.target.files?.[0] || null);
                    setProgress(0);
                }}
            />

            <br /><br />

            <button
                onClick={handleUpload}
                disabled={busy || !file}
            >
                Upload File
            </button>

            <br /><br />

            <progress value={progress} max={100} />

            <p>{progress}%</p>

            <p>{message}</p>

            <hr />

            <h3>Uploaded Files ({files.length})</h3>

            {files.length === 0 && (
                <p>No files uploaded.</p>
            )}

            {files.map((item) => (
                <div key={item.path}>

                    <p>{item.name}</p>

                    <button
                        disabled={busy}
                        onClick={() => handleDownload(item)}
                    >
                        Download
                    </button>

                    <button
                        disabled={busy}
                        onClick={() => handleDelete(item.path)}
                    >
                        Delete
                    </button>

                    <hr />

                </div>
            ))}

        </div>
    );
}


// Local authentication
function StorageDemo() {

    const [user, setUser] = useState<User | null>(null);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {

        return onAuthStateChanged(
            localAuth,
            (currentUser) => {
                setUser(currentUser);
                setLoading(false);
            }
        );

    }, []);

    const authenticate = async (register: boolean) => {

        setError("");

        try {

            if (register) {
                await createUserWithEmailAndPassword(
                    localAuth,
                    email.trim(),
                    password
                );
            } else {
                await signInWithEmailAndPassword(
                    localAuth,
                    email.trim(),
                    password
                );
            }

            setPassword("");

        } catch (error) {
            setError(String(error));
        }
    };

    const logout = async () => {
        try {
            setError("");
            await signOut(localAuth);
        } catch (error) {
            setError(String(error));
        }
    };

    if (loading) {
        return <h2>Loading...</h2>;
    }

    return (
        <div style={{ padding: "30px" }}>

            <h1>StudySpace AI — Storage Lab</h1>

            <p>Running on Firebase Local Emulator</p>

            <a href="/">Back to StudySpace AI</a>

            <hr />

            {user ? (

                <div>

                    <p>Logged in as: {user.email}</p>

                    <button onClick={logout}>
                        Logout
                    </button>

                    <Materials
                        key={user.uid}
                        uid={user.uid}
                    />

                </div>

            ) : (

                <div>

                    <h2>Local Test Account</h2>

                    <input
                        type="email"
                        placeholder="Email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />

                    <br /><br />

                    <input
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />

                    <br /><br />

                    <button onClick={() => authenticate(true)}>
                        Register
                    </button>

                    <button onClick={() => authenticate(false)}>
                        Login
                    </button>

                </div>

            )}

            <p style={{ color: "red" }}>{error}</p>

        </div>
    );
}

export default StorageDemo;
