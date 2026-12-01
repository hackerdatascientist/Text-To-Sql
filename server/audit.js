import { appendFile, mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('./data/', import.meta.url));
const file = `${dir}audit.jsonl`;

/** Audit log (diagram block 13): one JSON line per request, no question content beyond the record. */
export async function writeAudit(record) {
  try {
    await mkdir(dir, { recursive: true });
    await appendFile(file, `${JSON.stringify(record)}\n`, 'utf8');
    return true;
  } catch {
    return false;
  }
}

export function auditPath() {
  return file;
}

/** Newest first, so a role-scoped view can filter before slicing. */
export async function readAudit({ limit = 50 } = {}) {
  try {
    const text = await readFile(file, 'utf8');
    const entries = [];
    for (const line of text.split('\n')) {
      if (!line) continue;
      try {
        entries.push(JSON.parse(line));
      } catch {
        // skip a partially written line rather than failing the read
      }
    }
    return entries.reverse().slice(0, limit);
  } catch {
    return [];
  }
}
