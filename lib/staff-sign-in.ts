export const STAFF_LINK_COOKIE = "scraperite_staff_link";
export const STAFF_LINK_SECONDS = 300;

export function validStaffToken(token: unknown): token is string {
  return typeof token === "string" && /^[a-zA-Z0-9_-]{32,160}$/.test(token);
}
