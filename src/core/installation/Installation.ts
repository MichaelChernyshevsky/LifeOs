/** Identifies an installation instance, not a physical device. */
export interface Installation {
  id: string; // UUID generated once per installation
  userId: string | null;
  platform: "web" | "desktop";
  createdAt: string;
  lastSeenAt: string;
}
