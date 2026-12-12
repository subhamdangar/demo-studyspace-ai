
import {
    ref,
    uploadBytesResumable,
    listAll,
    getBlob,
    deleteObject
} from "firebase/storage";

import { localStorage } from "./localFirebase";

export interface StudyFile {
    name: string;
    path: string;
}

// Upload file
export async function uploadFile(
    uid: string,
    file: File,
    onProgress: (progress: number) => void
) {

    const fileRef = ref(
        localStorage,
        `users/${uid}/${file.name}`
    );

    const uploadTask = uploadBytesResumable(
        fileRef,
        file,
        { contentType: file.type }
    );

    uploadTask.on("state_changed", (snapshot) => {

        const progress =
            (snapshot.bytesTransferred /
             snapshot.totalBytes) * 100;

        onProgress(Math.round(progress));
    });

    await uploadTask;

    onProgress(100);
}

// Get uploaded files
export async function getFiles(
    uid: string
): Promise<StudyFile[]> {

    const folderRef = ref(
        localStorage,
        `users/${uid}`
    );

    const result = await listAll(folderRef);

    return result.items.map((item) => ({
        name: item.name,
        path: item.fullPath
    }));
}

// Download file
export async function downloadFile(
    path: string,
    name: string
) {

    const fileRef = ref(localStorage, path);

    const blob = await getBlob(fileRef);

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = name;

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(
        () => URL.revokeObjectURL(url),
        1000
    );
}

// Delete file
export async function deleteFile(path: string) {

    const fileRef = ref(localStorage, path);

    await deleteObject(fileRef);
}
