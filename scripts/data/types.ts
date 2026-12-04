/** One row of a wiki Cargo table: every field is a string, and a missing field is the same as an empty one. */
export type CargoRow = Record<string, string | undefined>;
