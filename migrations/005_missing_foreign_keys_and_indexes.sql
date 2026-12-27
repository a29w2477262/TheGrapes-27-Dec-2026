-- Migration 005: Missing Foreign Keys & Relational Integrity Indexes
-- Additive & non-destructive (compatible with MySQL 8.0 / MariaDB 10.6)
-- Adds missing foreign key constraints linking child, audit, teacher, chat, media, API, and recruitment records.

-- 1. Academic & Billing Relationships
ALTER TABLE weekly_fee_schedules
  ADD CONSTRAINT fk_wfs_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE;

ALTER TABLE scholarship_applications
  ADD CONSTRAINT fk_schol_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE SET NULL;

ALTER TABLE service_billing_transactions
  ADD CONSTRAINT fk_srvtx_service FOREIGN KEY (service_id) REFERENCES services_catalog(id) ON DELETE RESTRICT;

-- 2. Policy Acceptance Relationship
ALTER TABLE policy_acceptances
  ADD CONSTRAINT fk_polacc_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL;

-- 3. Teacher Performance, Feedback & Appeal Relationships
ALTER TABLE teacher_feedback
  ADD CONSTRAINT fk_tfb_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_tfb_lecture FOREIGN KEY (lecture_id) REFERENCES lectures(id) ON DELETE SET NULL;

ALTER TABLE teacher_status_history
  ADD CONSTRAINT fk_tsh_teacher FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE CASCADE,
  ADD CONSTRAINT fk_tsh_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE teacher_audit_logs
  ADD CONSTRAINT fk_tal_teacher FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE CASCADE,
  ADD CONSTRAINT fk_tal_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE teacher_appeals
  ADD CONSTRAINT fk_tapp_suspension FOREIGN KEY (suspension_id) REFERENCES teacher_suspensions(id) ON DELETE SET NULL;

ALTER TABLE teacher_appeal_comments
  ADD CONSTRAINT fk_tac_author FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE teacher_appeal_history
  ADD CONSTRAINT fk_tah_appeal FOREIGN KEY (appeal_id) REFERENCES teacher_appeals(id) ON DELETE CASCADE,
  ADD CONSTRAINT fk_tah_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE teacher_appeal_reviews
  ADD CONSTRAINT fk_tar_admin FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE RESTRICT;

-- 4. Live Support Chat Relationships
ALTER TABLE chat_conversations
  ADD CONSTRAINT fk_chat_assigned_admin FOREIGN KEY (assigned_admin_id) REFERENCES users(id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_chat_linked_ticket FOREIGN KEY (linked_ticket_id) REFERENCES support_tickets(id) ON DELETE SET NULL;

ALTER TABLE chat_messages
  ADD CONSTRAINT fk_chatmsg_sender FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE;

-- 5. System Activity, Update Logs & API Usage Relationships
ALTER TABLE system_activity_logs
  ADD CONSTRAINT fk_sysact_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_sysact_target_user FOREIGN KEY (target_user_id) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE system_update_logs
  ADD CONSTRAINT fk_sysupd_backup FOREIGN KEY (pre_backup_id) REFERENCES backup_history(id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_sysupd_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE api_usage_logs
  ADD CONSTRAINT fk_apilog_key FOREIGN KEY (key_id) REFERENCES api_keys(key_id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_apilog_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL;

-- 6. Media Ratings, Comments & Access Logs Relationships
ALTER TABLE media_ratings
  ADD CONSTRAINT fk_mrat_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE media_comments
  ADD CONSTRAINT fk_mc_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  ADD CONSTRAINT fk_mc_parent FOREIGN KEY (parent_id) REFERENCES media_comments(id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_mc_moderator FOREIGN KEY (moderated_by) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE media_access_logs
  ADD CONSTRAINT fk_mal_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL;

-- 7. Recruitment Interviews & Audit Annotations Relationships
ALTER TABLE job_interviews
  ADD CONSTRAINT fk_jint_application FOREIGN KEY (application_id) REFERENCES job_applications(id) ON DELETE CASCADE,
  ADD CONSTRAINT fk_jint_job FOREIGN KEY (job_id) REFERENCES job_opportunities(id) ON DELETE CASCADE,
  ADD CONSTRAINT fk_jint_candidate FOREIGN KEY (candidate_user_id) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE audit_annotations
  ADD CONSTRAINT fk_aann_audit_log FOREIGN KEY (audit_log_id) REFERENCES audit_logs(id) ON DELETE CASCADE,
  ADD CONSTRAINT fk_aann_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE RESTRICT;

-- 8. Supporting Lookup Indexes
CREATE INDEX idx_wfs_course ON weekly_fee_schedules (course_id);
CREATE INDEX idx_tfb_course_lecture ON teacher_feedback (course_id, lecture_id);
CREATE INDEX idx_tsh_teacher ON teacher_status_history (teacher_id);
CREATE INDEX idx_tal_teacher ON teacher_audit_logs (teacher_id);
CREATE INDEX idx_tah_appeal ON teacher_appeal_history (appeal_id);
CREATE INDEX idx_chat_assigned_admin ON chat_conversations (assigned_admin_id);
CREATE INDEX idx_chatmsg_sender ON chat_messages (sender_id);
CREATE INDEX idx_apilog_key_user ON api_usage_logs (key_id, user_id);
CREATE INDEX idx_mal_user ON media_access_logs (user_id);
CREATE INDEX idx_jint_job_app ON job_interviews (job_id, application_id);
CREATE INDEX idx_aann_log ON audit_annotations (audit_log_id);
