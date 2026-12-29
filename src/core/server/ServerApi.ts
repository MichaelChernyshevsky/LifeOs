/** Standard server contract shared by the host application and every package. Bodies are intentionally empty until the Go API is connected. */
export interface PackageServerApi {
  save(data: unknown): Promise<void>;
  load<T = unknown>(): Promise<T | null>;
  remove(id: string): Promise<void>;
  sync(payload?: unknown): Promise<void>;
}
export interface LifeOSServerApi {
  request<T = unknown>(path: string, options?: RequestInit): Promise<T>;
  savePackageData(packageId: string, data: unknown): Promise<void>;
  loadPackageData<T = unknown>(packageId: string): Promise<T | null>;
  syncPackage(packageId: string, payload?: unknown): Promise<void>;
}
export const serverApi: LifeOSServerApi = {
  async request<T>() { return null as T; },
  async savePackageData() {},
  async loadPackageData<T>() { return null as T | null; },
  async syncPackage() {},
};
export function createPackageServerApi(_packageId: string): PackageServerApi {
  return { async save() {}, async load<T>() { return null as T | null; }, async remove() {}, async sync() {} };
}
