/**
 * Database file commands: open, save as and export.
 *
 * These take a path anywhere on disk, so they are deliberately not HTTP routes.
 * The Electron main process loads this server in-process and calls them
 * directly with a path the user picked in a Windows file dialog.
 */
import path from "path";
import { switchDb, saveAsDb, exportOrgDb } from "./storage";

const BLOCKED_DIRS = ["/windows/", "/system32/", "/program files", "/programdata/"];

export function assertDbPath(value: unknown): asserts value is string {
  const invalid = () => new Error(`Invalid database path: ${JSON.stringify(value)}`);
  if (typeof value !== "string" || !value.trim()) throw invalid();
  const normalized = value.replace(/\\/g, "/").toLowerCase();
  if (!path.isAbsolute(value)) throw invalid();
  if (normalized.split("/").some((part) => part === ".." || part === ".")) throw invalid();
  if (!normalized.endsWith(".db")) throw invalid();
  if (BLOCKED_DIRS.some((dir) => normalized.includes(dir))) throw invalid();
}

export const fileOperations = {
  async switchTo(dbPath: string): Promise<void> {
    assertDbPath(dbPath);
    await switchDb(dbPath);
  },
  async saveAs(dbPath: string): Promise<void> {
    assertDbPath(dbPath);
    await saveAsDb(dbPath);
  },
  async exportOrganization(orgId: number, dbPath: string): Promise<void> {
    assertDbPath(dbPath);
    exportOrgDb(orgId, dbPath);
  },
};
