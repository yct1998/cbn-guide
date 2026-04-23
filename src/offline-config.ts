export type DataMode = "remote" | "offline";

export const OFFLINE_DATA_BASE = "/offline-data";

function getImportMetaEnv(): Partial<ImportMetaEnv> {
  return (typeof import.meta !== "undefined" && import.meta.env) || {};
}

function readStringEnv(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

export function getDataMode(
  env: Partial<ImportMetaEnv> = getImportMetaEnv(),
): DataMode {
  return env.VITE_DATA_MODE === "offline" ? "offline" : "remote";
}

export function getOfflineBuildVersion(
  env: Partial<ImportMetaEnv> = getImportMetaEnv(),
): string | undefined {
  return readStringEnv(env.VITE_OFFLINE_BUILD_VERSION);
}

export const DATA_MODE = getDataMode();
export const OFFLINE_BUILD_VERSION = getOfflineBuildVersion();
export const IS_OFFLINE_MODE = DATA_MODE === "offline";
