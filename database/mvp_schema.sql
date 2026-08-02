-- 校本运营服务小程序 MVP 核心表
-- Database: MySQL 8.x
-- Charset: utf8mb4
--
-- 覆盖第一版闭环：
-- 用户/学校权限 -> 每日标准化服务记录 -> 设备巡检照片 -> 资料配送
-- -> 消息转工单 -> 工单闭环 -> 每周服务报告 -> 知识库沉淀

SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS zhihuixiaoben
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE zhihuixiaoben;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT COMMENT '用户ID',
  openid VARCHAR(64) UNIQUE COMMENT '微信小程序 openid',
  unionid VARCHAR(64) COMMENT '微信 unionid',
  name VARCHAR(64) NOT NULL COMMENT '姓名',
  mobile VARCHAR(32) UNIQUE COMMENT '手机号',
  avatar_url VARCHAR(512) COMMENT '头像地址',
  role_code VARCHAR(32) NOT NULL COMMENT '主角色：admin/regional_manager/resident_manager/school_admin/teacher',
  org_name VARCHAR(128) COMMENT '所属组织或区域',
  status VARCHAR(20) NOT NULL DEFAULT 'active' COMMENT '状态：pending/active/disabled',
  last_login_at DATETIME COMMENT '最近登录时间',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  INDEX idx_users_role_status (role_code, status),
  INDEX idx_users_mobile (mobile)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户账号表';

CREATE TABLE IF NOT EXISTS schools (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT COMMENT '学校ID',
  name VARCHAR(128) NOT NULL COMMENT '学校名称',
  province VARCHAR(64) DEFAULT '河南省' COMMENT '省份',
  city VARCHAR(64) COMMENT '城市',
  district VARCHAR(64) COMMENT '区县',
  school_stage VARCHAR(32) COMMENT '学段：junior/senior/complete',
  student_count INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '学生数',
  teacher_count INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '教师数',
  class_count INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '班级数',
  project_stage VARCHAR(32) NOT NULL DEFAULT 'delivery' COMMENT '项目阶段：delivery/growth/mature',
  health_level VARCHAR(20) NOT NULL DEFAULT 'green' COMMENT '健康度：green/yellow/red',
  service_start_date DATE COMMENT '服务开始日期',
  resident_manager_id BIGINT UNSIGNED COMMENT '驻校服务人员用户ID',
  regional_manager_id BIGINT UNSIGNED COMMENT '区域经理用户ID',
  primary_contact_name VARCHAR(64) COMMENT '校方主联系人',
  primary_contact_mobile VARCHAR(32) COMMENT '校方主联系人手机号',
  status VARCHAR(20) NOT NULL DEFAULT 'active' COMMENT '状态：active/inactive',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  UNIQUE KEY uk_schools_name (name),
  INDEX idx_schools_project_stage (project_stage),
  INDEX idx_schools_health_level (health_level),
  INDEX idx_schools_resident_manager (resident_manager_id),
  INDEX idx_schools_regional_manager (regional_manager_id),
  CONSTRAINT fk_schools_resident_manager
    FOREIGN KEY (resident_manager_id) REFERENCES users(id)
    ON DELETE SET NULL,
  CONSTRAINT fk_schools_regional_manager
    FOREIGN KEY (regional_manager_id) REFERENCES users(id)
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='学校档案表';

CREATE TABLE IF NOT EXISTS user_school_relations (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT COMMENT '关系ID',
  user_id BIGINT UNSIGNED NOT NULL COMMENT '用户ID',
  school_id BIGINT UNSIGNED NOT NULL COMMENT '学校ID',
  relation_type VARCHAR(32) NOT NULL COMMENT '关系类型：resident/regional/school_admin/teacher/viewer',
  status VARCHAR(20) NOT NULL DEFAULT 'active' COMMENT '状态：active/inactive',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  UNIQUE KEY uk_user_school_relation (user_id, school_id, relation_type),
  INDEX idx_usr_user_status (user_id, status),
  INDEX idx_usr_school_relation (school_id, relation_type),
  CONSTRAINT fk_usr_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_usr_school
    FOREIGN KEY (school_id) REFERENCES schools(id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户学校关系表';

CREATE TABLE IF NOT EXISTS daily_service_records (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT COMMENT '每日服务记录ID',
  school_id BIGINT UNSIGNED NOT NULL COMMENT '学校ID',
  service_date DATE NOT NULL COMMENT '服务日期',
  arrival_time TIME NOT NULL COMMENT '到校时间',
  departure_time TIME NOT NULL COMMENT '离校时间',
  checkin_latitude DECIMAL(10,7) NOT NULL COMMENT '打卡纬度',
  checkin_longitude DECIMAL(10,7) NOT NULL COMMENT '打卡经度',
  checkin_accuracy DECIMAL(8,2) NOT NULL COMMENT '定位精度，单位米',
  checkin_provider VARCHAR(32) NOT NULL DEFAULT 'amap' COMMENT '地图服务商，第一版固定 amap',
  checkin_address_name VARCHAR(128) NOT NULL COMMENT '高德逆解析推荐位置名称',
  checkin_formatted_address VARCHAR(255) NOT NULL COMMENT '高德逆解析完整地址',
  checkin_regeo_status VARCHAR(20) NOT NULL DEFAULT 'success' COMMENT '逆解析状态：success/failed',
  checkin_read_at DATETIME NOT NULL COMMENT '定位读取并完成逆解析时间',
  standard_items_json JSON NOT NULL COMMENT '标准服务项勾选结果',
  teacher_support_count INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '教师支持次数',
  ticket_follow_count INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '工单跟进数',
  summary TEXT COMMENT '今日服务总结',
  issues TEXT COMMENT '异常问题',
  creator_id BIGINT UNSIGNED NOT NULL COMMENT '创建人用户ID',
  status VARCHAR(20) NOT NULL DEFAULT 'submitted' COMMENT '状态：submitted/voided',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  INDEX idx_daily_service_school_date (school_id, service_date),
  INDEX idx_daily_service_creator_date (creator_id, service_date),
  INDEX idx_daily_service_status (status),
  CONSTRAINT fk_daily_service_school
    FOREIGN KEY (school_id) REFERENCES schools(id)
    ON DELETE RESTRICT,
  CONSTRAINT fk_daily_service_creator
    FOREIGN KEY (creator_id) REFERENCES users(id)
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='每日标准化服务记录表';

CREATE TABLE IF NOT EXISTS service_record_photos (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT COMMENT '服务记录照片ID',
  daily_service_record_id BIGINT UNSIGNED NOT NULL COMMENT '每日服务记录ID',
  photo_type VARCHAR(32) NOT NULL COMMENT '照片类型：equipment_inspection',
  file_url VARCHAR(512) NOT NULL COMMENT '图片地址',
  file_name VARCHAR(128) COMMENT '原始文件名',
  uploader_id BIGINT UNSIGNED NOT NULL COMMENT '上传人用户ID',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '上传时间',
  INDEX idx_service_photos_record_type (daily_service_record_id, photo_type),
  INDEX idx_service_photos_uploader (uploader_id),
  CONSTRAINT fk_service_photos_record
    FOREIGN KEY (daily_service_record_id) REFERENCES daily_service_records(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_service_photos_uploader
    FOREIGN KEY (uploader_id) REFERENCES users(id)
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='服务记录照片表';

CREATE TABLE IF NOT EXISTS delivery_records (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT COMMENT '资料配送记录ID',
  school_id BIGINT UNSIGNED NOT NULL COMMENT '学校ID',
  delivery_date DATE NOT NULL COMMENT '配送日期',
  grade VARCHAR(32) NOT NULL COMMENT '年级',
  subject VARCHAR(32) NOT NULL COMMENT '学科',
  material_type VARCHAR(32) NOT NULL COMMENT '资料类型：学案/作业/试卷/其他',
  paper_type VARCHAR(16) NOT NULL COMMENT '纸张类型：16K/8K',
  content VARCHAR(255) NOT NULL COMMENT '配送资料内容',
  pages_per_set INT UNSIGNED NOT NULL COMMENT '每套页数',
  student_count INT UNSIGNED NOT NULL COMMENT '学生人数，也是配送套数',
  total_pages INT UNSIGNED GENERATED ALWAYS AS (pages_per_set * student_count) STORED COMMENT '本次配送总页数',
  creator_id BIGINT UNSIGNED NOT NULL COMMENT '填写人',
  remark VARCHAR(255) COMMENT '备注',
  status VARCHAR(20) NOT NULL DEFAULT 'submitted' COMMENT '状态：submitted/voided',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  INDEX idx_delivery_school_date (school_id, delivery_date),
  INDEX idx_delivery_creator_date (creator_id, delivery_date),
  INDEX idx_delivery_material_paper (material_type, paper_type),
  CONSTRAINT fk_delivery_records_school
    FOREIGN KEY (school_id) REFERENCES schools(id)
    ON DELETE RESTRICT,
  CONSTRAINT fk_delivery_records_creator
    FOREIGN KEY (creator_id) REFERENCES users(id)
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='驻校服务纸质资料配送统计表';

CREATE TABLE IF NOT EXISTS tickets (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT COMMENT '工单ID',
  ticket_no VARCHAR(32) NOT NULL UNIQUE COMMENT '工单编号',
  school_id BIGINT UNSIGNED NOT NULL COMMENT '学校ID',
  title VARCHAR(128) NOT NULL COMMENT '工单标题',
  ticket_type VARCHAR(32) NOT NULL COMMENT '类型：hardware/software/platform/data/resource/complaint/other',
  source_type VARCHAR(32) NOT NULL DEFAULT 'manual' COMMENT '来源：manual/copy_text/draft/api',
  source_ref VARCHAR(255) COMMENT '来源引用，如草稿ID、外部消息ID',
  priority VARCHAR(8) NOT NULL DEFAULT 'P3' COMMENT '优先级：P1/P2/P3/P4',
  status VARCHAR(32) NOT NULL DEFAULT 'pending' COMMENT '状态：pending/processing/verifying/resolved/closed/escalated/canceled',
  description TEXT COMMENT '问题描述',
  impact_scope VARCHAR(64) COMMENT '影响范围：all_school/grade/class/teacher/student/unknown',
  submitter_id BIGINT UNSIGNED COMMENT '提交人用户ID',
  submitter_name VARCHAR(64) COMMENT '提交人姓名快照',
  assignee_id BIGINT UNSIGNED COMMENT '负责人用户ID',
  response_due_at DATETIME COMMENT '响应截止时间',
  resolve_due_at DATETIME COMMENT '解决截止时间',
  responded_at DATETIME COMMENT '实际响应时间',
  resolved_at DATETIME COMMENT '实际解决时间',
  closed_at DATETIME COMMENT '关闭时间',
  sla_status VARCHAR(20) NOT NULL DEFAULT 'normal' COMMENT 'SLA状态：normal/warning/overdue',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  INDEX idx_tickets_school_status (school_id, status),
  INDEX idx_tickets_assignee_status (assignee_id, status),
  INDEX idx_tickets_submitter (submitter_id),
  INDEX idx_tickets_sla (sla_status, response_due_at, resolve_due_at),
  INDEX idx_tickets_priority_status (priority, status),
  CONSTRAINT fk_tickets_school
    FOREIGN KEY (school_id) REFERENCES schools(id)
    ON DELETE RESTRICT,
  CONSTRAINT fk_tickets_submitter
    FOREIGN KEY (submitter_id) REFERENCES users(id)
    ON DELETE SET NULL,
  CONSTRAINT fk_tickets_assignee
    FOREIGN KEY (assignee_id) REFERENCES users(id)
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='工单主表';

CREATE TABLE IF NOT EXISTS ticket_drafts (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT COMMENT '工单草稿ID',
  school_id BIGINT UNSIGNED COMMENT '识别出的学校ID，未确认时可为空',
  source_type VARCHAR(32) NOT NULL DEFAULT 'copy_text' COMMENT '来源：copy_text/screenshot/api',
  raw_message TEXT NOT NULL COMMENT '原始消息文本',
  sender_name VARCHAR(64) COMMENT '发送人姓名',
  sender_role VARCHAR(64) COMMENT '发送人身份，如数学教师/班主任/教务处',
  message_time DATETIME COMMENT '原消息发送时间',
  parsed_title VARCHAR(128) COMMENT '识别出的工单标题',
  parsed_ticket_type VARCHAR(32) COMMENT '识别出的类型',
  parsed_priority VARCHAR(8) COMMENT '识别出的优先级：P1/P2/P3/P4',
  parsed_description TEXT COMMENT '识别出的问题描述',
  parsed_impact_scope VARCHAR(64) COMMENT '识别出的影响范围',
  confidence DECIMAL(5,2) COMMENT '识别置信度，0-100',
  status VARCHAR(32) NOT NULL DEFAULT 'pending_confirm' COMMENT '状态：pending_confirm/confirmed/ignored/merged',
  confirmed_ticket_id BIGINT UNSIGNED COMMENT '确认后生成的正式工单ID',
  creator_id BIGINT UNSIGNED NOT NULL COMMENT '创建草稿的人',
  confirmed_by BIGINT UNSIGNED COMMENT '确认人用户ID',
  confirmed_at DATETIME COMMENT '确认时间',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  INDEX idx_ticket_drafts_school_status (school_id, status),
  INDEX idx_ticket_drafts_creator_status (creator_id, status),
  INDEX idx_ticket_drafts_confirmed_ticket (confirmed_ticket_id),
  CONSTRAINT fk_ticket_drafts_school
    FOREIGN KEY (school_id) REFERENCES schools(id)
    ON DELETE SET NULL,
  CONSTRAINT fk_ticket_drafts_ticket
    FOREIGN KEY (confirmed_ticket_id) REFERENCES tickets(id)
    ON DELETE SET NULL,
  CONSTRAINT fk_ticket_drafts_creator
    FOREIGN KEY (creator_id) REFERENCES users(id)
    ON DELETE RESTRICT,
  CONSTRAINT fk_ticket_drafts_confirmed_by
    FOREIGN KEY (confirmed_by) REFERENCES users(id)
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='消息转工单草稿表';

CREATE TABLE IF NOT EXISTS ticket_logs (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT COMMENT '工单处理记录ID',
  ticket_id BIGINT UNSIGNED NOT NULL COMMENT '工单ID',
  operator_id BIGINT UNSIGNED COMMENT '操作人用户ID',
  operator_name VARCHAR(64) COMMENT '操作人姓名快照',
  action VARCHAR(32) NOT NULL COMMENT '动作：create/accept/update/resolve/close/escalate/reopen',
  from_status VARCHAR(32) COMMENT '变更前状态',
  to_status VARCHAR(32) COMMENT '变更后状态',
  content TEXT COMMENT '处理内容',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  INDEX idx_ticket_logs_ticket_time (ticket_id, created_at),
  INDEX idx_ticket_logs_operator_time (operator_id, created_at),
  CONSTRAINT fk_ticket_logs_ticket
    FOREIGN KEY (ticket_id) REFERENCES tickets(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_ticket_logs_operator
    FOREIGN KEY (operator_id) REFERENCES users(id)
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='工单处理记录表';

CREATE TABLE IF NOT EXISTS health_assessments (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT COMMENT '健康度评估ID',
  school_id BIGINT UNSIGNED NOT NULL COMMENT '学校ID',
  assessment_month VARCHAR(7) NOT NULL COMMENT '评估月份，格式 YYYY-MM',
  depth_score DECIMAL(5,2) COMMENT '应用深度分',
  breadth_score DECIMAL(5,2) COMMENT '应用广度分',
  effect_score DECIMAL(5,2) COMMENT '应用效果分',
  satisfaction_score DECIMAL(5,2) COMMENT '满意度分',
  total_score DECIMAL(5,2) COMMENT '总分',
  health_level VARCHAR(20) NOT NULL COMMENT '健康度：green/yellow/red',
  warning_reason TEXT COMMENT '预警原因',
  improvement_plan TEXT COMMENT '改进计划',
  summary TEXT COMMENT '评估说明',
  assessor_id BIGINT UNSIGNED NOT NULL COMMENT '评估人用户ID',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  UNIQUE KEY uk_health_school_month (school_id, assessment_month),
  INDEX idx_health_level_month (health_level, assessment_month),
  CONSTRAINT fk_health_assessments_school
    FOREIGN KEY (school_id) REFERENCES schools(id)
    ON DELETE RESTRICT,
  CONSTRAINT fk_health_assessments_assessor
    FOREIGN KEY (assessor_id) REFERENCES users(id)
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='学校健康度评估表';

CREATE TABLE IF NOT EXISTS reports (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT COMMENT '报告ID',
  school_id BIGINT UNSIGNED NOT NULL COMMENT '学校ID',
  report_type VARCHAR(32) NOT NULL DEFAULT 'weekly' COMMENT '报告类型：weekly/quarterly/annual',
  period_label VARCHAR(32) COMMENT '周期标签，如 2026年第30周',
  period_start DATE NOT NULL COMMENT '周期开始日期',
  period_end DATE NOT NULL COMMENT '周期结束日期',
  title VARCHAR(128) NOT NULL COMMENT '报告标题',
  content_json JSON COMMENT '报告结构化内容',
  source_json JSON COMMENT '引用数据，如日报、配送、工单ID',
  summary TEXT COMMENT '报告摘要',
  status VARCHAR(32) NOT NULL DEFAULT 'draft' COMMENT '状态：draft/pending_review/rejected/published/archived',
  creator_id BIGINT UNSIGNED NOT NULL COMMENT '创建人用户ID',
  reviewer_id BIGINT UNSIGNED COMMENT '审核人用户ID',
  review_comment TEXT COMMENT '审核意见',
  reviewed_at DATETIME COMMENT '审核时间',
  published_at DATETIME COMMENT '发布时间',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  INDEX idx_reports_school_period (school_id, report_type, period_start, period_end),
  INDEX idx_reports_type_status (report_type, status),
  INDEX idx_reports_creator (creator_id),
  CONSTRAINT fk_reports_school
    FOREIGN KEY (school_id) REFERENCES schools(id)
    ON DELETE RESTRICT,
  CONSTRAINT fk_reports_creator
    FOREIGN KEY (creator_id) REFERENCES users(id)
    ON DELETE RESTRICT,
  CONSTRAINT fk_reports_reviewer
    FOREIGN KEY (reviewer_id) REFERENCES users(id)
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='服务报告表';

CREATE TABLE IF NOT EXISTS report_logs (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT COMMENT '报告日志ID',
  report_id BIGINT UNSIGNED NOT NULL COMMENT '报告ID',
  operator_id BIGINT UNSIGNED COMMENT '操作人用户ID',
  action VARCHAR(32) NOT NULL COMMENT '动作：create/submit_review/reject/publish/archive',
  content TEXT COMMENT '操作说明',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  INDEX idx_report_logs_report_time (report_id, created_at),
  INDEX idx_report_logs_operator_time (operator_id, created_at),
  CONSTRAINT fk_report_logs_report
    FOREIGN KEY (report_id) REFERENCES reports(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_report_logs_operator
    FOREIGN KEY (operator_id) REFERENCES users(id)
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='报告操作日志表';

CREATE TABLE IF NOT EXISTS knowledge_items (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT COMMENT '知识ID',
  category VARCHAR(64) NOT NULL COMMENT '分类：设备巡检/工单处理/教师支持/报告沉淀等',
  title VARCHAR(128) NOT NULL COMMENT '标题',
  summary VARCHAR(255) COMMENT '摘要',
  content MEDIUMTEXT NOT NULL COMMENT '正文',
  tags_json JSON COMMENT '标签',
  source_type VARCHAR(32) NOT NULL DEFAULT 'manual' COMMENT '来源：manual/ticket/service_record/report',
  source_id BIGINT UNSIGNED COMMENT '来源数据ID',
  status VARCHAR(32) NOT NULL DEFAULT 'draft' COMMENT '状态：draft/pending_review/published/offline',
  version_no INT UNSIGNED NOT NULL DEFAULT 1 COMMENT '版本号',
  view_count INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '查看次数',
  creator_id BIGINT UNSIGNED NOT NULL COMMENT '创建人用户ID',
  reviewer_id BIGINT UNSIGNED COMMENT '审核人用户ID',
  published_at DATETIME COMMENT '发布时间',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  INDEX idx_knowledge_category_status (category, status),
  INDEX idx_knowledge_creator_status (creator_id, status),
  INDEX idx_knowledge_source (source_type, source_id),
  CONSTRAINT fk_knowledge_creator
    FOREIGN KEY (creator_id) REFERENCES users(id)
    ON DELETE RESTRICT,
  CONSTRAINT fk_knowledge_reviewer
    FOREIGN KEY (reviewer_id) REFERENCES users(id)
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='知识库表';

-- 初始化示例数据：三所试点学校和核心角色用户
INSERT INTO users (id, name, mobile, role_code, org_name, status)
VALUES
  (1, '王强', '18800000001', 'regional_manager', '郑开兰区域', 'active'),
  (2, '张明', '18800000002', 'resident_manager', '郑州驻校组', 'active'),
  (3, '李娜', '18800000003', 'resident_manager', '兰考驻校组', 'active'),
  (4, '周宇', '18800000004', 'resident_manager', '开封驻校组', 'active'),
  (5, '系统管理员', '18800000005', 'admin', '校本运营服务', 'active')
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  role_code = VALUES(role_code),
  org_name = VALUES(org_name),
  status = VALUES(status);

INSERT INTO schools (
  id, name, province, city, district, school_stage,
  student_count, teacher_count, class_count,
  project_stage, health_level, service_start_date,
  resident_manager_id, regional_manager_id, status
)
VALUES
  (1, '郑州市第十八中学', '河南省', '郑州市', '二七区', 'senior', 1820, 96, 36, 'growth', 'yellow', '2026-03-01', 2, 1, 'active'),
  (2, '兰考第二高级中学', '河南省', '开封市', '兰考县', 'senior', 960, 54, 20, 'delivery', 'green', '2026-06-01', 3, 1, 'active'),
  (3, '开封祥符高级中学', '河南省', '开封市', '祥符区', 'senior', 2460, 128, 48, 'mature', 'red', '2025-05-01', 4, 1, 'active')
ON DUPLICATE KEY UPDATE
  district = VALUES(district),
  project_stage = VALUES(project_stage),
  health_level = VALUES(health_level),
  resident_manager_id = VALUES(resident_manager_id),
  regional_manager_id = VALUES(regional_manager_id),
  status = VALUES(status);

INSERT INTO user_school_relations (user_id, school_id, relation_type, status)
VALUES
  (1, 1, 'regional', 'active'),
  (1, 2, 'regional', 'active'),
  (1, 3, 'regional', 'active'),
  (2, 1, 'resident', 'active'),
  (3, 2, 'resident', 'active'),
  (4, 3, 'resident', 'active'),
  (5, 1, 'viewer', 'active'),
  (5, 2, 'viewer', 'active'),
  (5, 3, 'viewer', 'active')
ON DUPLICATE KEY UPDATE status = VALUES(status);
