export interface Repository<T extends { id: string }> {
  getById(id: string): Promise<T | null>;
  getAll(): Promise<T[]>;
  create(data: T): Promise<T>;
  update(id: string, patch: Partial<T>): Promise<T>;
  delete(id: string): Promise<void>;
}
