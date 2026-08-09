import { migrateDraft, type CvDraftV1 } from "./schema";

const DATABASE_NAME = "cv-builder";
const DATABASE_VERSION = 1;
const STORE_NAME = "drafts";
const DRAFT_KEY = "primary";

export interface DraftStore {
  readonly mode: "indexeddb" | "memory";
  load(): Promise<CvDraftV1 | null>;
  save(draft: CvDraftV1): Promise<void>;
  clear(): Promise<void>;
}

export class CorruptDraftError extends Error {
  constructor() {
    super("The saved CV draft is corrupt.");
    this.name = "CorruptDraftError";
  }
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.addEventListener("success", () => resolve(request.result), { once: true });
    request.addEventListener("error", () => reject(request.error ?? new Error("IndexedDB request failed.")), { once: true });
  });
}

function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.addEventListener("complete", () => resolve(), { once: true });
    transaction.addEventListener("abort", () => reject(transaction.error ?? new Error("IndexedDB transaction aborted.")), { once: true });
    transaction.addEventListener("error", () => reject(transaction.error ?? new Error("IndexedDB transaction failed.")), { once: true });
  });
}

async function openDatabase(factory: IDBFactory): Promise<IDBDatabase> {
  const request = factory.open(DATABASE_NAME, DATABASE_VERSION);
  request.addEventListener("upgradeneeded", () => {
    if (!request.result.objectStoreNames.contains(STORE_NAME)) request.result.createObjectStore(STORE_NAME);
  });
  return requestResult(request);
}

class IndexedDbDraftStore implements DraftStore {
  readonly mode = "indexeddb" as const;
  constructor(private readonly database: IDBDatabase) {}

  async load(): Promise<CvDraftV1 | null> {
    const transaction = this.database.transaction(STORE_NAME, "readonly");
    const raw = await requestResult(transaction.objectStore(STORE_NAME).get(DRAFT_KEY));
    await transactionDone(transaction);
    if (raw === undefined) return null;
    const draft = migrateDraft(raw);
    if (!draft) throw new CorruptDraftError();
    return draft;
  }

  async save(draft: CvDraftV1): Promise<void> {
    const transaction = this.database.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).put(draft, DRAFT_KEY);
    await transactionDone(transaction);
  }

  async clear(): Promise<void> {
    const transaction = this.database.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).delete(DRAFT_KEY);
    await transactionDone(transaction);
  }
}

export class MemoryDraftStore implements DraftStore {
  readonly mode = "memory" as const;
  private draft: CvDraftV1 | null = null;

  async load(): Promise<CvDraftV1 | null> {
    return this.draft ? structuredClone(this.draft) : null;
  }

  async save(draft: CvDraftV1): Promise<void> {
    this.draft = structuredClone(draft);
  }

  async clear(): Promise<void> {
    this.draft = null;
  }
}

export async function createDraftStore(
  factory: IDBFactory | null = typeof indexedDB === "undefined" ? null : indexedDB,
): Promise<DraftStore> {
  if (!factory) return new MemoryDraftStore();
  try {
    const database = await openDatabase(factory);
    const store = new IndexedDbDraftStore(database);
    // A write transaction catches private-mode and quota policies that allow open() but block use.
    const transaction = database.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).get(DRAFT_KEY);
    await transactionDone(transaction);
    return store;
  } catch {
    return new MemoryDraftStore();
  }
}
