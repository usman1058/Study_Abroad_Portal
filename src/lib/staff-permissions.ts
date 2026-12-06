export const STAFF_SECTIONS = [
  { key: "students", label: "Platform students", actions: ["read", "create", "update", "delete"] },
  { key: "applications", label: "Platform applications", actions: ["read", "create", "update", "delete"] },
  { key: "documents", label: "Platform documents", actions: ["read", "update", "delete"] },
] as const;

export type StaffSection = (typeof STAFF_SECTIONS)[number]["key"];
export type StaffAction = "read" | "create" | "update" | "delete";
export type StaffPermission = `${StaffSection}:${StaffAction}`;

export const STAFF_PERMISSION_KEYS = STAFF_SECTIONS.flatMap(({ key, actions }) =>
  actions.map((action) => `${key}:${action}` as StaffPermission));

export function normalizeStaffPermissions(values: StaffPermission[]) {
  return STAFF_PERMISSION_KEYS.filter((key) => {
    if (values.includes(key)) return true;
    return key.endsWith(":read") && values.some((value) => value.startsWith(key.split(":")[0] + ":"));
  });
}

export function staffCan(permissions: string[], permission: StaffPermission) {
  return permissions.includes(permission) && permissions.includes(permission.split(":")[0] + ":read");
}
