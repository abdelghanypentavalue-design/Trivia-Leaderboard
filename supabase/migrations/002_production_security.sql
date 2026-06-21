-- ============================================================
-- Production Security & RPC Functions
-- Run after 001_initial_schema.sql
-- ============================================================

-- ============================================================
-- ADMIN RLS (authenticated Supabase Auth users)
-- ============================================================

CREATE POLICY "Admins full access to events"
  ON events FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Admins full access to questions"
  ON questions FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Admins read all participants"
  ON participants FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins read all answers"
  ON answers FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins manage audio settings"
  ON audio_settings FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- ============================================================
-- QUIZ QUESTIONS VIEW (hides correct_answer from clients)
-- ============================================================

CREATE OR REPLACE VIEW quiz_questions AS
SELECT
  id,
  event_id,
  question_text,
  type,
  media_url,
  option_a,
  option_b,
  option_c,
  option_d,
  display_order,
  created_at
FROM questions;

GRANT SELECT ON quiz_questions TO anon, authenticated;

-- ============================================================
-- SCORING HELPER (matches frontend calculateScore)
-- ============================================================

CREATE OR REPLACE FUNCTION calculate_quiz_score(
  p_time_taken DECIMAL,
  p_total_time INT
)
RETURNS INT
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_speed_bonus INT;
BEGIN
  IF p_time_taken < 0 OR p_total_time <= 0 THEN
    RETURN 0;
  END IF;
  v_speed_bonus := FLOOR(((p_total_time - p_time_taken) / p_total_time) * 50);
  RETURN 100 + GREATEST(0, v_speed_bonus);
END;
$$;

-- ============================================================
-- SUBMIT QUIZ ANSWER (server-side validation)
-- ============================================================

CREATE OR REPLACE FUNCTION submit_quiz_answer(
  p_participant_id UUID,
  p_question_id UUID,
  p_selected_answer TEXT,
  p_time_taken_seconds DECIMAL,
  p_time_per_question INT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_participant participants%ROWTYPE;
  v_question questions%ROWTYPE;
  v_is_correct BOOLEAN;
  v_score INT := 0;
  v_answer answers%ROWTYPE;
  v_next_index INT;
BEGIN
  SELECT * INTO v_participant
  FROM participants
  WHERE id = p_participant_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Participant not found';
  END IF;

  IF v_participant.is_completed THEN
    RAISE EXCEPTION 'Quiz already completed';
  END IF;

  IF NOT (p_question_id = ANY(v_participant.assigned_question_ids)) THEN
    RAISE EXCEPTION 'Question not assigned to this participant';
  END IF;

  IF EXISTS (
    SELECT 1 FROM answers
    WHERE participant_id = p_participant_id AND question_id = p_question_id
  ) THEN
    RAISE EXCEPTION 'Question already answered';
  END IF;

  SELECT * INTO v_question FROM questions WHERE id = p_question_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Question not found';
  END IF;

  IF p_selected_answer = 'timeout' THEN
    v_is_correct := FALSE;
    v_score := 0;
  ELSE
    v_is_correct := (p_selected_answer = v_question.correct_answer);
    IF v_is_correct THEN
      v_score := calculate_quiz_score(p_time_taken_seconds, p_time_per_question);
    END IF;
  END IF;

  INSERT INTO answers (
    participant_id,
    question_id,
    selected_answer,
    is_correct,
    time_taken_seconds,
    score_earned
  ) VALUES (
    p_participant_id,
    p_question_id,
    p_selected_answer,
    v_is_correct,
    p_time_taken_seconds,
    v_score
  )
  RETURNING * INTO v_answer;

  v_next_index := v_participant.current_question_index + 1;

  UPDATE participants
  SET
    current_question_index = v_next_index,
    total_score = total_score + v_score,
    correct_count = correct_count + CASE WHEN v_is_correct THEN 1 ELSE 0 END
  WHERE id = p_participant_id;

  RETURN jsonb_build_object(
    'id', v_answer.id,
    'participant_id', v_answer.participant_id,
    'question_id', v_answer.question_id,
    'selected_answer', v_answer.selected_answer,
    'is_correct', v_answer.is_correct,
    'answered_at', v_answer.answered_at,
    'time_taken_seconds', v_answer.time_taken_seconds,
    'score_earned', v_answer.score_earned,
    'correct_answer', v_question.correct_answer,
    'fun_fact', v_question.fun_fact
  );
END;
$$;

GRANT EXECUTE ON FUNCTION submit_quiz_answer TO anon, authenticated;

-- ============================================================
-- COMPLETE QUIZ
-- ============================================================

CREATE OR REPLACE FUNCTION complete_quiz(p_participant_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_participant participants%ROWTYPE;
  v_completion_time DECIMAL;
BEGIN
  SELECT * INTO v_participant
  FROM participants
  WHERE id = p_participant_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Participant not found';
  END IF;

  IF v_participant.is_completed THEN
    RAISE EXCEPTION 'Quiz already completed';
  END IF;

  v_completion_time := EXTRACT(EPOCH FROM (NOW() - v_participant.started_at));

  UPDATE participants
  SET
    is_completed = TRUE,
    completed_at = NOW(),
    completion_time_seconds = v_completion_time
  WHERE id = p_participant_id
  RETURNING * INTO v_participant;

  PERFORM update_event_rankings(v_participant.event_id);

  RETURN row_to_json(v_participant)::jsonb;
END;
$$;

GRANT EXECUTE ON FUNCTION complete_quiz TO anon, authenticated;

-- ============================================================
-- DASHBOARD STATS (admin)
-- ============================================================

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
  IF auth.role() != 'authenticated' AND auth.role() != 'service_role' THEN
    RAISE EXCEPTION 'Unauthorized';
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

GRANT EXECUTE ON FUNCTION get_dashboard_stats TO authenticated, service_role;

-- ============================================================
-- STORAGE BUCKET FOR MEDIA
-- ============================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'media',
  'media',
  true,
  52428800,
  ARRAY[
    'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml',
    'video/mp4', 'video/webm', 'video/quicktime',
    'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4'
  ]
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read media files"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'media');

CREATE POLICY "Authenticated upload media files"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'media');

CREATE POLICY "Authenticated update media files"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'media');

CREATE POLICY "Authenticated delete media files"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'media');

-- ============================================================
-- REALTIME PUBLICATION
-- ============================================================

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'participants'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE participants;
  END IF;
END $$;
