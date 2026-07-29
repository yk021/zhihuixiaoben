import type { Request } from "express";

export type RoleCode = "admin" | "regional_manager" | "resident_manager" | "school_admin" | "teacher" | "support";

export interface CurrentUser {
  id: number;
  name: string;
  mobile: string | null;
  role_code: RoleCode;
  org_name: string | null;
}

export interface AuthedRequest extends Request {
  currentUser?: CurrentUser;
}
