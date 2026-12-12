
import { useState, useEffect, useRef } from "react";

import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    GoogleAuthProvider,
    signInWithPopup,
    onAuthStateChanged,
    signOut
} from "firebase/auth";

import type { User } from "firebase/auth";

import { auth } from "./firebase";
import { saveUserProfile } from "./firestore";
import { startPresence } from "./presenceService";

import Notes from "./Notes";
import Chat from "./Chat";

function App() {

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");

    const stopPresenceRef = useRef<
        (() => Promise<void>) | null
    >(null);

    // Authentication listener
    useEffect(() => {

        const unsubscribe = onAuthStateChanged(
            auth,
            (currentUser) => {

                setUser(currentUser);
                setLoading(false);

                if (currentUser) {
                    saveUserProfile(currentUser)
                        .catch((error) => {
                            setMessage(String(error));
                        });
                }
            }
        );

        return unsubscribe;

    }, []);

    // User presence
    const uid = user?.uid;

    useEffect(() => {

        if (!uid) return;

        const stop = startPresence(
            uid,
            (error) => setMessage(error.message)
        );

        stopPresenceRef.current = stop;

        return () => {
            stopPresenceRef.current = null;

            stop().catch(console.error);
        };

    }, [uid]);

    // Registration
    const registerUser = async () => {
        try {
            setMessage("");

            await createUserWithEmailAndPassword(
                auth, email.trim(), password
            );

            setPassword("");

        } catch (error) {
            setMessage(String(error));
        }
    };

    // Email login
    const loginUser = async () => {
        try {
            setMessage("");

            await signInWithEmailAndPassword(
                auth, email.trim(), password
            );

            setPassword("");

        } catch (error) {
            setMessage(String(error));
        }
    };

    // Google login
    const loginWithGoogle = async () => {
        try {
            setMessage("");

            const provider = new GoogleAuthProvider();

            await signInWithPopup(auth, provider);

            setPassword("");

        } catch (error) {
            setMessage(String(error));
        }
    };

    // Logout
    const logoutUser = async () => {
        try {
            setMessage("");

            // Remove presence before authentication ends
            try {
                await stopPresenceRef.current?.();
            } catch (error) {
                console.error("Presence cleanup failed:", error);
            }

            await signOut(auth);

            setEmail("");
            setPassword("");

        } catch (error) {
            setMessage(String(error));
        }
    };

    if (loading) {
        return <h2>Loading...</h2>;
    }

    return (
        <div>
            <h1>StudySpace AI</h1>

            {user ? (
                <div>
                    <h2>Dashboard</h2>

                    {user.photoURL && (
                        <img
                            src={user.photoURL}
                            alt="Profile"
                            width="80"
                            referrerPolicy="no-referrer"
                            style={{ borderRadius: "50%" }}
                        />
                    )}

                    <p>Name: {user.displayName || "Student"}</p>
                    <p>Email: {user.email}</p>
                    <p>UID: {user.uid}</p>

                    <p>
                        Email verified:
                        {user.emailVerified ? " Yes" : " No"}
                    </p>

                    <button onClick={logoutUser}>
                        Logout
                    </button>

                    <Notes
                        key={`notes-${user.uid}`}
                        uid={user.uid}
                    />

                    <Chat
                        key={`chat-${user.uid}`}
                        uid={user.uid}
                        name={
                            user.displayName ||
                            `Student ${user.uid.slice(0, 6)}`
                        }
                    />

                </div>
            ) : (
                <div>
                    <h2>Login / Register</h2>

                    <input
                        type="email"
                        placeholder="Enter email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />

                    <br /><br />

                    <input
                        type="password"
                        placeholder="Enter password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />

                    <br /><br />

                    <button onClick={registerUser}>
                        Register
                    </button>

                    <button onClick={loginUser}>
                        Login
                    </button>

                    <br /><br />

                    <button onClick={loginWithGoogle}>
                        Continue with Google
                    </button>
                </div>
            )}

            <p>{message}</p>
        </div>
    );
}

export default App;
