import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import { z } from "zod";
import { createToken, getCurrentUser, requireAuth } from "./auth.js";
import { dbParams, pool, queryMany, queryOne } from "./db.js";
import { assertSchoolAccess, canAccessAllSchools, canCreateOperationalRecord } from "./permissions.js";
import type { AuthedRequest, CurrentUser } from "./types.js";

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "zhihuixiaoben-backend" });
});

app.post("/api/auth/wechat-login", async (req, res) => {
  const body = z.object({
    code: z.string().optional(),
    mobile: z.string().optional()
  }).parse(req.body);

  const mobile = body.mobile || "18800000002";
  const user = await queryOne<CurrentUser>(
    `SELECT id, name, mobile, role_code, org_name
     FROM users
     WHERE mobile = :mobile AND status = 'active'`,
    { mobile }
  );

  if (!user) {
    res.status(202).json({ status: "pending_review", message: "账号待开通或手机号未匹配" });
    return;
  }

  res.json({
    token: createToken(user),
    user: {
      id: user.id,
      name: user.name,
      role_code: user.role_code,
      role_name: roleName(user.role_code)
    }
  });
});

app.use("/api", requireAuth);

app.get("/api/me", (req: AuthedRequest, res) => {
  const user = getCurrentUser(req);
  res.json({
    id: user.id,
    name: user.name,
    role_code: user.role_code,
    role_name: roleName(user.role_code),
    org_name: user.org_name,
    permissions: permissionsFor(user.role_code)
  });
});

app.get("/api/my-schools", async (req: AuthedRequest, res) => {
  const user = getCurrentUser(req);
  const where = canAccessAllSchools(user)
    ? ""
    : `JOIN user_school_relations usr
         ON usr.school_id = s.id
        AND usr.user_id = :userId
        AND usr.status = 'active'`;

  const items = await queryMany(
    `SELECT
       s.id,
       s.name,
       s.project_stage,
       s.health_level,
       u.name AS resident_manager_name,
       COUNT(DISTINCT sr.id) AS service_count_this_month,
       COUNT(DISTINCT CASE WHEN t.status NOT IN ('closed', 'canceled') THEN t.id END) AS open_ticket_count
     FROM schools s
     ${where}
     LEFT JOIN users u ON u.id = s.resident_manager_id
     LEFT JOIN service_records sr
       ON sr.school_id = s.id
      AND sr.service_date >= DATE_FORMAT(CURRENT_DATE, '%Y-%m-01')
     LEFT JOIN tickets t ON t.school_id = s.id
     WHERE s.status = 'active'
     GROUP BY s.id, s.name, s.project_stage, s.health_level, u.name
     ORDER BY FIELD(s.health_level, 'red', 'yellow', 'green'), s.id`,
    { userId: user.id }
  );

  res.json({ items });
});

app.get("/api/schools/:id", async (req: AuthedRequest, res) => {
  const user = getCurrentUser(req);
  const schoolId = Number(req.params.id);
  await assertSchoolAccess(user, schoolId);

  const school = await queryOne(
    `SELECT
       s.*,
       resident.name AS resident_manager_name,
       regional.name AS regional_manager_name,
       COUNT(DISTINCT sr.id) AS service_count_this_month,
       COUNT(DISTINCT CASE WHEN t.status NOT IN ('closed', 'canceled') THEN t.id END) AS open_ticket_count,
       COUNT(DISTINCT CASE WHEN t.sla_status = 'overdue' THEN t.id END) AS overdue_ticket_count
     FROM schools s
     LEFT JOIN users resident ON resident.id = s.resident_manager_id
     LEFT JOIN users regional ON regional.id = s.regional_manager_id
     LEFT JOIN service_records sr
       ON sr.school_id = s.id
      AND sr.service_date >= DATE_FORMAT(CURRENT_DATE, '%Y-%m-01')
     LEFT JOIN tickets t ON t.school_id = s.id
     WHERE s.id = :schoolId
     GROUP BY s.id, resident.name, regional.name`,
    { schoolId }
  );

  res.json(school);
});

app.get("/api/schools/:id/service-records", async (req: AuthedRequest, res) => {
  const user = getCurrentUser(req);
  const schoolId = Number(req.params.id);
  await assertSchoolAccess(user, schoolId);

  const items = await queryMany(
    `SELECT sr.*, u.name AS creator_name
     FROM service_records sr
     JOIN users u ON u.id = sr.creator_id
     WHERE sr.school_id = :schoolId
     ORDER BY sr.service_date DESC, sr.id DESC
     LIMIT 50`,
    { schoolId }
  );

  res.json({ items });
});

app.post("/api/service-records", async (req: AuthedRequest, res) => {
  const user = getCurrentUser(req);
  if (!canCreateOperationalRecord(user)) {
    res.status(403).json({ message: "无创建服务记录权限" });
    return;
  }

  const body = z.object({
    school_id: z.number(),
    record_type: z.string(),
    service_target: z.string().optional(),
    title: z.string().optional(),
    content: z.string().min(1),
    result: z.string().optional(),
    next_action: z.string().optional(),
    service_date: z.string()
  }).parse(req.body);

  await assertSchoolAccess(user, body.school_id);
  const [result] = await pool.execute(
    `INSERT INTO service_records
       (school_id, record_type, service_target, title, content, result, next_action, service_date, creator_id)
     VALUES
       (:school_id, :record_type, :service_target, :title, :content, :result, :next_action, :service_date, :creator_id)`,
    dbParams({ ...body, creator_id: user.id })
  );

  res.status(201).json({ id: insertId(result), status: "submitted" });
});

app.get("/api/schools/:id/delivery-records", async (req: AuthedRequest, res) => {
  const user = getCurrentUser(req);
  const schoolId = Number(req.params.id);
  await assertSchoolAccess(user, schoolId);

  const items = await queryMany(
    `SELECT dr.*, s.name AS school_name, u.name AS creator_name
     FROM delivery_records dr
     JOIN schools s ON s.id = dr.school_id
     JOIN users u ON u.id = dr.creator_id
     WHERE dr.school_id = :schoolId
     ORDER BY dr.delivery_date DESC, dr.id DESC
     LIMIT 50`,
    { schoolId }
  );

  const summary = await queryOne<{ record_count: number; total_sets: number; total_pages: number }>(
    `SELECT
       COUNT(*) AS record_count,
       COALESCE(SUM(student_count), 0) AS total_sets,
       COALESCE(SUM(total_pages), 0) AS total_pages
     FROM delivery_records
     WHERE school_id = :schoolId`,
    { schoolId }
  );

  res.json({ items, summary });
});

app.post("/api/delivery-records", async (req: AuthedRequest, res) => {
  const user = getCurrentUser(req);
  if (!canCreateOperationalRecord(user)) {
    res.status(403).json({ message: "无创建配送记录权限" });
    return;
  }

  const body = z.object({
    school_id: z.number(),
    delivery_date: z.string(),
    grade: z.string().min(1),
    subject: z.string().min(1),
    material_type: z.enum(["学案", "作业", "试卷", "其他"]),
    paper_type: z.enum(["16K", "8K"]),
    content: z.string().min(1),
    pages_per_set: z.number().int().positive(),
    student_count: z.number().int().positive(),
    remark: z.string().optional()
  }).parse(req.body);

  await assertSchoolAccess(user, body.school_id);
  const [result] = await pool.execute(
    `INSERT INTO delivery_records
       (school_id, delivery_date, grade, subject, material_type, paper_type, content, pages_per_set, student_count, creator_id, remark)
     VALUES
       (:school_id, :delivery_date, :grade, :subject, :material_type, :paper_type, :content, :pages_per_set, :student_count, :creator_id, :remark)`,
    dbParams({ ...body, creator_id: user.id })
  );

  res.status(201).json({
    id: insertId(result),
    status: "submitted",
    total_pages: body.pages_per_set * body.student_count
  });
});

app.get("/api/schools/:id/tickets", async (req: AuthedRequest, res) => {
  const user = getCurrentUser(req);
  const schoolId = Number(req.params.id);
  await assertSchoolAccess(user, schoolId);

  const items = await queryMany(
    `SELECT *
     FROM tickets
     WHERE school_id = :schoolId
     ORDER BY FIELD(sla_status, 'overdue', 'warning', 'normal'), created_at DESC
     LIMIT 50`,
    { schoolId }
  );

  res.json({ items });
});

app.post("/api/tickets", async (req: AuthedRequest, res) => {
  const user = getCurrentUser(req);
  const body = ticketInputSchema.parse(req.body);
  await assertSchoolAccess(user, body.school_id);

  const ticketNo = createTicketNo();
  const [result] = await pool.execute(
    `INSERT INTO tickets
       (ticket_no, school_id, title, ticket_type, source_type, priority, description, impact_scope, submitter_name, assignee_id)
     VALUES
       (:ticket_no, :school_id, :title, :ticket_type, :source_type, :priority, :description, :impact_scope, :submitter_name, :assignee_id)`,
    dbParams({ ticket_no: ticketNo, ...body })
  );

  res.status(201).json({ id: insertId(result), ticket_no: ticketNo, status: "pending" });
});

app.post("/api/ticket-drafts/from-message", async (req: AuthedRequest, res) => {
  const user = getCurrentUser(req);
  const body = z.object({
    school_id: z.number(),
    source_type: z.string().default("copy_text"),
    raw_message: z.string().min(1),
    sender_name: z.string().optional(),
    sender_role: z.string().optional(),
    message_time: z.string().optional()
  }).parse(req.body);

  await assertSchoolAccess(user, body.school_id);
  const parsed = parseTicketDraft(body.raw_message);
  const [result] = await pool.execute(
    `INSERT INTO ticket_drafts
       (school_id, source_type, raw_message, sender_name, sender_role, message_time,
        parsed_title, parsed_ticket_type, parsed_priority, parsed_description, parsed_impact_scope, confidence, creator_id)
     VALUES
       (:school_id, :source_type, :raw_message, :sender_name, :sender_role, :message_time,
        :parsed_title, :parsed_ticket_type, :parsed_priority, :parsed_description, :parsed_impact_scope, :confidence, :creator_id)`,
    dbParams({
      ...body,
      message_time: body.message_time || null,
      ...parsed,
      creator_id: user.id
    })
  );

  res.status(201).json({ id: insertId(result), status: "pending_confirm", parsed });
});

app.post("/api/ticket-drafts/:id/confirm", async (req: AuthedRequest, res) => {
  const user = getCurrentUser(req);
  const draftId = Number(req.params.id);
  const body = ticketInputSchema.parse(req.body);
  await assertSchoolAccess(user, body.school_id);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const ticketNo = createTicketNo();
    const [ticketResult] = await conn.execute(
      `INSERT INTO tickets
         (ticket_no, school_id, title, ticket_type, source_type, source_ref, priority, description, impact_scope, submitter_name, assignee_id)
       VALUES
         (:ticket_no, :school_id, :title, :ticket_type, 'copy_text', :source_ref, :priority, :description, :impact_scope, :submitter_name, :assignee_id)`,
      dbParams({ ticket_no: ticketNo, source_ref: String(draftId), ...body })
    );
    const ticketId = insertId(ticketResult);

    await conn.execute(
      `UPDATE ticket_drafts
       SET status = 'confirmed', confirmed_ticket_id = :ticketId, confirmed_by = :userId, confirmed_at = NOW()
       WHERE id = :draftId`,
      dbParams({ ticketId, userId: user.id, draftId })
    );
    await conn.execute(
      `INSERT INTO ticket_logs (ticket_id, operator_id, operator_name, action, to_status, content)
       VALUES (:ticketId, :userId, :userName, 'create', 'pending', '由群消息草稿确认生成工单')`,
      dbParams({ ticketId, userId: user.id, userName: user.name })
    );

    await conn.commit();
    res.status(201).json({ draft_id: draftId, ticket_id: ticketId, ticket_no: ticketNo, status: "pending" });
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
});

app.get("/api/tickets/:id", async (req: AuthedRequest, res) => {
  const user = getCurrentUser(req);
  const ticketId = Number(req.params.id);
  const ticket = await queryOne<{ id: number; school_id: number } & Record<string, unknown>>(
    `SELECT * FROM tickets WHERE id = :ticketId`,
    { ticketId }
  );
  if (!ticket) {
    res.status(404).json({ message: "工单不存在" });
    return;
  }
  await assertSchoolAccess(user, Number(ticket.school_id));
  const logs = await queryMany(
    `SELECT * FROM ticket_logs WHERE ticket_id = :ticketId ORDER BY created_at ASC`,
    { ticketId }
  );
  res.json({ ...ticket, logs });
});

app.post("/api/tickets/:id/logs", async (req: AuthedRequest, res) => {
  const user = getCurrentUser(req);
  const ticketId = Number(req.params.id);
  const body = z.object({
    action: z.string().default("update"),
    content: z.string().min(1)
  }).parse(req.body);

  const ticket = await queryOne<{ school_id: number }>(`SELECT school_id FROM tickets WHERE id = :ticketId`, { ticketId });
  if (!ticket) {
    res.status(404).json({ message: "工单不存在" });
    return;
  }
  await assertSchoolAccess(user, ticket.school_id);

  const [result] = await pool.execute(
    `INSERT INTO ticket_logs (ticket_id, operator_id, operator_name, action, content)
     VALUES (:ticketId, :userId, :userName, :action, :content)`,
    dbParams({ ticketId, userId: user.id, userName: user.name, ...body })
  );
  res.status(201).json({ id: insertId(result) });
});

app.patch("/api/tickets/:id/status", async (req: AuthedRequest, res) => {
  const user = getCurrentUser(req);
  const ticketId = Number(req.params.id);
  const body = z.object({
    status: z.enum(["pending", "processing", "verifying", "resolved", "closed", "escalated", "canceled"]),
    content: z.string().optional()
  }).parse(req.body);

  const ticket = await queryOne<{ school_id: number; status: string }>(
    `SELECT school_id, status FROM tickets WHERE id = :ticketId`,
    { ticketId }
  );
  if (!ticket) {
    res.status(404).json({ message: "工单不存在" });
    return;
  }
  await assertSchoolAccess(user, ticket.school_id);

  await pool.execute(
    `UPDATE tickets
     SET status = :status,
         resolved_at = CASE WHEN :status = 'resolved' THEN NOW() ELSE resolved_at END,
         closed_at = CASE WHEN :status = 'closed' THEN NOW() ELSE closed_at END
     WHERE id = :ticketId`,
    dbParams({ status: body.status, ticketId })
  );
  await pool.execute(
    `INSERT INTO ticket_logs (ticket_id, operator_id, operator_name, action, from_status, to_status, content)
     VALUES (:ticketId, :userId, :userName, 'status_change', :fromStatus, :toStatus, :content)`,
    dbParams({
      ticketId,
      userId: user.id,
      userName: user.name,
      fromStatus: ticket.status,
      toStatus: body.status,
      content: body.content || ""
    })
  );

  res.json({ id: ticketId, status: body.status });
});

app.get("/api/regional/overview", async (req: AuthedRequest, res) => {
  const user = getCurrentUser(req);
  if (!["admin", "regional_manager"].includes(user.role_code)) {
    res.status(403).json({ message: "无区域看板权限" });
    return;
  }

  const schools = await queryMany(
    `SELECT id, name, health_level, project_stage
     FROM schools
     WHERE status = 'active'
     ORDER BY FIELD(health_level, 'red', 'yellow', 'green'), id`
  );
  const summary = await queryOne(
    `SELECT
       COUNT(*) AS school_count,
       SUM(health_level = 'yellow') AS yellow_school_count,
       SUM(health_level = 'red') AS red_school_count
     FROM schools
     WHERE status = 'active'`
  );

  res.json({ summary, schools });
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof z.ZodError) {
    res.status(400).json({ message: "参数错误", issues: err.issues });
    return;
  }
  const statusCode = typeof err === "object" && err && "statusCode" in err ? Number(err.statusCode) : 500;
  const message = err instanceof Error ? err.message : "服务异常";
  res.status(statusCode || 500).json({ message });
});

const ticketInputSchema = z.object({
  school_id: z.number(),
  title: z.string().min(1),
  ticket_type: z.string().default("platform"),
  source_type: z.string().default("manual"),
  priority: z.enum(["P1", "P2", "P3", "P4"]).default("P3"),
  description: z.string().optional(),
  impact_scope: z.string().optional(),
  submitter_name: z.string().optional(),
  assignee_id: z.number().optional()
});

function roleName(roleCode: string): string {
  const names: Record<string, string> = {
    admin: "系统管理员",
    regional_manager: "区域项目经理",
    resident_manager: "驻校服务人员",
    school_admin: "校方管理者",
    teacher: "学校教师",
    support: "技术/教研支持"
  };
  return names[roleCode] || roleCode;
}

function permissionsFor(roleCode: string): string[] {
  if (roleCode === "admin") {
    return ["school:view_all", "service_record:create", "delivery:create", "ticket:create", "ticket:process"];
  }
  if (roleCode === "regional_manager") {
    return ["school:view_region", "service_record:create", "delivery:create", "ticket:create", "ticket:process"];
  }
  if (roleCode === "resident_manager") {
    return ["school:view", "service_record:create", "delivery:create", "ticket:create", "ticket:process"];
  }
  return ["school:view"];
}

function createTicketNo(): string {
  const now = new Date();
  const date = now.toISOString().slice(0, 10).replace(/-/g, "");
  const suffix = String(now.getTime()).slice(-6);
  return `TK${date}${suffix}`;
}

function parseTicketDraft(message: string) {
  const priority = /全校|无法使用|宕机|紧急|严重|打不开/.test(message)
    ? "P1"
    : /影响|失败|异常|不能|识别/.test(message)
      ? "P2"
      : /慢|卡|延迟|咨询/.test(message)
        ? "P3"
        : "P4";
  const ticketType = /扫描|识别|答题卡/.test(message)
    ? "hardware"
    : /账号|权限|登录/.test(message)
      ? "account"
      : /报告|加载|讲评/.test(message)
        ? "platform"
        : "other";
  const title = message.replace(/\s+/g, " ").slice(0, 30) || "待补充工单标题";

  return {
    parsed_title: title,
    parsed_ticket_type: ticketType,
    parsed_priority: priority,
    parsed_description: message,
    parsed_impact_scope: priority === "P1" ? "all_school" : "grade",
    confidence: priority === "P4" ? 72 : 86
  };
}

function insertId(result: unknown): number {
  return Number((result as { insertId?: number }).insertId || 0);
}

export default app;
