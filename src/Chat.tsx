import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { sendMessage, listenToMessages, saveChatProfile, listenToChatProfiles } from "./chatService";
import type { Message, ChatProfile } from "./chatService";
import { listenToOnlineUsers } from "./presenceService";
import { useTyping } from "./useTyping";
import { Icon } from "./Icons";

function initials(name: string) {return name.trim().split(/\s+/).slice(0,2).map((part) => part[0] || "").join("").toUpperCase() || "S";}
function Chat({ uid, name }: { uid: string; name: string }) {
  const [text, setText] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [profiles, setProfiles] = useState<Record<string, ChatProfile>>({});
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [membersOpen, setMembersOpen] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const nearBottom = useRef(true);
  const { typingUsers, markTyping, stopTyping } = useTyping(uid);

  useEffect(() => {saveChatProfile(uid, name).catch((err) => setError(err.message));}, [uid, name]);
  useEffect(() => {
    setLoading(true);
    const onError = (err: Error) => setError(err.message);
    const unsubMessages = listenToMessages((items) => {setMessages(items); setLoading(false);}, (err) => {onError(err); setLoading(false);});
    const unsubProfiles = listenToChatProfiles(setProfiles, onError);
    const unsubPresence = listenToOnlineUsers(setOnlineUsers, onError);
    return () => {unsubMessages(); unsubProfiles(); unsubPresence();};
  }, [uid]);
  useEffect(() => {
    if (nearBottom.current && scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
  }, [messages]);
  // When returning to a previously hidden panel, restore its latest-message position.
  useEffect(() => {
    const element = scroller.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {if (nearBottom.current && element.clientHeight > 0) element.scrollTop = element.scrollHeight;});
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  async function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true); setError(""); stopTyping();
    try {nearBottom.current = true; await sendMessage(uid, text.trim()); setText("");}
    catch (err) {setError(err instanceof Error ? err.message : String(err));}
    finally {setSending(false); requestAnimationFrame(() => inputRef.current?.focus());}
  }
  const displayName = (id: string) => id === uid ? name : profiles[id]?.name || `Student ${id.slice(0,6)}`;
  const members = Array.from(new Set([uid, ...Object.keys(profiles), ...onlineUsers])).sort((a,b) => Number(onlineUsers.includes(b)) - Number(onlineUsers.includes(a)) || displayName(a).localeCompare(displayName(b)));
  const typingNames = typingUsers.map(displayName);
  return <article className="panel chat-panel">
    <header className="panel-header"><div className="panel-title"><div className="section-icon"><Icon name="chat"/></div><div><h2>Study group</h2><p>Group discussion</p></div></div><button className="member-toggle" aria-expanded={membersOpen} aria-controls="member-list" onClick={() => setMembersOpen(!membersOpen)}><span className="online-dot"/><span>{onlineUsers.length} online</span><Icon name="users" width="17" height="17"/></button></header>
    <div className="chat-body">
      <div id="member-list" className="members-list" hidden={!membersOpen}><div className="section-heading"><h3>Group members</h3><span className="microcopy">{members.length}</span></div>{members.map((id) => <div className="member-row" key={id}><div className="avatar small-avatar">{initials(displayName(id))}</div><span className="member-name">{displayName(id)}{id === uid ? " (you)" : ""}</span><span className="member-state"><span className={`online-dot ${onlineUsers.includes(id) ? "" : "offline"}`}/>{onlineUsers.includes(id) ? "Online" : "Offline"}</span></div>)}</div>
      <div className="chat-context"><span>General</span><span>Visible to all signed-in members</span></div>
      <div className="messages-scroll" ref={scroller} onScroll={(e) => {const el=e.currentTarget; nearBottom.current=el.scrollHeight-el.scrollTop-el.clientHeight<80;}} role="log" aria-label="Group messages" aria-live="polite">
        {loading ? <p className="empty-message">Loading messages…</p> : messages.length === 0 ? <div className="empty-state chat-empty"><Icon name="chat" width="29" height="29"/><h4>Start the conversation</h4><p>Ask a question or share what you're studying.</p></div> : messages.map((message, index) => {
          const own = message.uid === uid;
          const sender = displayName(message.uid);
          const date = new Date(message.createdAt);
          const time = Number.isFinite(date.getTime()) ? date.toLocaleTimeString([], { hour:"2-digit", minute:"2-digit" }) : "Sending…";
          const day = Number.isFinite(date.getTime()) ? date.toLocaleDateString(undefined, {day:"numeric",month:"short",year:"numeric"}) : "Today";
          const previous = messages[index-1];
          const newDay = !previous || new Date(previous.createdAt).toDateString() !== date.toDateString();
          return <div key={message.id}>{newDay && <div className="chat-date"><span>{day}</span></div>}<div className={`message-row ${own ? "own" : ""}`}>
            {!own && <div className="avatar message-avatar">{initials(sender)}</div>}
            <div className="message-content"><div className="message-meta"><strong>{own ? "You" : sender}</strong><time>{time}</time></div><div className="message-bubble">{message.text}</div></div>
          </div></div>;
        })}
      </div>
      <div className="typing-line" aria-live="polite">{typingNames.length > 0 && <><span className="typing-dots"><i/><i/><i/></span>{typingNames.join(", ")}{typingNames.length === 1 ? " is typing…" : " are typing…"}</>}</div>
      {error && <div className="notice error chat-error" role="alert">{error}</div>}
      <form className="chat-composer" onSubmit={handleSend}><input ref={inputRef} aria-label="Message" placeholder="Write a message…" value={text} maxLength={1000} disabled={sending} onBlur={stopTyping} onChange={(e) => {setText(e.target.value); markTyping(e.target.value);}}/><button className="btn btn-primary send-button" disabled={sending || !text.trim()} aria-label="Send message" title="Send message"><Icon name="send" width="19" height="19"/></button></form>
      <div className="composer-hint">Press Enter to send <span>{text.length}/1000</span></div>
    </div>
  </article>;
}
export default Chat;
