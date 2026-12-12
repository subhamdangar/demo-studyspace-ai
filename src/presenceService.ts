
import {
    ref,
    push,
    set,
    remove,
    onValue,
    onDisconnect
} from "firebase/database";

import type { DatabaseReference } from "firebase/database";

import { rtdb } from "./firebase";

// Register the current user's connection
export function startPresence(
    uid: string,
    onError: (error: Error) => void
) {
    const connectedRef = ref(rtdb, ".info/connected");
    const userRef = ref(rtdb, `presence/${uid}`);

    let connection: DatabaseReference | null = null;
    let stopped = false;
    let connected = false;

    const unsubscribe = onValue(
        connectedRef,
        async (snapshot) => {

            connected = snapshot.val() === true;

            if (!connected) {
                connection = null;
                return;
            }

            if (stopped || connection) return;

            const connectionRef = push(userRef);
            connection = connectionRef;

            try {
                // Register cleanup before marking online
                await onDisconnect(connectionRef).remove();

                if (stopped || connection !== connectionRef) {
                    return;
                }

                // Mark this connection as online
                await set(connectionRef, true);

            } catch (error) {
                if (!stopped) {
                    onError(
                        error instanceof Error
                            ? error
                            : new Error(String(error))
                    );
                }
            }
        },
        onError
    );

    // Cleanup when leaving or logging out
    return async () => {
        if (stopped) return;

        stopped = true;
        unsubscribe();

        const currentConnection = connection;
        connection = null;

        if (currentConnection && connected) {
            await remove(currentConnection);
        }
    };
}

// Listen for online users
export function listenToOnlineUsers(
    callback: (uids: string[]) => void,
    onError: (error: Error) => void
) {
    return onValue(
        ref(rtdb, "presence"),
        (snapshot) => {
            const data = snapshot.val() || {};
            callback(Object.keys(data));
        },
        onError
    );
}
