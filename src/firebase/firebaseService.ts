import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  onSnapshot,
  query,
  orderBy,
  limit
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage, handleFirestoreError, OperationType } from './config';

export const firebaseService = {
  // Real-time listener helper for any Firestore collection
  subscribeCollection<T>(collectionName: string, callback: (data: T[]) => void): () => void {
    const colRef = collection(db, collectionName);
    return onSnapshot(
      colRef,
      (snapshot) => {
        const items: T[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return { id: docSnap.id, ...data } as T;
        });
        callback(items);
      },
      (error) => {
        console.warn(`Firestore snapshot warning for ${collectionName}:`, error.message);
      }
    );
  },

  // Save or replace a document in Firestore
  async setDocument<T extends { id: string }>(collectionName: string, docData: T): Promise<void> {
    const docPath = `${collectionName}/${docData.id}`;
    try {
      const docRef = doc(db, collectionName, docData.id);
      await setDoc(docRef, docData, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, docPath);
    }
  },

  // Update specific fields of a document
  async updateDocument(collectionName: string, docId: string, updates: Record<string, any>): Promise<void> {
    const docPath = `${collectionName}/${docId}`;
    try {
      const docRef = doc(db, collectionName, docId);
      await updateDoc(docRef, updates);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
  },

  // Delete a document
  async deleteDocument(collectionName: string, docId: string): Promise<void> {
    const docPath = `${collectionName}/${docId}`;
    try {
      const docRef = doc(db, collectionName, docId);
      await deleteDoc(docRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, docPath);
    }
  },

  // Upload file to Firebase Storage
  async uploadFile(folder: string, file: File | Blob, fileName: string): Promise<string> {
    try {
      const storageRef = ref(storage, `${folder}/${Date.now()}_${fileName}`);
      const snapshot = await uploadBytes(storageRef, file);
      const downloadUrl = await getDownloadURL(snapshot.ref);
      return downloadUrl;
    } catch (error) {
      console.error(`Firebase Storage Upload Error (${folder}/${fileName}):`, error);
      throw error;
    }
  },

  // Delete file from Firebase Storage
  async deleteFile(fileUrl: string): Promise<void> {
    try {
      const fileRef = ref(storage, fileUrl);
      await deleteObject(fileRef);
    } catch (error) {
      console.warn(`Firebase Storage Delete Warning for ${fileUrl}:`, error);
    }
  }
};
