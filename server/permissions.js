/**
 * Explicit role-based table and column permissions.
 * - admin: all profiled public tables and columns.
 * - user: students table without the internal primary key `id`.
 * - guest (unauthenticated): students table, public summary columns only (`name`, `total_marks`).
 */
export const ROLE_PERMISSIONS = {
  admin: {
    tables: '*',
    columns: '*',
  },
  user: {
    tables: ['students'],
    columns: {
      students: ['name', 'internal_marks', 'external_marks', 'total_marks'],
    },
  },
  guest: {
    tables: ['students'],
    columns: {
      students: ['name', 'total_marks'],
    },
  },
};

export function policyForRole(role) {
  if (role === 'admin') return ROLE_PERMISSIONS.admin;
  if (role === 'user') return ROLE_PERMISSIONS.user;
  return ROLE_PERMISSIONS.guest;
}

/**
 * Filters a profiled schema state down to the tables and columns permitted for `role`.
 * Never mutates the cached schema object.
 */
export function filterSchemaForRole(state, actor) {
  const role = actor?.role === 'admin' || actor?.role === 'user' ? actor.role : 'guest';
  const policy = policyForRole(role);

  if (policy.tables === '*' && policy.columns === '*') {
    return {
      ...state,
      role,
      restricted: false,
      restrictedTables: [],
      restrictedColumns: {},
    };
  }

  const allowedTableSet = policy.tables === '*' ? null : new Set(policy.tables);
  const restrictedTables = [];
  const restrictedColumns = {};
  const tables = [];

  for (const table of state.tables) {
    if (allowedTableSet && !allowedTableSet.has(table.name)) {
      restrictedTables.push(table.name);
      continue;
    }

    const allowedCols =
      policy.columns === '*'
        ? null
        : Array.isArray(policy.columns?.[table.name])
          ? new Set(policy.columns[table.name])
          : new Set();

    const columns = [];
    const hiddenCols = [];
    for (const column of table.columns) {
      if (allowedCols && !allowedCols.has(column.name)) {
        hiddenCols.push(column.name);
      } else {
        columns.push(column);
      }
    }

    if (hiddenCols.length) restrictedColumns[table.name] = hiddenCols;
    if (columns.length) tables.push({ ...table, columns });
  }

  const tableNames = tables.map((t) => t.name);
  const allowedColumns = Object.fromEntries(tables.map((t) => [t.name, t.columns.map((c) => c.name)]));
  const restricted = restrictedTables.length > 0 || Object.keys(restrictedColumns).length > 0;

  return {
    ...state,
    tables,
    tableNames,
    allowedColumns,
    role,
    restricted,
    restrictedTables,
    restrictedColumns,
  };
}
