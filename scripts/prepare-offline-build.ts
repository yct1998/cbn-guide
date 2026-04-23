import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  CBN_DATA_BASE_URL,
  getDataJSONUrl,
  getDataBaseUrl,
} from "../src/constants";
import {
  OFFLINE_AUX_LANGS,
  OFFLINE_BUILD_VERSION,
  OFFLINE_LANGS,
  OFFLINE_TILESETS,
} from "./offline-build-config";

type BuildInfo = {
  build_number: string;
  prerelease: boolean;
  created_at: string;
  langs?: string[];
};

type RawTileChunk = {
  file?: string;
};

type RawTilesetConfig = {
  "tiles-new"?: RawTileChunk[];
};

type ExternalTilesetDef = {
  type?: string;
  "tiles-new"?: RawTileChunk[];
};

const cwd = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(cwd, "..");
const offlineRoot = path.join(projectRoot, "offline-data");
const offlineDataRoot = path.join(offlineRoot, "data", OFFLINE_BUILD_VERSION);

function normalizeTileFilename(filename: string): string {
  return filename.replace(/\.png$/i, ".webp");
}

async function ensureDir(dir: string): Promise<void> {
  await fs.mkdir(dir, { recursive: true });
}

async function writeJson(filePath: string, value: unknown): Promise<void> {
  await ensureDir(path.dirname(filePath));
  await fs.writeFile(filePath, JSON.stringify(value, null, 2));
}

async function fetchJSON<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status}`);
  }
  return (await response.json()) as T;
}

async function fetchBinary(url: string): Promise<Uint8Array> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status}`);
  }
  return new Uint8Array(await response.arrayBuffer());
}

async function writeRemoteFile(
  relativePath: string,
  url: string,
): Promise<void> {
  const targetPath = path.join(offlineRoot, relativePath);
  await ensureDir(path.dirname(targetPath));
  await fs.writeFile(targetPath, await fetchBinary(url));
}

function collectExternalTilesetFiles(allJson: unknown): string[] {
  if (
    typeof allJson !== "object" ||
    allJson === null ||
    !("data" in allJson) ||
    !Array.isArray((allJson as { data: unknown[] }).data)
  ) {
    return [];
  }

  const files = new Set<string>();
  for (const entry of (allJson as { data: unknown[] }).data) {
    const entity = entry as ExternalTilesetDef;
    if (entity?.type !== "mod_tileset" || !Array.isArray(entity["tiles-new"])) {
      continue;
    }
    for (const chunk of entity["tiles-new"]) {
      if (
        typeof chunk?.file === "string" &&
        chunk.file.startsWith("external_tileset/")
      ) {
        files.add(`gfx/${normalizeTileFilename(chunk.file)}`);
      }
    }
  }
  return [...files];
}

async function prepareTileset(version: string, allJson: unknown): Promise<void> {
  const baseUrl = getDataBaseUrl(version, "remote");
  const externalFiles = collectExternalTilesetFiles(allJson);

  for (const tileset of OFFLINE_TILESETS) {
    const tileConfigUrl = `${baseUrl}/gfx/${tileset.path}/tile_config.json`;
    const tileConfig = await fetchJSON<RawTilesetConfig>(tileConfigUrl);

    await writeJson(
      path.join(offlineDataRoot, "gfx", tileset.path, "tile_config.json"),
      tileConfig,
    );

    const baseFiles = new Set<string>();
    for (const chunk of tileConfig["tiles-new"] ?? []) {
      if (typeof chunk.file === "string") {
        baseFiles.add(`gfx/${tileset.path}/${normalizeTileFilename(chunk.file)}`);
      }
    }

    for (const relativePath of [...baseFiles, ...externalFiles]) {
      await writeRemoteFile(
        path.join("data", version, relativePath),
        `${baseUrl}/${relativePath}`,
      );
    }
  }
}

async function main(): Promise<void> {
  console.log(`Preparing offline bundle for ${OFFLINE_BUILD_VERSION}...`);

  await fs.rm(offlineDataRoot, { recursive: true, force: true });
  await fs.rm(path.join(offlineRoot, "builds.json"), { force: true });

  const builds = await fetchJSON<BuildInfo[]>(`${CBN_DATA_BASE_URL}/builds.json`);
  const selectedBuild = builds.find(
    (build) => build.build_number === OFFLINE_BUILD_VERSION,
  );

  if (!selectedBuild) {
    throw new Error(`Build ${OFFLINE_BUILD_VERSION} not found in builds.json`);
  }

  const offlineBuildInfo: BuildInfo = {
    ...selectedBuild,
    langs: OFFLINE_LANGS.filter((lang) => lang !== "en"),
  };

  await writeJson(path.join(offlineRoot, "builds.json"), [offlineBuildInfo]);

  const filesToFetch = [
    { relativePath: "all.json", remotePath: "all.json" },
    { relativePath: "all_mods.json", remotePath: "all_mods.json" },
    ...OFFLINE_LANGS.filter((lang) => lang !== "en").map((lang) => ({
      relativePath: path.join("lang", `${lang}.json`),
      remotePath: path.join("lang", `${lang}.json`).replace(/\\/g, "/"),
    })),
    ...OFFLINE_AUX_LANGS.map((lang) => ({
      relativePath: path.join("lang", `${lang}.json`),
      remotePath: path.join("lang", `${lang}.json`).replace(/\\/g, "/"),
    })),
  ];

  let allJson: unknown = undefined;

  for (const file of filesToFetch) {
    const url = getDataJSONUrl(OFFLINE_BUILD_VERSION, file.remotePath, "remote");
    const targetPath = path.join(offlineDataRoot, file.relativePath);
    await ensureDir(path.dirname(targetPath));
    const json = await fetchJSON<unknown>(url);
    await fs.writeFile(targetPath, JSON.stringify(json));
    if (file.remotePath === "all.json") {
      allJson = json;
    }
    console.log(`Fetched ${file.remotePath}`);
  }

  await prepareTileset(OFFLINE_BUILD_VERSION, allJson);

  console.log(`Offline bundle written to ${offlineRoot}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
