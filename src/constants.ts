import { DATA_MODE, OFFLINE_DATA_BASE, type DataMode } from "./offline-config";

export const GUIDE_NAME =
  "The Hitchhiker's Guide to the Cataclysm: Bright Nights";

export const UI_GUIDE_NAME = "Cataclysm: Bright Nights Guide";

export const CANONICAL_URL = "https://cataclysmbn-guide.com";

export const CBN_DATA_BASE_URL = "https://data.cataclysmbn-guide.com";

export const BUILDS_URL = `${CBN_DATA_BASE_URL}/builds.json`;

export function getBuildsURL(mode: DataMode = DATA_MODE): string {
  if (mode === "offline") {
    return `${OFFLINE_DATA_BASE}/builds.json`;
  }

  return BUILDS_URL;
}

export function getDataBaseUrl(
  version: string,
  mode: DataMode = DATA_MODE,
): string {
  return mode === "offline"
    ? `${OFFLINE_DATA_BASE}/data/${version}`
    : `${CBN_DATA_BASE_URL}/data/${version}`;
}

/**
 * @param {string} version
 * @param {string} path
 * @returns {string}
 */
export const getDataJSONUrl = (
  version: string,
  path: string,
  mode: DataMode = DATA_MODE,
): string =>
  `${getDataBaseUrl(version, mode)}/${path}`;

export const GAME_REPO_PATH = "cataclysmbn/Cataclysm-BN";

export const GAME_REPO_URL = `https://github.com/${GAME_REPO_PATH}`;
export const DEFAULT_LOCALE = "en";
