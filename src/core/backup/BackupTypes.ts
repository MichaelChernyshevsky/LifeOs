export type PackageBackupEnvelope = { data: unknown; settings?: unknown; styles?: unknown };
export type BackupPackage = {
  id: string; name: string; version: string; apiVersion: string;
  manifest: unknown; exportedAt: string; data: unknown; settings: unknown; styles: unknown;
};
export type LifeOSBackup = {
  format: "lifeos-backup"; createdAt: string;
  app: { name: "LifeOS"; version: string; platform: string };
  packages: BackupPackage[]; appSettings?: unknown;
};
