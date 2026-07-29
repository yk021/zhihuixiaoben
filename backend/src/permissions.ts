import { queryOne } from "./db.js";
import type { CurrentUser } from "./types.js";

export function canAccessAllSchools(user: CurrentUser): boolean {
  return user.role_code === "admin";
}

export function canCreateOperationalRecord(user: CurrentUser): boolean {
  return ["admin", "regional_manager", "resident_manager"].includes(user.role_code);
}

export async function assertSchoolAccess(user: CurrentUser, schoolId: number) {
  if (canAccessAllSchools(user)) {
    return;
  }

  const relation = await queryOne<{ id: number }>(
    `SELECT id
     FROM user_school_relations
     WHERE user_id = :userId
       AND school_id = :schoolId
       AND status = 'active'
     LIMIT 1`,
    { userId: user.id, schoolId }
  );

  if (!relation) {
    const error = new Error("无学校访问权限");
    Object.assign(error, { statusCode: 403 });
    throw error;
  }
}
