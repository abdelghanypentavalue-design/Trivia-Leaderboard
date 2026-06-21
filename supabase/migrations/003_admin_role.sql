-- ============================================================
-- Admin role enforcement
-- Run after 002_production_security.sql
-- Only users with app_metadata.role = 'admin' can manage data
-- ============================================================

CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    auth.role() = 'service_role'
    OR (
      auth.role() = 'authenticated'
      AND COALESCE(
        auth.jwt() -> 'app_metadata' ->> 'role',
        auth.jwt() -> 'user_metadata' ->> 'role'
      ) = 'admin'
    );
$$;

-- Replace permissive authenticated policies with role-checked policies

DROP POLICY IF EXISTS "Admins full access to events" ON events;
CREATE POLICY "Admins full access to events"
  ON events FOR ALL
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "Admins full access to questions" ON questions;
CREATE POLICY "Admins full access to questions"
  ON questions FOR ALL
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "Admins read all participants" ON participants;
CREATE POLICY "Admins read all participants"
  ON participants FOR SELECT
  TO authenticated
  USING (is_admin());

DROP POLICY IF EXISTS "Admins read all answers" ON answers;
CREATE POLICY "Admins read all answers"
  ON answers FOR SELECT
  TO authenticated
  USING (is_admin());

DROP POLICY IF EXISTS "Admins manage audio settings" ON audio_settings;
CREATE POLICY "Admins manage audio settings"
  ON audio_settings FOR ALL
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

-- Dashboard stats: admin only
CREATE OR REPLACE FUNCTION get_dashboard_stats()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total_events INT;
  v_active_events INT;
  v_total_participants INT;
  v_completed_participants INT;
BEGIN
  IF NOT is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: admin role required';
  END IF;

  SELECT COUNT(*) INTO v_total_events FROM events;
  SELECT COUNT(*) INTO v_active_events FROM events WHERE status = 'active';
  SELECT COUNT(*) INTO v_total_participants FROM participants;
  SELECT COUNT(*) INTO v_completed_participants FROM participants WHERE is_completed = TRUE;

  RETURN jsonb_build_object(
    'total_events', v_total_events,
    'active_events', v_active_events,
    'total_participants', v_total_participants,
    'completed_participants', v_completed_participants
  );
END;
$$;

-- Storage: admin-only uploads
DROP POLICY IF EXISTS "Authenticated upload media files" ON storage.objects;
CREATE POLICY "Admins upload media files"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'media' AND is_admin());

DROP POLICY IF EXISTS "Authenticated update media files" ON storage.objects;
CREATE POLICY "Admins update media files"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'media' AND is_admin());

DROP POLICY IF EXISTS "Authenticated delete media files" ON storage.objects;
CREATE POLICY "Admins delete media files"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'media' AND is_admin());
