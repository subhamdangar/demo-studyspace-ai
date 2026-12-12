
import {
    useState,
    useEffect,
    useRef,
    useMemo,
    useCallback
} from "react";

import {
    ref,
    push,
    set,
    remove,
    onValue,
    serverTimestamp
} from "firebase/database";

import { rtdb } from "./firebase";

type TypingData = Record<
    string,
    Record<string, number>
>;

export function useTyping(uid: string) {

    const [typingData, setTypingData] =
        useState<TypingData>({});

    const [now, setNow] = useState(Date.now());

    const [offset, setOffset] = useState(0);

    const timer = useRef<number | null>(null);
    const lastWrite = useRef(0);
    const active = useRef(false);

    // Separate typing record for each tab
    const [connectionId] = useState(() =>
        push(ref(rtdb, `typing/${uid}`)).key!
    );

    const typingRef = useMemo(
        () => ref(rtdb, `typing/${uid}/${connectionId}`),
        [uid, connectionId]
    );

    // Remove typing status
    const stopTyping = useCallback(() => {

        if (timer.current !== null) {
            window.clearTimeout(timer.current);
            timer.current = null;
        }

        lastWrite.current = 0;

        if (active.current) {
            active.current = false;
            remove(typingRef).catch(console.error);
        }

    }, [typingRef]);

    // Update typing status
    const markTyping = (text: string) => {

        if (!text.trim()) {
            stopTyping();
            return;
        }

        // Limit database writes to once per second
        if (Date.now() - lastWrite.current >= 1000) {

            lastWrite.current = Date.now();
            active.current = true;

            set(
                typingRef,
                serverTimestamp()
            ).catch(console.error);
        }

        if (timer.current !== null) {
            window.clearTimeout(timer.current);
        }

        // Stop typing after 2 seconds of inactivity
        timer.current = window.setTimeout(
            stopTyping,
            2000
        );
    };

    // Listen for typing activity
    useEffect(() => {

        const unsubscribe = onValue(
            ref(rtdb, "typing"),
            (snapshot) => {
                setTypingData(snapshot.val() || {});
            },
            console.error
        );

        const unsubscribeOffset = onValue(
            ref(rtdb, ".info/serverTimeOffset"),
            (snapshot) => {
                setOffset(snapshot.val() || 0);
            },
            console.error
        );

        const interval = window.setInterval(() => {
            setNow(Date.now());
        }, 500);

        return () => {
            unsubscribe();
            unsubscribeOffset();
            window.clearInterval(interval);
            stopTyping();
        };

    }, [stopTyping]);

    // Ignore expired typing records
    const typingUsers = Object.entries(typingData)
        .filter(([id, connections]) =>
            id !== uid &&
            Object.values(connections).some(
                (timestamp) =>
                    typeof timestamp === "number" &&
                    now + offset - timestamp < 5000
            )
        )
        .map(([id]) => id);

    return {
        typingUsers,
        markTyping,
        stopTyping
    };
}
