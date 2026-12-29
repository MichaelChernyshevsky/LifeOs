export type Extension = {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  installed: boolean;
  source?: "development" | "zip" | "catalog";
  hasDevelopment?: boolean;
  hasZip?: boolean;
  developmentVersion?: string;
  zipVersion?: string;
  version?: string;
  preinstalled?: boolean;
  secret?: boolean;
  pageLayout?: { inset?: "standard" | "none" };
};
