// Public client-side API facade. The existing Go backend and its routes remain untouched.
export { serverApi as ApiClient, createPackageServerApi } from "../server/ServerApi";
export type { LifeOSServerApi, PackageServerApi } from "../server/ServerApi";
