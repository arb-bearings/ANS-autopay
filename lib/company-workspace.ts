import type { AppDatabase, User } from "@/lib/types";
import { slugify } from "@/lib/utils";

// ─── Supported Company Workspace (Single Workspace: ANS PETRO PVT LTD) ─────────

export const SUPPORTED_COMPANIES = [
  {
    code: "ANS",
    slug: "ans-petro",
    label: "ANS PETRO PVT LTD",
    fullName: "ANS PETRO PVT LTD",
    dbEnvVar: "MONGODB_DB",
    defaultDbName: "ANS"
  }
] as const;

export type CompanyCode = (typeof SUPPORTED_COMPANIES)[number]["code"];

/** Cookie name used to track the active workspace */
export const ACTIVE_COMPANY_COOKIE = "apr_active_company";

/**
 * Return the canonical full company name used in message templates and UI.
 */
export function resolveCompanyFullName(_companyCode?: string): string {
  return SUPPORTED_COMPANIES[0].fullName;
}

/**
 * Normalize any company identifier to the single supported ANS workspace code.
 */
export function normalizeCompanyCode(_value?: string): CompanyCode {
  return "ANS";
}

// ─── Workspace Context ─────────────────────────────────────────────────────────

export function getCompanyWorkspaceId(companyName: string) {
  const slug = slugify(companyName || "");
  return `company:${slug || "ans-petro"}`;
}

export function getCompanyUsers(database: AppDatabase, _companyName: string) {
  return [...database.users];
}

export function getCompanyWorkspaceContext(database: AppDatabase, companyName: string) {
  const workspaceId = getCompanyWorkspaceId(companyName || SUPPORTED_COMPANIES[0].fullName);
  const companyUsers = getCompanyUsers(database, companyName).sort((left, right) =>
    left.createdAt.localeCompare(right.createdAt)
  );
  const adminUser =
    companyUsers.find((entry) => entry.role === "super_admin") ||
    companyUsers.find((entry) => entry.role === "admin") ||
    companyUsers[0] ||
    null;

  const commonAliases = [
    "company:ans-petro",
    "company:ans-petro-pvt-ltd",
    "company:ans-bearings",
    "company:ans-bearings-private-limited",
    "company:ans-bearing-pvt-limited"
  ];

  const sharedOwnerIds = new Set<string>([
    workspaceId,
    ...commonAliases,
    ...companyUsers.map((entry) => entry.id)
  ]);
  const configOwnerId = adminUser?.id || workspaceId;

  return {
    workspaceId,
    companyUsers,
    adminUser,
    configOwnerId,
    sharedOwnerIds
  };
}

export function isSharedCompanyRecord(ownerId: string, sharedOwnerIds: Set<string>) {
  return sharedOwnerIds.has(ownerId);
}

export function filterSharedCompanyRecords<T extends { ownerId: string }>(
  entries: T[],
  sharedOwnerIds: Set<string>
) {
  return entries.filter((entry) => isSharedCompanyRecord(entry.ownerId, sharedOwnerIds));
}

export function getCompanyWorkspaceContextForUser(database: AppDatabase, user: Pick<User, "companyName">) {
  return getCompanyWorkspaceContext(database, user.companyName);
}
