
import { useState, useEffect } from "react";

import {
    sendMessage,
    listenToMessages,
    saveChatProfile,
    listenToChatProfiles
} from "./chatService";

import type {
    Message,
    ChatProfile
} from "./chatService";

import { listenToOnlineUsers } from "./presenceService";
import { useTyping } from "./useTyping";

function Chat({
    uid,
    name
}: {
    uid: string;
    name: string;
}) {

    const [text, setText] = useState("");

    const [messages, setMessages] = useState<Message[]>([]);

    const [profiles, setProfiles] = useState<
        Record<string, ChatProfile>
    >({});

    const [onlineUsers, setOnlineUsers] =
        useState<string[]>([]);

    const [error, setError] = useState("");
    const [sending, setSending] = useState(false);

    // Typing indicator
    const {
        typingUsers,
        markTyping,
        stopTyping
    } = useTyping(uid);

    // Save user's chat profile
    useEffect(() => {

        saveChatProfile(uid, name).catch((error) => {
            setError(error.message);
        });

    }, [uid, name]);

    // Listen for database changes
    useEffect(() => {

        const unsubscribeMessages = listenToMessages(
            setMessages,
            (error) => setError(error.message)
        );

        const unsubscribeProfiles = listenToChatProfiles(
            setProfiles,
            (error) => setError(error.message)
        );

        const unsubscribePresence = listenToOnlineUsers(
            setOnlineUsers,
            (error) => setError(error.message)
        );

        return () => {
            unsubscribeMessages();
            unsubscribeProfiles();
            unsubscribePresence();
        };

    }, [uid]);

    // Handle input
    const handleTextChange = (value: string) => {

        setText(value);

        markTyping(value);
    };

    // Send message
    const handleSend = async () => {

        if (!text.trim() || sending) {
            return;
        }

        setSending(true);
        setError("");

        stopTyping();

        try {

            await sendMessage(uid, text.trim());

            setText("");

        } catch (error) {

            setError(String(error));

        } finally {

            setSending(false);

        }
    };

    // Get names of users who are typing
    const typingNames = typingUsers.map(
        (id) =>
            profiles[id]?.name ||
            `Student ${id.slice(0, 6)}`
    );

    return (
        <div>

            <hr />

            <h2>Study Group Chat</h2>

            <h3 style={{ color: "#22c55e" }}>
                Online users: {onlineUsers.length}
            </h3>

            {/* Group members */}

            <div style={{
                border: "1px solid gray",
                padding: "15px",
                marginBottom: "20px"
            }}>

                <h3>Group Members</h3>

                {Object.entries(profiles).map(
                    ([id, profile]) => (

                        <p key={id}>

                            <span style={{
                                color: onlineUsers.includes(id)
                                    ? "#22c55e"
                                    : "gray"
                            }}>
                                ●
                            </span>

                            {" "}

                            {id === uid
                                ? `${profile.name} (You)`
                                : profile.name}

                            {" — "}

                            {onlineUsers.includes(id)
                                ? "Online"
                                : "Offline"}

                        </p>

                    )
                )}

            </div>

            {/* Chat messages */}

            <div style={{
                height: "300px",
                overflowY: "auto",
                border: "1px solid gray",
                padding: "15px"
            }}>

                {messages.length === 0 && (
                    <p>No messages yet.</p>
                )}

                {messages.map((message) => (

                    <div
                        key={message.id}
                        style={{
                            textAlign:
                                message.uid === uid
                                    ? "right"
                                    : "left",
                            marginBottom: "15px"
                        }}
                    >

                        <span style={{
                            color: onlineUsers.includes(
                                message.uid
                            )
                                ? "#22c55e"
                                : "gray"
                        }}>
                            ●
                        </span>

                        {" "}

                        <strong>
                            {message.uid === uid
                                ? "You"
                                : profiles[message.uid]?.name
                                  || `Student ${message.uid.slice(0, 6)}`}
                        </strong>

                        <p>{message.text}</p>

                        <small>
                            {new Date(
                                message.createdAt
                            ).toLocaleTimeString()}
                        </small>

                    </div>

                ))}

            </div>

            {/* Typing indicator */}

            <div style={{
                minHeight: "25px",
                color: "#22c55e",
                fontStyle: "italic"
            }}>

                {typingNames.length > 0 && (
                    <p>
                        {typingNames.join(", ")}

                        {typingNames.length === 1
                            ? " is typing..."
                            : " are typing..."}
                    </p>
                )}

            </div>

            {/* Message input */}

            <input
                type="text"
                placeholder="Type a message..."
                value={text}
                maxLength={1000}
                disabled={sending}
                onChange={(e) =>
                    handleTextChange(e.target.value)
                }
                onBlur={stopTyping}
                onKeyDown={(e) => {
                    if (e.key === "Enter") {
                        handleSend();
                    }
                }}
            />

            <button
                onClick={handleSend}
                disabled={sending || !text.trim()}
            >
                {sending ? "Sending..." : "Send"}
            </button>

            {error && (
                <p style={{ color: "red" }}>
                    {error}
                </p>
            )}

        </div>
    );
}

export default Chat;
