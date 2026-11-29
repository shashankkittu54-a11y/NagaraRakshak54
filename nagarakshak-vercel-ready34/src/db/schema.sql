-- NagaraRakshak Scalable Multi-City Civic Reporting Schema (PostgreSQL)
-- Initial deployment city: Bengaluru (extensible via cities table)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE cities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(64) UNIQUE NOT NULL,
  name VARCHAR(120) NOT NULL,
  state VARCHAR(120) NOT NULL,
  country VARCHAR(80) NOT NULL DEFAULT 'India',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  city_id UUID NOT NULL REFERENCES cities(id),
  name VARCHAR(120) NOT NULL,
  code VARCHAR(32) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE wards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  city_id UUID NOT NULL REFERENCES cities(id),
  zone_id UUID NOT NULL REFERENCES zones(id),
  ward_number INTEGER NOT NULL,
  name VARCHAR(160) NOT NULL,
  center_lat DOUBLE PRECISION NOT NULL,
  center_lng DOUBLE PRECISION NOT NULL,
  boundary_geojson JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (city_id, ward_number)
);

CREATE TABLE departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  city_id UUID NOT NULL REFERENCES cities(id),
  code VARCHAR(32) UNIQUE NOT NULL,
  name VARCHAR(160) NOT NULL,
  sla_hours INTEGER NOT NULL DEFAULT 48,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role VARCHAR(24) NOT NULL CHECK (role IN ('citizen', 'agent', 'admin')),
  email VARCHAR(255) UNIQUE,
  phone VARCHAR(24) UNIQUE,
  password_hash TEXT,
  full_name VARCHAR(160) NOT NULL,
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  phone_verified BOOLEAN NOT NULL DEFAULT FALSE,
  two_factor_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  account_approved BOOLEAN NOT NULL DEFAULT TRUE,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE citizen_profiles (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  city_id UUID REFERENCES cities(id),
  primary_ward_id UUID REFERENCES wards(id),
  preferred_language VARCHAR(8) NOT NULL DEFAULT 'en',
  points_balance INTEGER NOT NULL DEFAULT 0,
  mask_home_location BOOLEAN NOT NULL DEFAULT TRUE,
  notification_prefs JSONB NOT NULL DEFAULT '{"inApp":true,"email":true,"sms":false,"push":true,"whatsapp":false}'::jsonb
);

CREATE TABLE agents (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  department_id UUID NOT NULL REFERENCES departments(id),
  staff_id VARCHAR(64) UNIQUE NOT NULL,
  assigned_zone_id UUID REFERENCES zones(id),
  active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE report_categories (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(64) UNIQUE NOT NULL,
  label_en VARCHAR(100) NOT NULL,
  label_kn VARCHAR(100),
  label_hi VARCHAR(100),
  default_department_id UUID REFERENCES departments(id),
  active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE report_statuses (
  code VARCHAR(32) PRIMARY KEY,
  label VARCHAR(64) NOT NULL,
  sort_order INTEGER NOT NULL,
  is_terminal BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE civic_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id VARCHAR(32) UNIQUE NOT NULL,
  city_id UUID NOT NULL REFERENCES cities(id),
  ward_id UUID NOT NULL REFERENCES wards(id),
  department_id UUID NOT NULL REFERENCES departments(id),
  category_id INTEGER NOT NULL REFERENCES report_categories(id),
  status_code VARCHAR(32) NOT NULL REFERENCES report_statuses(code),
  severity VARCHAR(16) NOT NULL CHECK (severity IN ('Low', 'Medium', 'High', 'Critical')),
  reporter_user_id UUID NOT NULL REFERENCES users(id),
  assigned_agent_id UUID REFERENCES agents(user_id),
  duplicate_of_report_id UUID REFERENCES civic_reports(id),
  title VARCHAR(240) NOT NULL,
  description TEXT NOT NULL,
  is_urgent BOOLEAN NOT NULL DEFAULT FALSE,
  is_anonymous BOOLEAN NOT NULL DEFAULT FALSE,
  estimated_completion_at TIMESTAMPTZ,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE report_locations (
  report_id UUID PRIMARY KEY REFERENCES civic_reports(id) ON DELETE CASCADE,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  address_label VARCHAR(255) NOT NULL,
  privacy_masked BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE report_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES civic_reports(id) ON DELETE CASCADE,
  media_type VARCHAR(16) NOT NULL CHECK (media_type IN ('image', 'video')),
  storage_url TEXT NOT NULL,
  ai_quality_score NUMERIC(4,2),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE before_after_evidence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES civic_reports(id) ON DELETE CASCADE,
  before_url TEXT,
  after_url TEXT NOT NULL,
  work_summary TEXT NOT NULL,
  submitted_by_agent_id UUID NOT NULL REFERENCES agents(user_id),
  admin_approved BOOLEAN NOT NULL DEFAULT FALSE,
  resolved_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES civic_reports(id) ON DELETE CASCADE,
  assigned_agent_id UUID NOT NULL REFERENCES agents(user_id),
  priority SMALLINT NOT NULL DEFAULT 2,
  due_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES civic_reports(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id),
  parent_comment_id UUID REFERENCES comments(id),
  is_official_update BOOLEAN NOT NULL DEFAULT FALSE,
  body TEXT NOT NULL,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE support_votes (
  report_id UUID NOT NULL REFERENCES civic_reports(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vote_type VARCHAR(16) NOT NULL CHECK (vote_type IN ('support', 'affected', 'verify')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (report_id, user_id, vote_type)
);

CREATE TABLE follows (
  follower_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  target_ward_id UUID REFERENCES wards(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE citizen_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES civic_reports(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id),
  confirmed_resolved BOOLEAN NOT NULL,
  rating SMALLINT CHECK (rating BETWEEN 1 AND 5),
  feedback_text TEXT,
  followup_media_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(64) UNIQUE NOT NULL,
  name VARCHAR(120) NOT NULL,
  description TEXT NOT NULL
);

CREATE TABLE rewards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(160) NOT NULL,
  reward_type VARCHAR(48) NOT NULL,
  points_cost INTEGER NOT NULL DEFAULT 0,
  requires_admin_approval BOOLEAN NOT NULL DEFAULT TRUE,
  active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE reward_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  report_id UUID REFERENCES civic_reports(id),
  reward_id UUID REFERENCES rewards(id),
  points_delta INTEGER NOT NULL,
  cash_amount_inr NUMERIC(10,2),
  status VARCHAR(32) NOT NULL CHECK (status IN ('Pending verification', 'Approved', 'Processing', 'Paid', 'Not eligible', 'Rejected')),
  policy_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  city_id UUID NOT NULL REFERENCES cities(id),
  ward_id UUID REFERENCES wards(id),
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  starts_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  report_id UUID REFERENCES civic_reports(id),
  notification_type VARCHAR(48) NOT NULL,
  channel VARCHAR(24) NOT NULL,
  title VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE moderation_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID REFERENCES civic_reports(id),
  comment_id UUID REFERENCES comments(id),
  flagged_by_user_id UUID NOT NULL REFERENCES users(id),
  reason VARCHAR(64) NOT NULL,
  resolution_status VARCHAR(32) NOT NULL DEFAULT 'Open',
  reviewed_by_admin_id UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type VARCHAR(48) NOT NULL,
  entity_id UUID NOT NULL,
  actor_user_id UUID REFERENCES users(id),
  actor_role VARCHAR(24) NOT NULL,
  action VARCHAR(120) NOT NULL,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_reports_city_ward_status ON civic_reports (city_id, ward_id, status_code) WHERE deleted_at IS NULL;
CREATE INDEX idx_reports_created_at ON civic_reports (created_at DESC);
CREATE INDEX idx_audit_entity ON audit_logs (entity_type, entity_id, created_at DESC);
CREATE INDEX idx_notifications_user_unread ON notifications (user_id, read_at);
