
"use server"

import { promises as fs } from "fs";
import path from "path";

export interface AuditLog {
  id: string;
  timestamp: string;
  user: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  companyId: string;
}

const DATA_FILE = path.resolve(process.cwd(), "data", "audit-logs.json");
let auditTrail: AuditLog[] = [];

// Load logs from file on startup
async function loadAuditTrail() {
  try {
    const data = await fs.readFile(DATA_FILE, "utf-8");
    auditTrail = JSON.parse(data);
  } catch {
    auditTrail = []; // Initialize empty if file doesn't exist
  }
}
loadAuditTrail();

// Save logs to file
async function saveAuditTrail() {
  try {
    await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify(auditTrail, null, 2), "utf-8");
  } catch (error) {
    console.error("Failed to save audit trail:", error);
  }
}

export async function getAuditLogs(filters: {
  companyId: string;
  user?: string;
  entityType?: string;
  entityId?: string;
  action?: string;
  startDate?: string;
  endDate?: string;
}): Promise<AuditLog[]> {
  let logs = auditTrail.filter((log) => log.companyId === filters.companyId);

  if (filters) {
    logs = logs.filter((log) => {
      let match = true;
      if (filters.user) {
        match =
          match &&
          (log.user.toLowerCase().includes(filters.user.toLowerCase()) ||
            log.details.toLowerCase().includes(filters.user.toLowerCase()));
      }
      if (filters.entityId) {
        match =
          match && log.entityId.toLowerCase() === filters.entityId.toLowerCase();
      }
      if (filters.action) {
        const requestedActions = filters.action.toLowerCase().split(",");
        match =
          match && requestedActions.includes(log.action.toLowerCase());
      }
      if (filters.entityType) {
        match =
          match &&
          log.entityType.toLowerCase() === filters.entityType.toLowerCase();
      }
      if (filters.startDate) {
        match =
          match &&
          new Date(log.timestamp) >= new Date(filters.startDate);
      }
      if (filters.endDate) {
        match =
          match && new Date(log.timestamp) <= new Date(filters.endDate);
      }
      return match;
    });
  }

  return logs.sort(
    (a, b) =>
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
}

export async function addAuditLog(
  logEntry: Omit<AuditLog, "id" | "timestamp">
): Promise<AuditLog> {
  console.log("[AUDIT LOG TEST] addAuditLog called with action:", logEntry.action);
  const newLog: AuditLog = {
    ...logEntry,
    id: `AT-${String(auditTrail.length + 1).padStart(3, "0")}`,
    timestamp: new Date().toISOString().replace("T", " ").substring(0, 19),
  };
  auditTrail.unshift(newLog);

  await saveAuditTrail();
  console.log("[AUDIT LOG PERSISTED]", newLog);

  return newLog;
}

export async function getRecentAuditEventsForRun(
  runId: string,
  companyId: string
): Promise<AuditLog[]> {
  const allLogs = await getAuditLogs({ companyId });
  return allLogs
    .filter((log) => log.details.includes(runId))
    .sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );
}
