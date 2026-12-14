import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  onSnapshot,
  query,
  where,
  orderBy,
  startAfter,
  documentId,
  limit,
  runTransaction,
  serverTimestamp,
  Timestamp,
  type QueryDocumentSnapshot,
  type DocumentData
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage, handleFirestoreError, OperationType } from './config';
import { AttendanceRecord, HomepageClientItem, IndiaMapEntry, LeadRecord } from '../types';

function serializeFirestoreValue(value: unknown): unknown {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (value && typeof value === 'object' && 'toDate' in (value as Record<string, unknown>) && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return value;
}

function serializeDocData<T>(id: string, data: Record<string, unknown>): T {
  const mapped: Record<string, unknown> = { id };
  for (const [k, v] of Object.entries(data)) {
    mapped[k] = serializeFirestoreValue(v);
  }
  return mapped as T;
}

// Recursively remove `undefined` keys/values so Firestore SDK never rejects optional TS fields
function stripUndefined<T>(value: T): T {
  if (value === null || value === undefined || typeof value !== 'object') {
    return value;
  }
  if (value instanceof Timestamp || value instanceof Date) {
    return value;
  }
  // Preserve Firestore FieldValue sentinels (e.g. serverTimestamp(), increment())
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && !Array.isArray(value)) {
    return value;
  }
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefined(item)) as unknown as T;
  }
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (v !== undefined) {
      clean[k] = stripUndefined(v);
    }
  }
  return clean as T;
}

let firebaseStorageUnavailable = false;

export const firebaseService = {
  // Bounded real-time listener helper for any Firestore collection
  subscribeCollection<T>(collectionName: string, callback: (data: T[]) => void): () => void {
    const colQuery = query(collection(db, collectionName), limit(500));
    return onSnapshot(
      colQuery,
      (snapshot) => {
        const items: T[] = snapshot.docs.map((docSnap) =>
          serializeDocData<T>(docSnap.id, docSnap.data() as Record<string, unknown>)
        );
        callback(items);
      },
      (error) => {
        console.warn(`Firestore snapshot warning for ${collectionName}:`, error.message);
      }
    );
  },

  // Scoped real-time listener for published India Map Manager entries (public homepage safe)
  subscribePublishedIndiaMapEntries(callback: (data: IndiaMapEntry[]) => void): () => void {
    const mapQuery = query(
      collection(db, 'indiaMapEntries'),
      where('visibility_status', '==', 'Published'),
      limit(500)
    );
    return onSnapshot(
      mapQuery,
      (snapshot) => {
        const items = snapshot.docs.map((docSnap) =>
          serializeDocData<IndiaMapEntry>(docSnap.id, docSnap.data() as Record<string, unknown>)
        );
        callback(items);
      },
      (error) => {
        console.warn('Firestore published indiaMapEntries listener warning:', error.message);
      }
    );
  },

  // Scoped real-time listener for active client logos (public homepage safe)
  subscribeActiveClientLogos(callback: (data: HomepageClientItem[]) => void): () => void {
    const logoQuery = query(
      collection(db, 'clientLogos'),
      where('is_active', '==', true),
      limit(500)
    );
    return onSnapshot(
      logoQuery,
      (snapshot) => {
        const items = snapshot.docs.map((docSnap) =>
          serializeDocData<HomepageClientItem>(docSnap.id, docSnap.data() as Record<string, unknown>)
        );
        callback(items);
      },
      (error) => {
        console.warn('Firestore active clientLogos listener warning:', error.message);
      }
    );
  },

  // Full real-time listener for all client logos (authorized managers/admins only)
  subscribeAllClientLogos(callback: (data: HomepageClientItem[]) => void): () => void {
    const logoQuery = query(collection(db, 'clientLogos'), limit(500));
    return onSnapshot(
      logoQuery,
      (snapshot) => {
        const items = snapshot.docs.map((docSnap) =>
          serializeDocData<HomepageClientItem>(docSnap.id, docSnap.data() as Record<string, unknown>)
        );
        callback(items);
      },
      (error) => {
        console.warn('Firestore admin clientLogos listener warning:', error.message);
      }
    );
  },

  // Scoped real-time listener for an individual employee's attendance records
  subscribeEmployeeAttendance(employeeId: string, callback: (data: AttendanceRecord[]) => void): () => void {
    const attQuery = query(
      collection(db, 'attendance'),
      where('employee_id', '==', employeeId),
      limit(500)
    );
    return onSnapshot(
      attQuery,
      (snapshot) => {
        const items = snapshot.docs.map((docSnap) =>
          serializeDocData<AttendanceRecord>(docSnap.id, docSnap.data() as Record<string, unknown>)
        );
        callback(items);
      },
      (error) => {
        console.warn(`Firestore attendance listener warning for ${employeeId}:`, error.message);
      }
    );
  },

  // Transactional GPS Punch In using deterministic doc ID and serverTimestamp()
  async punchInAttendanceTx(record: AttendanceRecord): Promise<void> {
    const docPath = `attendance/${record.id}`;
    try {
      const docRef = doc(db, 'attendance', record.id);
      await runTransaction(db, async (tx) => {
        const existingSnap = await tx.get(docRef);
        if (existingSnap.exists()) {
          throw new Error('Attendance session already exists for today. Duplicate punch-in rejected.');
        }

        const payload: Record<string, unknown> = {
          id: record.id,
          employee_id: record.employee_id,
          employee_name: record.employee_name,
          department: record.department,
          date: record.date,
          attendance_date: record.attendance_date || record.date,
          check_in: record.check_in,
          punch_in_time: serverTimestamp(),
          punch_in_latitude: record.punch_in_latitude,
          punch_in_longitude: record.punch_in_longitude,
          punch_in_accuracy: record.punch_in_accuracy,
          punch_in_location_timestamp: record.punch_in_location_timestamp,
          attendance_status: 'ACTIVE',
          location_verification_status: record.location_verification_status || 'Verified GPS',
          last_event_type: 'PUNCH_IN',
          work_hours: 0,
          overtime_hours: 0,
          status: record.status,
          site_location: record.site_location,
          is_corrected: false,
          created_at: serverTimestamp(),
          updated_at: serverTimestamp()
        };

        if (record.marked_by) {
          payload.marked_by = record.marked_by;
        }

        tx.set(docRef, payload);
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
  },

  // Transactional GPS Punch Out using serverTimestamp() and preserving punch-in GPS immutability
  async punchOutAttendanceTx(
    docId: string,
    updates: {
      check_out: string;
      punch_out_latitude: number;
      punch_out_longitude: number;
      punch_out_accuracy: number;
      punch_out_location_timestamp: string;
      location_verification_status: string;
      work_hours: number;
      overtime_hours: number;
    }
  ): Promise<void> {
    const docPath = `attendance/${docId}`;
    try {
      const docRef = doc(db, 'attendance', docId);
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(docRef);
        if (!snap.exists()) {
          throw new Error('Active punch-in session not found. Cannot punch out without punching in.');
        }
        const data = snap.data();
        if (data.attendance_status === 'COMPLETED' || data.punch_out_time) {
          throw new Error('Attendance session is already completed. Duplicate punch-out rejected.');
        }

        tx.update(docRef, {
          check_out: updates.check_out,
          punch_out_time: serverTimestamp(),
          punch_out_latitude: updates.punch_out_latitude,
          punch_out_longitude: updates.punch_out_longitude,
          punch_out_accuracy: updates.punch_out_accuracy,
          punch_out_location_timestamp: updates.punch_out_location_timestamp,
          attendance_status: 'COMPLETED',
          last_event_type: 'PUNCH_OUT',
          location_verification_status: updates.location_verification_status,
          work_hours: updates.work_hours,
          overtime_hours: updates.overtime_hours,
          updated_at: serverTimestamp()
        });
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
  },

  // Create a brand new document strictly without merge (ideal for public create-only rules like leadRecords)
  async createDocument<T extends { id: string }>(collectionName: string, docData: T): Promise<void> {
    const docPath = `${collectionName}/${docData.id}`;
    try {
      const docRef = doc(db, collectionName, docData.id);
      await setDoc(docRef, stripUndefined(docData) as Record<string, unknown>);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
  },

  // On-demand paginated fetch for leadRecords (avoids continuous realtime listener reads)
  async fetchLeadsPage(
    pageSize: number = 25,
    cursorDoc?: QueryDocumentSnapshot<DocumentData> | null
  ): Promise<{
    items: LeadRecord[];
    lastDoc: QueryDocumentSnapshot<DocumentData> | null;
    hasMore: boolean;
    readsCount: number;
  }> {
    const boundedSize = Math.max(1, Math.min(100, Math.round(pageSize)));
    const fetchLimit = boundedSize + 1;

    const runQuery = async (withDocIdTieBreaker: boolean) => {
      const constraints = [
        orderBy('submitted_at', 'desc'),
        ...(withDocIdTieBreaker ? [orderBy(documentId(), 'desc')] : []),
        ...(cursorDoc ? [startAfter(cursorDoc)] : []),
        limit(fetchLimit)
      ];
      const q = query(collection(db, 'leadRecords'), ...constraints);
      const snap = await getDocs(q);
      const docs = snap.docs;
      const hasMore = docs.length > boundedSize;
      const pageDocs = hasMore ? docs.slice(0, boundedSize) : docs;
      const items = pageDocs.map((docSnap) =>
        serializeDocData<LeadRecord>(docSnap.id, docSnap.data() as Record<string, unknown>)
      );
      return {
        items,
        lastDoc: pageDocs.length > 0 ? pageDocs[pageDocs.length - 1] : null,
        hasMore,
        readsCount: Math.max(1, docs.length)
      };
    };

    try {
      return await runQuery(true);
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error || '');
      const code = typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code || '')
        : '';
      // If composite index (submitted_at DESC, __name__ DESC) is not yet built, fall back to built-in single-field index
      if (code === 'failed-precondition' || msg.toLowerCase().includes('index')) {
        try {
          return await runQuery(false);
        } catch (fallbackErr) {
          handleFirestoreError(fallbackErr, OperationType.LIST, 'leadRecords');
          return { items: [], lastDoc: null, hasMore: false, readsCount: 0 };
        }
      }
      handleFirestoreError(error, OperationType.LIST, 'leadRecords');
      return { items: [], lastDoc: null, hasMore: false, readsCount: 0 };
    }
  },

  // Save or replace a document in Firestore
  async setDocument<T extends { id: string }>(collectionName: string, docData: T): Promise<void> {
    const docPath = `${collectionName}/${docData.id}`;
    try {
      const docRef = doc(db, collectionName, docData.id);
      await setDoc(docRef, stripUndefined(docData) as Record<string, unknown>, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, docPath);
    }
  },

  // Update specific fields of a document
  async updateDocument(collectionName: string, docId: string, updates: Record<string, any>): Promise<void> {
    const docPath = `${collectionName}/${docId}`;
    try {
      const docRef = doc(db, collectionName, docId);
      await updateDoc(docRef, stripUndefined(updates) as Record<string, unknown>);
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

  // Upload file to Firebase Storage (returns null gracefully if Storage bucket is not enabled)
  async uploadFile(folder: string, file: File | Blob, fileName: string): Promise<string | null> {
    if (firebaseStorageUnavailable) {
      return null;
    }
    try {
      const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
      const storageRef = ref(storage, `${folder}/${Date.now()}_${safeName}`);
      const ext = fileName.split('.').pop()?.toLowerCase() || '';
      const inferredType =
        file.type ||
        (ext === 'svg'
          ? 'image/svg+xml'
          : ext === 'png'
          ? 'image/png'
          : ext === 'webp'
          ? 'image/webp'
          : ext === 'jpg' || ext === 'jpeg'
          ? 'image/jpeg'
          : undefined);
      const snapshot = await uploadBytes(storageRef, file, {
        ...(inferredType ? { contentType: inferredType } : {}),
        cacheControl: 'public, max-age=31536000'
      });
      const downloadUrl = await getDownloadURL(snapshot.ref);
      return downloadUrl;
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code || '')
          : '';
      // Only permanently bypass Storage if the Storage bucket/project itself is unprovisioned
      if (
        code === 'storage/bucket-not-found' ||
        code === 'storage/project-not-found'
      ) {
        firebaseStorageUnavailable = true;
      }
      console.warn(
        `Firebase Storage unavailable for ${folder}/${fileName} (${code || 'error'}); using compressed local/Firestore asset instead.`
      );
      return null;
    }
  },

  // Delete file from Firebase Storage
  async deleteFile(fileUrl: string): Promise<void> {
    if (!fileUrl || fileUrl.startsWith('data:') || fileUrl.startsWith('/')) {
      return;
    }
    try {
      const fileRef = ref(storage, fileUrl);
      await deleteObject(fileRef);
    } catch (error) {
      console.warn(`Firebase Storage Delete Warning for ${fileUrl}:`, error);
    }
  }
};
