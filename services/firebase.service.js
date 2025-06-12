import { initializeApp } from 'firebase/app';
import { getStorage, ref, getDownloadURL, uploadBytesResumable, deleteObject, listAll } from 'firebase/storage';
import dotenv from 'dotenv';
import GoogleService from './google.service.js';
dotenv.config();


export default class FirebaseService extends GoogleService {
    constructor(options) {
        super();
        this.config = {
            apiKey: process.env.FIREBASE_API_KEY,
            authDomain: process.env.FIREBASE_AUTH_DOMAIN,
            databaseURL: process.env.FIREBASE_DATABASE_URL,
            projectId: process.env.FIREBASE_PROJECT_ID,
            storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
            messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
            appId: process.env.FIREBASE_APP_ID,
            measurementId: process.env.FIREBASE_MEASUREMENT_ID,
        };

        this.app = initializeApp(this.config);
        this.storageBucket = getStorage();
    }

    set customBucket(bucket) {
        if (!bucket) throw new Error('Please provide a bucket');

        this.storageBucket = getStorage(this.app, bucket);
    }

    getFilePathFromUrl(fileUrl) {
        try {
            const url = new URL(fileUrl);
            const segments = url.pathname.split('/');
            console.log({ segments })
            const fileName = segments[segments.length - 1];

            const deCodedName = decodeURIComponent(fileName)
            return deCodedName;
        } catch (error) {
            error.message = `Error getFilePathFromUrl: ${error.message}`;
            throw error;
        }
    }

    // async storeFile({ file, path }) {
    //     try {
    //         if (!file) throw new Error('Please provide a file to store in Firebase');

    //         const filePath = `${path}/${file.filename}`;
    //         const storageRef = ref(this.storageBucket, filePath);
    //         const metadata = {
    //             contentType: file.mimetype,
    //             customMetadata: {
    //                 canAccess: true,
    //             },
    //         };
    //         // await storageRef.put(file, { metadata: metadata });
    //         const snapShot = await uploadBytesResumable(storageRef, file.buffer, metadata);
    //         const downloadUrl = await this.getUrl(snapShot);

    //         console.log('Got URL:', downloadUrl);
    //         return downloadUrl;
    //     } catch (error) {

    //         error.message = `Error storeFile: ${error.message}`;
    //         throw error;
    //     }
    // }

    async storeFile({ file, path, onProgress = () => { } }) {
        try {
            if (!file) throw new Error('Please provide a file to store in Firebase');

            const filePath = `${path}/${file.filename}`;
            const storageRef = ref(this.storageBucket, filePath);
            const metadata = {
                contentType: file.mimetype,
                customMetadata: {
                    canAccess: true,
                },
            };

            const uploadTask = uploadBytesResumable(storageRef, file.buffer, metadata);

            return new Promise((resolve, reject) => {
                uploadTask.on('state_changed',
                    (snapshot) => {
                        // Progress callback
                        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                        if (progress) {
                            onProgress(progress);
                        }
                    },
                    (error) => {
                        // Error callback
                        error.message = `Error storeFile: ${error.message}`;
                        reject(error);
                    },
                    async () => {
                        // Complete callback
                        try {
                            const downloadUrl = await this.getUrl(uploadTask.snapshot);
                            resolve(downloadUrl);
                        } catch (error) {
                            reject(error);
                        }
                    }
                );
            });
        } catch (error) {
            error.message = `Error storeFile: ${error.message}`;
            throw error;
        }
    }

    async getUrl(snapShot) {
        return await getDownloadURL(snapShot.ref)
    }

    async updateFile({ oldFileName, newFile, path }) {
        try {
            if (!oldFileName) throw new Error('Please provide the old file name for deletion.');
            if (!newFile) throw new Error('Please provide a new file to store.');

            // Construct file path for old file
            const oldFilePath = `${path}/${oldFileName}`;

            // Delete the old file
            const storageRefOld = ref(this.storageBucket, oldFilePath);
            await deleteObject(storageRefOld);

            // Store the new file and construct new file name
            const timestamp = Date.now();
            const newFileName = `image_${timestamp}_${newFile.originalname}`;
            const newFilePath = `${path}/${newFileName}`;

            const newStorageRef = ref(this.storageBucket, newFilePath);
            const metadata = {
                contentType: newFile.mimetype,
                customMetadata: {
                    canAccess: true,
                },
            };

            // Upload new file
            const snapShot = await uploadBytesResumable(newStorageRef, newFile.buffer, metadata);
            const downloadUrl = await this.getUrl(snapShot);

            return downloadUrl;

        } catch (error) {
            error.message = `Error updateFile: ${error.message}`;
            throw error;
        }
    }

    async deleteFile(filePath) {
        try {
            if (!filePath) throw new Error('Please provide the file path to be deleted.');

            const storageRef = ref(this.storageBucket, filePath);

            // Delete the file from Firebase Storage
            await deleteObject(storageRef);

            console.log(`Successfully deleted: ${filePath}`);
            return { success: true, message: `Successfully deleted: ${filePath}` };

        } catch (error) {
            error.message = `Error deleteFile: ${error.message}`;
            throw error;
        }
    }

    async deleteAllFilesInFolder(folderPath) {
        try {
            const storage = getStorage();
            const folderRef = ref(storage, folderPath);

            // List all items (files) in the folder
            const result = await listAll(folderRef);

            // Create an array of deletion promises
            const deletePromises = result.items.map(item => deleteObject(item));

            // Wait for all deletion promises to complete
            await Promise.all(deletePromises);

            return { success: true, message: `Successfully deleted: ${folderPath}` };
        } catch (error) {
            error.message = `Error deleteAllFilesInFolder: ${error.message}`;
            throw error;
        }
    }
}
