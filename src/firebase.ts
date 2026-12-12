import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
    // Keep all your existing configuration values.
    apiKey: "AIzaSyBYXRY6mmhiFuQR_omdNao9dsmm_Tu7oZo",
    authDomain: "studyspace-ai-908b3.firebaseapp.com",
    projectId: "studyspace-ai-908b3",
    storageBucket: "studyspace-ai-908b3.firebasestorage.app",
    messagingSenderId: "881071428880",
    appId: "1:881071428880:web:329829ab72e1bff5440195",
    measurementId: "G-DRLZT1M8ZY",
    databaseURL: "https://studyspace-ai-908b3-default-rtdb.asia-southeast1.firebasedatabase.app/"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const rtdb = getDatabase(app);

export default app;