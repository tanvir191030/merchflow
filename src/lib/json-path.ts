type Segment =
  | { kind: 'prop'; key: string }
  | { kind: 'wildcard'; key: string }
  | { kind: 'filter'; key: string; filterKey: string; filterVal: string };

function parsePath(path: string): Segment[] {
  return path
    .split('.')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((part): Segment => {
      const wildcard = /^([a-zA-Z0-9_]+)\[\*\]$/.exec(part);
      if (wildcard) {
        return { kind: 'wildcard', key: wildcard[1] };
      }
      const filter = /^([a-zA-Z0-9_]+)\[([a-zA-Z0-9_]+)=([^\]]+)\]$/.exec(part);
      if (filter) {
        return {
          kind: 'filter',
          key: filter[1],
          filterKey: filter[2],
          filterVal: filter[3],
        };
      }
      return { kind: 'prop', key: part };
    });
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/**
 * Returns all values matched by the path. Non-existent branches yield no entries.
 * Supports: `a.b.c`, `arr[*]`, `arr[key=value]`.
 */
export function selectAll(root: unknown, path: string): unknown[] {
  const segments = parsePath(path);
  let current: unknown[] = [root];

  for (const seg of segments) {
    const next: unknown[] = [];
    for (const node of current) {
      if (!isRecord(node)) continue;
      const val = node[seg.key];

      if (seg.kind === 'prop') {
        if (seg.key in node) {
          next.push(val);
        }
      } else if (seg.kind === 'wildcard') {
        if (Array.isArray(val)) {
          for (const el of val) next.push(el);
        }
      } else if (seg.kind === 'filter') {
        if (Array.isArray(val)) {
          for (const el of val) {
            if (isRecord(el) && String(el[seg.filterKey] ?? '') === seg.filterVal) {
              next.push(el);
            }
          }
        }
      }
    }
    current = next;
    if (current.length === 0) break;
  }

  return current;
}

/** Returns true if at least one node matches the path (used by appliesWhen). */
export function exists(root: unknown, path: string): boolean {
  return selectAll(root, path).length > 0;
}

export function isMissing(v: unknown): boolean {
  if (v === null || v === undefined) return true;
  if (typeof v === 'string' && v.trim() === '') return true;
  if (Array.isArray(v) && v.length === 0) return true;
  if (typeof v === 'number' && !Number.isFinite(v)) return true;
  return false;
}

/**
 * Immutable set: returns a deep-cloned root with every matched leaf replaced by value.
 * Creates missing leaf keys on matched parent objects; never creates array elements.
 * If `onlyIfMissing` is true, leaves that already have non-missing values are preserved.
 */
export function setAll<T>(
  root: T,
  path: string,
  value: unknown,
  opts?: { onlyIfMissing?: boolean },
): T {
  const cloned = structuredClone(root);
  const segments = parsePath(path);
  if (segments.length === 0) return cloned;

  const leaf = segments[segments.length - 1];
  const parentSegments = segments.slice(0, -1);

  let parents: unknown[] = [cloned];
  for (const seg of parentSegments) {
    const next: unknown[] = [];
    for (const node of parents) {
      if (!isRecord(node)) continue;
      const val = node[seg.key];

      if (seg.kind === 'prop') {
        if (isRecord(val)) next.push(val);
      } else if (seg.kind === 'wildcard') {
        if (Array.isArray(val)) {
          for (const el of val) next.push(el);
        }
      } else if (seg.kind === 'filter') {
        if (Array.isArray(val)) {
          for (const el of val) {
            if (isRecord(el) && String(el[seg.filterKey] ?? '') === seg.filterVal) {
              next.push(el);
            }
          }
        }
      }
    }
    parents = next;
    if (parents.length === 0) return cloned;
  }

  for (const parent of parents) {
    if (!isRecord(parent)) continue;
    if (leaf.kind === 'prop') {
      if (!opts?.onlyIfMissing || isMissing(parent[leaf.key])) {
        parent[leaf.key] = structuredClone(value);
      }
    }
  }

  return cloned;
}
