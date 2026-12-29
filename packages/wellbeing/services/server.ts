
/** Standard LifeOS server API adapter. Local-first until backend endpoints are connected. */
export async function saveToServer(_data: unknown): Promise<void> {}
export async function loadFromServer<T = unknown>(): Promise<T | null> { return null; }
export async function deleteFromServer(_id: string): Promise<void> {}
export async function synchronize(_payload?: unknown): Promise<void> {}
