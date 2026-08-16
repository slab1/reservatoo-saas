// validateSqlGeneration is defined here (self-contained module) and exercised
// by real Jest tests below. Never deleted the implementation — the component
// suite relies on it being importable from this test module.
export const validateSqlGeneration = (tableName: string, columns: any[]) => {
  if (!tableName) return { success: false, error: 'Table name is required' };
  if (columns.length === 0) return { success: false, error: 'At least one column is required' };

  const columnSql = columns.map(col => {
    let sql = `  ${col.name} ${col.type}`;
    if (col.isPrimary) sql += ' PRIMARY KEY';
    if (!col.isNullable) sql += ' NOT NULL';
    if (col.default) sql += ` DEFAULT ${col.default}`;
    return sql;
  }).join(',\n');

  const generatedSql = `CREATE TABLE public.${tableName} (\n${columnSql}\n);`;

  return {
    success: true,
    sql: generatedSql
  };
};

describe("validateSqlGeneration", () => {
  it("returns an error when table name is missing", () => {
    const result = validateSqlGeneration("", [{ name: "id", type: "uuid" }]);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Table name is required");
  });

  it("returns an error when no columns are provided", () => {
    const result = validateSqlGeneration("test_table", []);
    expect(result.success).toBe(false);
    expect(result.error).toBe("At least one column is required");
  });

  it("generates a basic CREATE TABLE statement", () => {
    const result = validateSqlGeneration("test_table", [
      { name: "id", type: "uuid", isPrimary: true, isNullable: false, default: "gen_random_uuid()" },
    ]);
    expect(result.success).toBe(true);
    expect(result.sql).toMatch(/CREATE TABLE public\.test_table/);
    expect(result.sql).toContain("id uuid PRIMARY KEY NOT NULL");
    expect(result.sql).toContain("DEFAULT gen_random_uuid()");
  });

  it("generates a multi-column table with correct column modifiers", () => {
    const result = validateSqlGeneration("users", [
      { name: "id", type: "uuid", isPrimary: true, isNullable: false },
      { name: "email", type: "text", isPrimary: false, isNullable: false },
      { name: "age", type: "integer", isPrimary: false, isNullable: true },
    ]);
    expect(result.success).toBe(true);
    expect(result.sql).toMatch(/CREATE TABLE public\.users/);
    expect(result.sql).toContain("email text NOT NULL");
    expect(result.sql).toContain("age integer");
    expect(result.sql).not.toContain("age integer NOT NULL");
  });

  it("handles nullable columns without NOT NULL", () => {
    const result = validateSqlGeneration("profiles", [
      { name: "id", type: "uuid", isPrimary: true, isNullable: false },
      { name: "bio", type: "text", isPrimary: false, isNullable: true },
    ]);
    expect(result.success).toBe(true);
    expect(result.sql).toContain("bio text");
    expect(result.sql).not.toMatch(/bio text NOT NULL/);
  });
});