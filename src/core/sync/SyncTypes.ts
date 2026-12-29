export type SyncOperationType = "create" | "update" | "delete";
export type SyncOperationStatus = "pending" | "processing" | "failed";

export interface SyncOperation {
  id: string;
  moduleId: string;
  entityType: string;
  entityId: string;
  operation: SyncOperationType;
  baseVersion: number;
  payload?: unknown;
  createdAt: string;
  attempts: number;
  status: SyncOperationStatus;
}

export interface SyncEngine {
  start(): Promise<void>;
  stop(): Promise<void>;
  syncNow(): Promise<void>;
}
