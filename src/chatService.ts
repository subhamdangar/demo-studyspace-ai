
import {
    ref,
    push,
    set,
    onValue,
    query,
    orderByKey,
    limitToLast,
    serverTimestamp
} from "firebase/database";

import { rtdb } from "./firebase";

export interface Message {
    id: string;
    uid: string;
    text: string;
    createdAt: number;
}

export interface ChatProfile {
    name: string;
}

// Save user's display name
export async function saveChatProfile(
    uid: string,
    name: string
) {
    const profileRef = ref(rtdb, `chatProfiles/${uid}`);

    await set(profileRef, {
        name: name.trim().slice(0, 100) ||
              `Student ${uid.slice(0, 6)}`
    });
}

// Listen for user profiles
export function listenToChatProfiles(
    callback: (profiles: Record<string, ChatProfile>) => void,
    onError: (error: Error) => void
) {
    return onValue(
        ref(rtdb, "chatProfiles"),
        (snapshot) => {
            callback(snapshot.val() || {});
        },
        onError
    );
}

// Send message
export async function sendMessage(
    uid: string,
    text: string
) {
    const messagesRef = ref(rtdb, "messages");

    await push(messagesRef, {
        uid,
        text,
        createdAt: serverTimestamp()
    });
}

// Listen for messages
export function listenToMessages(
    callback: (messages: Message[]) => void,
    onError: (error: Error) => void
) {
    const messagesRef = ref(rtdb, "messages");

    const recentMessages = query(
        messagesRef,
        orderByKey(),
        limitToLast(50)
    );

    return onValue(recentMessages, (snapshot) => {

        const messages: Message[] = [];

        snapshot.forEach((child) => {
            const data = child.val();

            messages.push({
                id: child.key!,
                uid: data.uid,
                text: data.text,
                createdAt: data.createdAt
            });
        });

        callback(messages);

    }, onError);
}
