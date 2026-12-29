/** Standard package server API. Implementations are intentionally empty until the Go API is connected. */
export async function saveToServer(_data:unknown):Promise<void>{}
export async function loadFromServer<T=unknown>():Promise<T|null>{return null;}
export async function deleteFromServer(_id:string):Promise<void>{}
export async function synchronize(_payload?:unknown):Promise<void>{}
