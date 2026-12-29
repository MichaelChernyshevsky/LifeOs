import { runPackageCapability } from "../../extensions/CapabilityRunner";

export async function resetPackage(id: string, source?: "development" | "zip"): Promise<void> {
  await runPackageCapability(id, "clear", undefined, source);
}
