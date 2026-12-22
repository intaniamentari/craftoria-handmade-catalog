export type Role = "admin" | "user" | "demo";

/**
 * The role from the login token's app_metadata, which only the server can set (see the user_roles migration).
 * Never use user_metadata: users can change that themselves. No role means "user".
 */
export function roleOf(claims: { app_metadata?: Record<string, unknown> } | null | undefined): Role {
  const role = claims?.app_metadata?.role;
  return role === "admin" || role === "demo" ? role : "user";
}
