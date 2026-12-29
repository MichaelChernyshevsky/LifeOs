export interface DatabaseTransaction {
  get<T>(store: string, key: IDBValidKey): Promise<T | undefined>;
  put<T>(store: string, value: T): Promise<void>;
  delete(store: string, key: IDBValidKey): Promise<void>;
}

export interface Database {
  transaction<T>(
    stores: string[],
    mode: IDBTransactionMode,
    action: (tx: DatabaseTransaction) => Promise<T>,
  ): Promise<T>;
}
