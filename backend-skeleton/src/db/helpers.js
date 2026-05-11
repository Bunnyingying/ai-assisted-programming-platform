export function parsePagination(query) {
  const page = Math.max(1, Number.parseInt(query.page ?? '1', 10) || 1);
  const pageSize = Math.min(
    50,
    Math.max(1, Number.parseInt(query.page_size ?? '12', 10) || 12)
  );
  return {
    page,
    pageSize,
    limit: pageSize,
    offset: (page - 1) * pageSize
  };
}

export function extractTotal(rows) {
  if (!rows.length) return 0;
  return Number(rows[0].total_count || 0);
}

export function buildListResult(rows, page, pageSize) {
  return {
    items: rows.map(({ total_count, ...row }) => row),
    page,
    page_size: pageSize,
    total: extractTotal(rows)
  };
}

export function buildUpdateStatement(table, idColumn, id, payload, fieldMap) {
  const entries = Object.entries(fieldMap)
    .filter(([, source]) => Object.hasOwn(payload, source))
    .map(([column, source]) => [column, payload[source]]);

  if (!entries.length) {
    return null;
  }

  const assignments = entries.map(
    ([column], index) => `${column} = $${index + 1}`
  );
  const values = entries.map(([, value]) => value);
  values.push(id);

  return {
    text: `
      UPDATE ${table}
      SET ${assignments.join(', ')}
      WHERE ${idColumn} = $${values.length}
      RETURNING *
    `,
    values
  };
}
