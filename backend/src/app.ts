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
     LEFT JOIN daily_service_records sr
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
     LEFT JOIN daily_service_records sr
       ON sr.school_id = s.id
      AND sr.service_date >= DATE_FORMAT(CURRENT_DATE, '%Y-%m-01')
     LEFT JOIN tickets t ON t.school_id = s.id
     WHERE s.id = :schoolId
     GROUP BY s.id, resident.name, regional.name`,
    { schoolId }
  );

  res.json(school);
});

app.get("/api/schools/:id/daily-service-records", async (req: AuthedRequest, res) => {
  const user = getCurrentUser(req);
  const schoolId = Number(req.params.id);
  await assertSchoolAccess(user, schoolId);

  const items = await queryMany(
    `SELECT dsr.*, u.name AS creator_name
     FROM daily_service_records dsr
     JOIN users u ON u.id = dsr.creator_id
     WHERE dsr.school_id = :schoolId
     ORDER BY dsr.service_date DESC, dsr.id DESC
     LIMIT 50`,
    { schoolId }
  );

  res.json({ items });
});

app.post("/api/location/amap-regeo", async (req: AuthedRequest, res) => {
  const body = z.object({
    latitude: z.number(),
    longitude: z.number(),
    accuracy: z.number().nonnegative()
  }).parse(req.body);

  const result = await reverseGeocodeWithAmap(body.latitude, body.longitude, body.accuracy);
  res.json(result);
});

app.post("/api/daily-service-records", async (req: AuthedRequest, res) => {
  const user = getCurrentUser(req);
  if (!canCreateOperationalRecord(user)) {
    res.status(403).json({ message: "无创建每日服务记录权限" });
    return;
  }

  const body = dailyServiceInputSchema.parse(req.body);

  await assertSchoolAccess(user, body.school_id);
  if (body.location.provider !== "amap" || body.location.regeo_status !== "success") {
    res.status(400).json({ message: "请先完成高德地图实时地点解析" });
    return;
  }

  const [result] = await pool.execute(
    `INSERT INTO daily_service_records
       (school_id, service_date, arrival_time, departure_time,
        checkin_latitude, checkin_longitude, checkin_accuracy, checkin_provider,
        checkin_address_name, checkin_formatted_address, checkin_regeo_status, checkin_read_at,
        standard_items_json, teacher_support_count, ticket_follow_count, summary, issues, creator_id)
     VALUES
       (:school_id, :service_date, :arrival_time, :departure_time,
        :checkin_latitude, :checkin_longitude, :checkin_accuracy, :checkin_provider,
        :checkin_address_name, :checkin_formatted_address, :checkin_regeo_status, :checkin_read_at,
        :standard_items_json, :teacher_support_count, :ticket_follow_count, :summary, :issues, :creator_id)`,
    dbParams({
      school_id: body.school_id,
      service_date: body.service_date,
      arrival_time: body.arrival_time,
      departure_time: body.departure_time,
      checkin_latitude: body.location.latitude,
      checkin_longitude: body.location.longitude,
      checkin_accuracy: body.location.accuracy,
      checkin_provider: body.location.provider,
      checkin_address_name: body.location.address_name,
      checkin_formatted_address: body.location.formatted_address,
      checkin_regeo_status: body.location.regeo_status,
      checkin_read_at: body.location.read_at,
      standard_items_json: JSON.stringify(body.standard_items),
      teacher_support_count: body.teacher_support_count,
      ticket_follow_count: body.ticket_follow_count,
      summary: body.summary,
      issues: body.issues,
      creator_id: user.id
    })
  );

  res.status(201).json({ id: insertId(result), status: "submitted" });
});

app.post("/api/daily-service-records/:id/photos", async (req: AuthedRequest, res) => {
  const user = getCurrentUser(req);
  const recordId = Number(req.params.id);
  const body = z.object({
    photo_type: z.string().default("equipment_inspection"),
    file_url: z.string().min(1),
    file_name: z.string().optional()
  }).parse(req.body);

  const record = await queryOne<{ school_id: number }>(
    `SELECT school_id FROM daily_service_records WHERE id = :recordId`,
    { recordId }
  );
  if (!record) {
    res.status(404).json({ message: "每日服务记录不存在" });
    return;
  }
  await assertSchoolAccess(user, record.school_id);

  const [result] = await pool.execute(
    `INSERT INTO service_record_photos
       (daily_service_record_id, photo_type, file_url, file_name, uploader_id)
     VALUES
       (:recordId, :photo_type, :file_url, :file_name, :uploader_id)`,
    dbParams({ recordId, ...body, file_name: body.file_name ?? null, uploader_id: user.id })
  );

  res.status(201).json({ id: insertId(result) });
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
    dbParams({ ...body, remark: body.remark ?? null, creator_id: user.id })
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
    dbParams(ticketParams({ ticket_no: ticketNo, ...body }))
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
      sender_name: body.sender_name ?? null,
      sender_role: body.sender_role ?? null,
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
      dbParams(ticketParams({ ticket_no: ticketNo, source_ref: String(draftId), ...body }))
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
       VALUES (:ticketId, :userId, :userName, 'create', 'pending', '由消息草稿确认生成工单')`,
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

app.get("/api/reports", async (req: AuthedRequest, res) => {
  const user = getCurrentUser(req);
  const schoolId = req.query.school_id ? Number(req.query.school_id) : null;
  if (schoolId) {
    await assertSchoolAccess(user, schoolId);
  }

  const whereSchool = schoolId ? "AND r.school_id = :schoolId" : "";
  const accessJoin = canAccessAllSchools(user) || schoolId
    ? ""
    : `JOIN user_school_relations usr
         ON usr.school_id = r.school_id
        AND usr.user_id = :userId
        AND usr.status = 'active'`;

  const items = await queryMany(
    `SELECT r.*, s.name AS school_name, creator.name AS creator_name, reviewer.name AS reviewer_name
     FROM reports r
     JOIN schools s ON s.id = r.school_id
     ${accessJoin}
     JOIN users creator ON creator.id = r.creator_id
     LEFT JOIN users reviewer ON reviewer.id = r.reviewer_id
     WHERE 1 = 1 ${whereSchool}
     ORDER BY r.period_start DESC, r.id DESC
     LIMIT 50`,
    { userId: user.id, schoolId }
  );

  res.json({ items });
});

app.post("/api/reports", async (req: AuthedRequest, res) => {
  const user = getCurrentUser(req);
  if (!canCreateOperationalRecord(user)) {
    res.status(403).json({ message: "无创建报告权限" });
    return;
  }

  const body = reportInputSchema.parse(req.body);
  await assertSchoolAccess(user, body.school_id);

  const [result] = await pool.execute(
    `INSERT INTO reports
       (school_id, report_type, period_label, period_start, period_end, title,
        content_json, source_json, summary, creator_id)
     VALUES
       (:school_id, :report_type, :period_label, :period_start, :period_end, :title,
        :content_json, :source_json, :summary, :creator_id)`,
    dbParams({
      ...body,
      period_label: body.period_label ?? null,
      content_json: JSON.stringify(body.content || {}),
      source_json: JSON.stringify(body.sources || {}),
      summary: body.summary ?? null,
      creator_id: user.id
    })
  );

  const reportId = insertId(result);
  await pool.execute(
    `INSERT INTO report_logs (report_id, operator_id, action, content)
     VALUES (:reportId, :userId, 'create', '创建每周服务报告草稿')`,
    dbParams({ reportId, userId: user.id })
  );

  res.status(201).json({ id: reportId, status: "draft" });
});

app.patch("/api/reports/:id/status", async (req: AuthedRequest, res) => {
  const user = getCurrentUser(req);
  const reportId = Number(req.params.id);
  const body = z.object({
    status: z.enum(["draft", "pending_review", "rejected", "published", "archived"]),
    review_comment: z.string().optional()
  }).parse(req.body);

  const report = await queryOne<{ school_id: number }>(
    `SELECT school_id FROM reports WHERE id = :reportId`,
    { reportId }
  );
  if (!report) {
    res.status(404).json({ message: "报告不存在" });
    return;
  }
  await assertSchoolAccess(user, report.school_id);
  if (["published", "rejected"].includes(body.status) && !["admin", "regional_manager"].includes(user.role_code)) {
    res.status(403).json({ message: "只有区域经理或系统管理员可以审核报告" });
    return;
  }

  await pool.execute(
    `UPDATE reports
     SET status = :status,
         reviewer_id = CASE WHEN :reviewerId IS NULL THEN reviewer_id ELSE :reviewerId END,
         review_comment = :review_comment,
         reviewed_at = CASE WHEN :status IN ('published', 'rejected') THEN NOW() ELSE reviewed_at END,
         published_at = CASE WHEN :status = 'published' THEN NOW() ELSE published_at END
     WHERE id = :reportId`,
    dbParams({
      status: body.status,
      reviewerId: ["published", "rejected"].includes(body.status) ? user.id : null,
      review_comment: body.review_comment,
      reportId
    })
  );
  await pool.execute(
    `INSERT INTO report_logs (report_id, operator_id, action, content)
     VALUES (:reportId, :userId, :action, :content)`,
    dbParams({ reportId, userId: user.id, action: body.status, content: body.review_comment || "" })
  );

  res.json({ id: reportId, status: body.status });
});

app.get("/api/knowledge", async (_req: AuthedRequest, res) => {
  const items = await queryMany(
    `SELECT id, category, title, summary, tags_json, source_type, status, version_no, view_count, published_at, updated_at
     FROM knowledge_items
     WHERE status = 'published'
     ORDER BY updated_at DESC, id DESC
     LIMIT 50`
  );
  res.json({ items });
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

const locationSchema = z.object({
  provider: z.literal("amap"),
  address_name: z.string().min(1),
  formatted_address: z.string().min(1),
  latitude: z.number(),
  longitude: z.number(),
  accuracy: z.number().nonnegative(),
  regeo_status: z.literal("success"),
  read_at: z.string().min(1)
});

const dailyServiceInputSchema = z.object({
  school_id: z.number(),
  service_date: z.string(),
  arrival_time: z.string(),
  departure_time: z.string(),
  location: locationSchema,
  standard_items: z.array(z.string()).min(1),
  teacher_support_count: z.number().int().nonnegative().default(0),
  ticket_follow_count: z.number().int().nonnegative().default(0),
  summary: z.string().optional(),
  issues: z.string().optional()
});

const reportInputSchema = z.object({
  school_id: z.number(),
  report_type: z.string().default("weekly"),
  period_label: z.string().optional(),
  period_start: z.string(),
  period_end: z.string(),
  title: z.string().min(1),
  content: z.record(z.unknown()).optional(),
  sources: z.record(z.unknown()).optional(),
  summary: z.string().optional()
});

function roleName(roleCode: string): string {
  const names: Record<string, string> = {
    admin: "系统管理员",
    regional_manager: "区域经理",
    resident_manager: "驻校服务人员",
    school_admin: "校方管理者",
    teacher: "学校教师",
    support: "技术/教研支持"
  };
  return names[roleCode] || roleCode;
}

function permissionsFor(roleCode: string): string[] {
  if (roleCode === "admin") {
    return ["school:view_all", "daily_service_record:create", "delivery:create", "ticket:create", "ticket:process", "report:review"];
  }
  if (roleCode === "regional_manager") {
    return ["school:view_region", "daily_service_record:create", "delivery:create", "ticket:create", "ticket:process", "report:review"];
  }
  if (roleCode === "resident_manager") {
    return ["school:view", "daily_service_record:create", "delivery:create", "ticket:create", "ticket:process", "report:create"];
  }
  return ["school:view"];
}

async function reverseGeocodeWithAmap(latitude: number, longitude: number, accuracy: number) {
  const readAt = new Date().toISOString().slice(0, 19).replace("T", " ");
  const key = process.env.AMAP_WEB_SERVICE_KEY;
  if (!key) {
    return {
      provider: "amap",
      address_name: "高德逆解析模拟位置",
      formatted_address: `高德地图逆解析模拟地址，经纬度 ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`,
      latitude,
      longitude,
      accuracy,
      regeo_status: "success",
      read_at: readAt
    };
  }

  const url = new URL("https://restapi.amap.com/v3/geocode/regeo");
  url.searchParams.set("key", key);
  url.searchParams.set("location", `${longitude},${latitude}`);
  url.searchParams.set("extensions", "base");
  url.searchParams.set("radius", String(Math.max(100, Math.ceil(accuracy))));
  url.searchParams.set("output", "json");

  const response = await fetch(url);
  const data = await response.json() as {
    status?: string;
    info?: string;
    regeocode?: {
      formatted_address?: string;
      addressComponent?: {
        township?: string;
        streetNumber?: { street?: string; number?: string };
      };
    };
  };

  if (data.status !== "1" || !data.regeocode?.formatted_address) {
    const error = new Error(`高德地图逆解析失败：${data.info || "unknown"}`);
    Object.assign(error, { statusCode: 502 });
    throw error;
  }

  const street = data.regeocode.addressComponent?.streetNumber?.street || "";
  const number = data.regeocode.addressComponent?.streetNumber?.number || "";
  const township = data.regeocode.addressComponent?.township || "";
  return {
    provider: "amap",
    address_name: `${street}${number}` || township || data.regeocode.formatted_address,
    formatted_address: data.regeocode.formatted_address,
    latitude,
    longitude,
    accuracy,
    regeo_status: "success",
    read_at: readAt
  };
}

function createTicketNo(): string {
  const now = new Date();
  const date = now.toISOString().slice(0, 10).replace(/-/g, "");
  const suffix = String(now.getTime()).slice(-6);
  return `TK${date}${suffix}`;
}

function ticketParams(params: Record<string, unknown>) {
  return {
    ticket_no: params.ticket_no,
    source_ref: params.source_ref ?? null,
    school_id: params.school_id,
    title: params.title,
    ticket_type: params.ticket_type,
    source_type: params.source_type,
    priority: params.priority,
    description: params.description ?? null,
    impact_scope: params.impact_scope ?? null,
    submitter_name: params.submitter_name ?? null,
    assignee_id: params.assignee_id ?? null
  };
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
