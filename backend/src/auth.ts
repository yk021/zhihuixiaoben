import type { NextFunction, Response } from "express";
import { queryOne } from "./db.js";
import type { AuthedRequest, CurrentUser } from "./types.js";

export function createToken(user: CurrentUser): string {
  const payload = {
    id: user.id,
    role_code: user.role_code,
    issued_at: Date.now()
  };
  return Buffer.from(JSON.stringify(payload)).toString("base64url");
}

function readToken(token: string): { id: number } | null {
  try {
    const payload = JSON.parse(Buffer.from(token, "base64url").toString("utf8"));
    return typeof payload.id === "number" ? payload : null;
  } catch {
    return null;
  }
}

export async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.header("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const payload = readToken(token);

  if (!payload) {
    res.status(401).json({ message: "未登录" });
    return;
  }

  const user = await queryOne<CurrentUser>(
    `SELECT id, name, mobile, role_code, org_name
     FROM users
     WHERE id = :id AND status = 'active'`,
    { id: payload.id }
  );

  if (!user) {
    res.status(401).json({ message: "用户不可用" });
    return;
  }

  req.currentUser = user;
  next();
}

export function getCurrentUser(req: AuthedRequest): CurrentUser {
  if (!req.currentUser) {
    throw new Error("Missing current user");
  }
  return req.currentUser;
}
