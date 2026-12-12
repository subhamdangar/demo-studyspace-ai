import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import type { User } from "firebase/auth";
import { db } from "./firebase";

export async function saveUserProfile(user: User) {

    const userRef = doc(db, "users", user.uid);

    await setDoc(userRef, {
        uid: user.uid,
        name: user.displayName || "Student",
        email: user.email,
        photoURL: user.photoURL,
        lastLogin: serverTimestamp()
    }, { merge: true });

    console.log("User profile saved successfully");
}