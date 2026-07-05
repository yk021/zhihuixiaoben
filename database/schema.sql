-- 豫慧学智慧校本运营小程序 MVP 数据库结构草案
-- 建议数据库：MySQL 8.x

CREATE TABLE users (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  openid VARCHAR(64) UNIQUE,
  unionid VARCHAR(64),
  name VARCHAR(64) NOT NULL,
  mobile VARCHAR(32),
  avatar_url VARCHAR(255),
  role_code VARCHAR(32) NOT NULL,
  org_name VARCHAR(128),
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE roles (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  code VARCHAR(32) NOT NULL UNIQUE,
  name VARCHAR(64) NOT NULL,
  description VARCHAR(255),
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE schools (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(128) NOT NULL,
  province VARCHAR(64),
  city VARCHAR(64),
  district VARCHAR(64),
  school_stage VARCHAR(32),
  student_count INT DEFAULT 0,
  teacher_count INT DEFAULT 0,
  class_count INT DEFAULT 0,
  project_stage VARCHAR(32) NOT NULL DEFAULT 'delivery',
  health_level VARCHAR(20) NOT NULL DEFAULT 'green',
  service_start_date DATE,
  resident_manager_id BIGINT,
  regional_manager_id BIGINT,
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_schools_regional_manager (regional_manager_id),
  INDEX idx_schools_resident_manager (resident_manager_id),
  INDEX idx_schools_health (health_level),
  CONSTRAINT fk_schools_resident_manager FOREIGN KEY (resident_manager_id) REFERENCES users(id),
  CONSTRAINT fk_schools_regional_manager FOREIGN KEY (regional_manager_id) REFERENCES users(id)
);

CREATE TABLE user_school_relations (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  school_id BIGINT NOT NULL,
  relation_type VARCHAR(32) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_user_school_relation (user_id, school_id, relation_type),
  CONSTRAINT fk_usr_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT fk_usr_school FOREIGN KEY (school_id) REFERENCES schools(id)
);

CREATE TABLE school_contacts (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  school_id BIGINT NOT NULL,
  name VARCHAR(64) NOT NULL,
  title VARCHAR(64),
  mobile VARCHAR(32),
  email VARCHAR(128),
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_contacts_school FOREIGN KEY (school_id) REFERENCES schools(id)
);

CREATE TABLE stage_targets (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  stage_code VARCHAR(32) NOT NULL,
  active_rate_target DECIMAL(5,2),
  lesson_prep_rate_target DECIMAL(5,2),
  scan_rate_target DECIMAL(5,2),
  lecture_rate_target DECIMAL(5,2),
  retry_rate_target DECIMAL(5,2),
  score_improvement_target DECIMAL(5,2),
  case_count_target INT,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE service_records (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  school_id BIGINT NOT NULL,
  record_type VARCHAR(32) NOT NULL,
  service_target VARCHAR(32),
  content TEXT NOT NULL,
  result TEXT,
  next_action TEXT,
  service_date DATE NOT NULL,
  creator_id BIGINT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'submitted',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_service_records_school_date (school_id, service_date),
  INDEX idx_service_records_creator_date (creator_id, service_date),
  CONSTRAINT fk_service_school FOREIGN KEY (school_id) REFERENCES schools(id),
  CONSTRAINT fk_service_creator FOREIGN KEY (creator_id) REFERENCES users(id)
);

CREATE TABLE tasks (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  school_id BIGINT,
  title VARCHAR(128) NOT NULL,
  task_type VARCHAR(32) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  assignee_id BIGINT NOT NULL,
  due_at DATETIME,
  related_type VARCHAR(32),
  related_id BIGINT,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_tasks_assignee_status (assignee_id, status),
  INDEX idx_tasks_school_status (school_id, status),
  CONSTRAINT fk_tasks_school FOREIGN KEY (school_id) REFERENCES schools(id),
  CONSTRAINT fk_tasks_assignee FOREIGN KEY (assignee_id) REFERENCES users(id)
);

CREATE TABLE tickets (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  ticket_no VARCHAR(32) NOT NULL UNIQUE,
  school_id BIGINT NOT NULL,
  title VARCHAR(128) NOT NULL,
  ticket_type VARCHAR(32) NOT NULL,
  priority VARCHAR(8) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  description TEXT,
  impact_scope VARCHAR(64),
  submitter_id BIGINT,
  assignee_id BIGINT,
  response_due_at DATETIME,
  resolve_due_at DATETIME,
  responded_at DATETIME,
  resolved_at DATETIME,
  closed_at DATETIME,
  sla_status VARCHAR(20) NOT NULL DEFAULT 'normal',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_tickets_school_status (school_id, status),
  INDEX idx_tickets_assignee_status (assignee_id, status),
  INDEX idx_tickets_sla (sla_status, response_due_at, resolve_due_at),
  CONSTRAINT fk_tickets_school FOREIGN KEY (school_id) REFERENCES schools(id),
  CONSTRAINT fk_tickets_submitter FOREIGN KEY (submitter_id) REFERENCES users(id),
  CONSTRAINT fk_tickets_assignee FOREIGN KEY (assignee_id) REFERENCES users(id)
);

CREATE TABLE ticket_logs (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  ticket_id BIGINT NOT NULL,
  operator_id BIGINT NOT NULL,
  action VARCHAR(32) NOT NULL,
  content TEXT,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_ticket_logs_ticket (ticket_id, created_at),
  CONSTRAINT fk_ticket_logs_ticket FOREIGN KEY (ticket_id) REFERENCES tickets(id),
  CONSTRAINT fk_ticket_logs_operator FOREIGN KEY (operator_id) REFERENCES users(id)
);

CREATE TABLE assets (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  school_id BIGINT NOT NULL,
  asset_type VARCHAR(32) NOT NULL,
  brand_model VARCHAR(128),
  serial_no VARCHAR(128),
  location VARCHAR(128),
  owner_id BIGINT,
  warranty_until DATE,
  status VARCHAR(32) NOT NULL DEFAULT 'normal',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_assets_school_status (school_id, status),
  CONSTRAINT fk_assets_school FOREIGN KEY (school_id) REFERENCES schools(id),
  CONSTRAINT fk_assets_owner FOREIGN KEY (owner_id) REFERENCES users(id)
);

CREATE TABLE inspections (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  asset_id BIGINT NOT NULL,
  school_id BIGINT NOT NULL,
  inspector_id BIGINT NOT NULL,
  result VARCHAR(32) NOT NULL,
  network_status VARCHAR(32),
  scan_quality VARCHAR(32),
  abnormal_desc TEXT,
  inspected_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_inspections_asset_date (asset_id, inspected_at),
  INDEX idx_inspections_school_date (school_id, inspected_at),
  CONSTRAINT fk_inspections_asset FOREIGN KEY (asset_id) REFERENCES assets(id),
  CONSTRAINT fk_inspections_school FOREIGN KEY (school_id) REFERENCES schools(id),
  CONSTRAINT fk_inspections_inspector FOREIGN KEY (inspector_id) REFERENCES users(id)
);

CREATE TABLE usage_metrics (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  school_id BIGINT NOT NULL,
  metric_date DATE NOT NULL,
  grade_name VARCHAR(32),
  class_name VARCHAR(32),
  subject_name VARCHAR(32),
  active_rate DECIMAL(5,2),
  lesson_prep_rate DECIMAL(5,2),
  scan_rate DECIMAL(5,2),
  lecture_rate DECIMAL(5,2),
  retry_rate DECIMAL(5,2),
  satisfaction_score DECIMAL(5,2),
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_usage_metrics_school_date (school_id, metric_date),
  CONSTRAINT fk_usage_school FOREIGN KEY (school_id) REFERENCES schools(id)
);

CREATE TABLE health_assessments (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  school_id BIGINT NOT NULL,
  assessment_month VARCHAR(7) NOT NULL,
  depth_score DECIMAL(5,2),
  breadth_score DECIMAL(5,2),
  effect_score DECIMAL(5,2),
  satisfaction_score DECIMAL(5,2),
  total_score DECIMAL(5,2),
  health_level VARCHAR(20) NOT NULL,
  summary TEXT,
  assessor_id BIGINT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_health_school_month (school_id, assessment_month),
  CONSTRAINT fk_health_school FOREIGN KEY (school_id) REFERENCES schools(id),
  CONSTRAINT fk_health_assessor FOREIGN KEY (assessor_id) REFERENCES users(id)
);

CREATE TABLE warnings (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  school_id BIGINT NOT NULL,
  warning_level VARCHAR(20) NOT NULL,
  trigger_metric VARCHAR(64) NOT NULL,
  trigger_desc TEXT,
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  owner_id BIGINT NOT NULL,
  due_at DATETIME,
  resolved_at DATETIME,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_warnings_school_status (school_id, status),
  INDEX idx_warnings_owner_status (owner_id, status),
  CONSTRAINT fk_warnings_school FOREIGN KEY (school_id) REFERENCES schools(id),
  CONSTRAINT fk_warnings_owner FOREIGN KEY (owner_id) REFERENCES users(id)
);

CREATE TABLE interventions (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  warning_id BIGINT,
  school_id BIGINT NOT NULL,
  root_cause VARCHAR(128),
  action_plan TEXT NOT NULL,
  owner_id BIGINT NOT NULL,
  due_date DATE,
  status VARCHAR(32) NOT NULL DEFAULT 'processing',
  review_result TEXT,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_interventions_school_status (school_id, status),
  CONSTRAINT fk_interventions_warning FOREIGN KEY (warning_id) REFERENCES warnings(id),
  CONSTRAINT fk_interventions_school FOREIGN KEY (school_id) REFERENCES schools(id),
  CONSTRAINT fk_interventions_owner FOREIGN KEY (owner_id) REFERENCES users(id)
);

CREATE TABLE training_meetings (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  school_id BIGINT NOT NULL,
  title VARCHAR(128) NOT NULL,
  meeting_type VARCHAR(32) NOT NULL,
  target_audience VARCHAR(64),
  started_at DATETIME NOT NULL,
  location VARCHAR(128),
  owner_id BIGINT NOT NULL,
  attendee_count INT DEFAULT 0,
  satisfaction_score DECIMAL(5,2),
  summary TEXT,
  follow_up TEXT,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_training_school_date (school_id, started_at),
  CONSTRAINT fk_training_school FOREIGN KEY (school_id) REFERENCES schools(id),
  CONSTRAINT fk_training_owner FOREIGN KEY (owner_id) REFERENCES users(id)
);

CREATE TABLE reports (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  school_id BIGINT NOT NULL,
  report_type VARCHAR(32) NOT NULL,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  title VARCHAR(128) NOT NULL,
  content_json JSON,
  status VARCHAR(32) NOT NULL DEFAULT 'draft',
  creator_id BIGINT NOT NULL,
  reviewer_id BIGINT,
  published_at DATETIME,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_reports_school_period (school_id, period_start, period_end),
  INDEX idx_reports_status (status),
  CONSTRAINT fk_reports_school FOREIGN KEY (school_id) REFERENCES schools(id),
  CONSTRAINT fk_reports_creator FOREIGN KEY (creator_id) REFERENCES users(id),
  CONSTRAINT fk_reports_reviewer FOREIGN KEY (reviewer_id) REFERENCES users(id)
);

CREATE TABLE knowledge_articles (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  category VARCHAR(32) NOT NULL,
  title VARCHAR(128) NOT NULL,
  content TEXT NOT NULL,
  tags VARCHAR(255),
  applicable_roles VARCHAR(255),
  source_type VARCHAR(32),
  source_id BIGINT,
  version_no INT NOT NULL DEFAULT 1,
  status VARCHAR(32) NOT NULL DEFAULT 'draft',
  creator_id BIGINT NOT NULL,
  reviewer_id BIGINT,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_knowledge_category_status (category, status),
  FULLTEXT KEY ft_knowledge_title_content (title, content),
  CONSTRAINT fk_knowledge_creator FOREIGN KEY (creator_id) REFERENCES users(id),
  CONSTRAINT fk_knowledge_reviewer FOREIGN KEY (reviewer_id) REFERENCES users(id)
);

CREATE TABLE feedbacks (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  school_id BIGINT NOT NULL,
  submitter_id BIGINT,
  target_role VARCHAR(32),
  feedback_type VARCHAR(32) NOT NULL,
  score DECIMAL(5,2),
  content TEXT,
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  handler_id BIGINT,
  handled_at DATETIME,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_feedbacks_school_date (school_id, created_at),
  CONSTRAINT fk_feedbacks_school FOREIGN KEY (school_id) REFERENCES schools(id),
  CONSTRAINT fk_feedbacks_submitter FOREIGN KEY (submitter_id) REFERENCES users(id),
  CONSTRAINT fk_feedbacks_handler FOREIGN KEY (handler_id) REFERENCES users(id)
);

CREATE TABLE attachments (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  related_type VARCHAR(32) NOT NULL,
  related_id BIGINT NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  file_url VARCHAR(512) NOT NULL,
  file_type VARCHAR(64),
  file_size BIGINT,
  uploader_id BIGINT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_attachments_related (related_type, related_id),
  CONSTRAINT fk_attachments_uploader FOREIGN KEY (uploader_id) REFERENCES users(id)
);

CREATE TABLE audit_logs (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  operator_id BIGINT,
  action VARCHAR(64) NOT NULL,
  target_type VARCHAR(32),
  target_id BIGINT,
  detail_json JSON,
  ip VARCHAR(64),
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_audit_target (target_type, target_id),
  INDEX idx_audit_operator_date (operator_id, created_at),
  CONSTRAINT fk_audit_operator FOREIGN KEY (operator_id) REFERENCES users(id)
);

