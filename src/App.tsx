import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut } from "firebase/auth";
import type { User } from "firebase/auth";
import { auth } from "./firebase";
import { saveUserProfile } from "./firestore";
import { startPresence } from "./presenceService";
import Notes from "./Notes";
import Chat from "./Chat";
import { Icon } from "./Icons";
import type { IconName } from "./Icons";
import "./index.css";

type View = "overview" | "notes" | "chat";
const pages: { id: View; label: string; icon: IconName; description: string }[] = [
  { id: "overview", label: "Overview", icon: "grid", description: "Your personal notes and study group, together in one place." },
  { id: "notes", label: "My notes", icon: "note", description: "A private space for ideas, summaries and revision." },
  { id: "chat", label: "Study group", icon: "chat", description: "Discuss topics and learn with your study group." },
];
function Brand() {
  return <div className="brand"><div className="brand-mark"><Icon name="book" width="23" height="23" /></div><div><strong>StudySpace</strong><span>LEARNING WORKSPACE</span></div></div>;
}
function errorMessage(error: unknown) {
  const code = (error as { code?: string } | null)?.code;
  const messages: Record<string, string> = {
    "auth/invalid-credential": "Incorrect email or password. Please try again.",
    "auth/email-already-in-use": "An account already exists for this email.",
    "auth/weak-password": "Choose a password with at least six characters.",
    "auth/popup-closed-by-user": "Sign-in was cancelled. You can try again.",
    "auth/network-request-failed": "Could not connect. Check your internet connection.",
    "auth/too-many-requests": "Too many attempts. Please try again later.",
  };
  return (code && messages[code]) || (error instanceof Error ? error.message : String(error));
}
function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"login" | "register">("login");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [view, setView] = useState<View>("overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const [newNoteRequest, setNewNoteRequest] = useState(0);
  const stopPresenceRef = useRef<(() => Promise<void>) | null>(null);

  useEffect(() => onAuthStateChanged(auth, (currentUser) => {
    setUser(currentUser);
    setLoading(false);
    if (currentUser) saveUserProfile(currentUser).catch((error) => setMessage(errorMessage(error)));
  }), []);

  const uid = user?.uid;
  useEffect(() => {
    if (!uid) return;
    const stop = startPresence(uid, (error) => setMessage(errorMessage(error)));
    stopPresenceRef.current = stop;
    return () => {
      if (stopPresenceRef.current === stop) stopPresenceRef.current = null;
      stop().catch(console.error);
    };
  }, [uid]);

  async function authenticate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setMessage("");
    try {
      if (mode === "register") await createUserWithEmailAndPassword(auth, email.trim(), password);
      else await signInWithEmailAndPassword(auth, email.trim(), password);
      setPassword("");
    } catch (error) { setMessage(errorMessage(error)); }
    finally { setBusy(false); }
  }
  async function loginWithGoogle() {
    if (busy) return;
    setBusy(true); setMessage("");
    try { await signInWithPopup(auth, new GoogleAuthProvider()); setPassword(""); }
    catch (error) { setMessage(errorMessage(error)); }
    finally { setBusy(false); }
  }
  async function logout() {
    if (busy) return;
    setBusy(true); setMessage("");
    try {
      // Presence must be removed while the user is still authenticated.
      try { await stopPresenceRef.current?.(); } catch (error) { console.error(error); }
      await signOut(auth);
      setEmail(""); setPassword(""); setView("overview"); setMenuOpen(false); setMode("login");
    } catch (error) {
      setMessage(errorMessage(error));
      if (auth.currentUser) stopPresenceRef.current = startPresence(auth.currentUser.uid, (e) => setMessage(errorMessage(e)));
    } finally { setBusy(false); }
  }

  if (loading) return <div className="ss-root loading-screen"><Brand/><span className="spinner"/><p>Opening your workspace…</p></div>;
  if (!user) return <div className="ss-root auth-screen">
    <aside className="auth-side">
      <Brand />
      <div className="auth-intro"><span className="eyebrow">A PLACE TO THINK</span><h1>Make room<br/>for learning.</h1><p>Keep your notes organized, exchange ideas and build better study habits.</p>
        <div className="auth-features"><span><Icon name="note"/> A personal notebook</span><span><Icon name="chat"/> Live group discussions</span><span><Icon name="users"/> A connected study space</span></div>
      </div>
      <div className="auth-footer">StudySpace · A workspace for students</div>
    </aside>
    <main className="auth-main"><div className="auth-form-wrap">
      <div className="auth-mobile-brand"><Brand/></div>
      <p className="eyebrow">YOUR ACCOUNT</p>
      <h2>{mode === "login" ? "Welcome back" : "Create your account"}</h2>
      <p className="muted auth-subtitle">{mode === "login" ? "Sign in to continue to your workspace." : "Start organizing your studies in one place."}</p>
      <button className="btn btn-google" type="button" onClick={loginWithGoogle} disabled={busy}>
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.3 0 24 0 14.6 0 6.4 5.4 2.5 13.3l7.8 6.1C12.2 13.7 17.6 9.5 24 9.5Z"/><path fill="#4285F4" d="M47 24.5c0-1.6-.2-3.1-.4-4.5H24v9h13a11 11 0 0 1-4.8 7.3l7.5 5.8C44.1 38 47 31.7 47 24.5Z"/><path fill="#FBBC05" d="M10.3 28.6a14.5 14.5 0 0 1 0-9.2l-7.8-6.1a24 24 0 0 0 0 21.4l7.8-6.1Z"/><path fill="#34A853" d="M24 48c6.3 0 11.6-2.1 15.7-5.9l-7.5-5.8c-2.1 1.4-4.8 2.2-8.2 2.2-6.4 0-11.8-4.2-13.7-9.9l-7.8 6.1C6.4 42.6 14.6 48 24 48Z"/></svg>
        Continue with Google
      </button>
      <div className="form-divider"><span>or use email</span></div>
      <form className="auth-form" onSubmit={authenticate}>
        <label htmlFor="auth-email">Email address</label><input id="auth-email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required disabled={busy}/>
        <label htmlFor="auth-password">Password</label><input id="auth-password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={mode === "register" ? 6 : undefined} required disabled={busy}/>
        {message && <div role="alert" className="notice error">{message}</div>}
        <button className="btn btn-primary auth-submit" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}<Icon name="arrow"/></button>
      </form>
      <p className="auth-switch">{mode === "login" ? "New to StudySpace?" : "Already have an account?"} <button type="button" className="text-button" disabled={busy} onClick={() => {setMode(mode === "login" ? "register" : "login"); setMessage("");}}>{mode === "login" ? "Create an account" : "Sign in"}</button></p>
    </div></main>
  </div>;

  const displayName = user.displayName || `Student ${user.uid.slice(0, 6)}`;
  const initials = displayName.split(/\s+/).slice(0,2).map((part) => part[0]).join("").toUpperCase();
  const currentPage = pages.find((page) => page.id === view)!;
  return <div className="ss-root workspace">
    <aside className="sidebar">
      <Brand/>
      <button className="mobile-toggle icon-button" aria-expanded={menuOpen} aria-controls="sidebar-navigation" aria-label="Toggle navigation" onClick={() => setMenuOpen(!menuOpen)}><Icon name={menuOpen ? "close" : "menu"}/></button>
      <div id="sidebar-navigation" className={`sidebar-content ${menuOpen ? "is-open" : ""}`}>
        <nav className="side-nav" aria-label="Workspace"><span className="nav-caption">WORKSPACE</span>
          {pages.map((page) => <button key={page.id} className={`nav-item ${view === page.id ? "active" : ""}`} aria-current={view === page.id ? "page" : undefined} onClick={() => {setView(page.id); setMenuOpen(false);}}><Icon name={page.icon}/>{page.label}{view === page.id && <span className="nav-indicator"/>}</button>)}
        </nav>
        {import.meta.env.DEV && <nav className="side-nav labs" aria-label="Local development"><span className="nav-caption">DEVELOPMENT</span><a className="nav-item" href="/storage.html"><Icon name="folder"/>Storage lab <span className="local-label">Local</span></a></nav>}
        <div className="sidebar-bottom"><div className="profile"><div className="avatar profile-avatar">{user.photoURL ? <img src={user.photoURL} alt="" referrerPolicy="no-referrer"/> : initials}</div><div className="profile-text"><strong title={displayName}>{displayName}</strong><span title={user.email || ""}>{user.email || "Signed in"}</span></div></div><button className="nav-item logout" disabled={busy} onClick={logout}><Icon name="logout"/>Sign out</button></div>
      </div>
    </aside>
    <main className="workspace-main">
      <header className="topbar"><div className="breadcrumb">Workspace <Icon name="chevron" width="14" height="14"/> <span>{currentPage.label}</span></div><span className="topbar-label"><Icon name="book" width="16" height="16"/> Student workspace</span></header>
      <div className="main-content">
        <div className="page-heading"><div><p className="eyebrow">{view === "overview" ? "WORKSPACE" : "STUDYSPACE"}</p><h1>{view === "overview" ? "Your workspace" : currentPage.label}</h1><p className="muted">{currentPage.description}</p></div>{view === "overview" && <button className="btn btn-primary" onClick={() => {setView("notes"); setNewNoteRequest((value) => value + 1);}}><Icon name="plus"/> New note</button>}</div>
        {message && <div className="notice error" role="alert">{message}<button className="icon-button" aria-label="Dismiss message" onClick={() => setMessage("")}><Icon name="close"/></button></div>}
        {/* Keep both components mounted so realtime subscriptions and drafts survive navigation. */}
        <div className={`workspace-grid ${view !== "overview" ? "single-view" : ""}`}>
          <section className="workspace-section" hidden={view === "chat"}><Notes key={`notes-${user.uid}`} uid={user.uid} newRequest={newNoteRequest}/></section>
          <section className="workspace-section" hidden={view === "notes"}><Chat key={`chat-${user.uid}`} uid={user.uid} name={displayName}/></section>
        </div>
        <footer className="workspace-footer"><span>StudySpace AI</span><span>Built for focused learning.</span></footer>
      </div>
    </main>
  </div>;
}
export default App;
