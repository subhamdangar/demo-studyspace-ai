import { initializeApp } from "firebase/app";

import {
    getAuth,
    connectAuthEmulator
} from "firebase/auth";

import {
    getStorage,
    connectStorageEmulator
} from "firebase/storage";

const localConfig = {
    apiKey: "demo-api-key",
    projectId: "demo-studyspace-ai",
    storageBucket: "demo-studyspace-ai.appspot.com"
};

const localApp = initializeApp(
    localConfig,
    "local-studyspace"
);

// Local Authentication
export const localAuth = getAuth(localApp);

connectAuthEmulator(
    localAuth,
    "http://127.0.0.1:9099"
);

// Local Storage
export const localStorage = getStorage(localApp);

connectStorageEmulator(
    localStorage,
    "127.0.0.1",
    9199
);