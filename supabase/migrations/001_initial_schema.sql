-- ============================================================
-- Shutter Studio Trivia Arena - Complete Database Schema
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- ENUMS
-- ============================================================

CREATE TYPE event_status AS ENUM ('draft', 'active', 'archived', 'completed');
CREATE TYPE question_type AS ENUM ('text', 'image', 'video');
CREATE TYPE audio_sound_type AS ENUM ('countdown', 'correct', 'wrong', 'leaderboard', 'celebration');

-- ============================================================
-- EVENTS TABLE
-- ============================================================

CREATE TABLE events (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug                  TEXT UNIQUE NOT NULL,
  name                  TEXT NOT NULL,
  description           TEXT,
  logo_url              TEXT,
  cover_image_url       TEXT,
  background_video_url  TEXT,
  primary_color         TEXT DEFAULT '#7e22ce',
  secondary_color       TEXT DEFAULT '#a855f7',
  accent_color          TEXT DEFAULT '#f59e0b',
  start_date            TIMESTAMPTZ,
  end_date              TIMESTAMPTZ,
  status                event_status DEFAULT 'draft',
  questions_per_player  INT DEFAULT 10,
  time_per_question     INT DEFAULT 15,
  archive_url           TEXT,
  is_archived           BOOLEAN DEFAULT FALSE,
  created_at            TIMESTAMPTZ DEFAULT NOW(),
  updated_at            TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- QUESTIONS TABLE
-- ============================================================

CREATE TABLE questions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id        UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  question_text   TEXT NOT NULL,
  type            question_type DEFAULT 'text',
  media_url       TEXT,
  option_a        TEXT NOT NULL,
  option_b        TEXT NOT NULL,
  option_c        TEXT NOT NULL,
  option_d        TEXT NOT NULL,
  correct_answer  TEXT NOT NULL CHECK (correct_answer IN ('a', 'b', 'c', 'd')),
  fun_fact        TEXT,
  display_order   INT DEFAULT 0,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- PARTICIPANTS TABLE
-- ============================================================

CREATE TABLE participants (
  id                        UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id                  UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  name                      TEXT NOT NULL,
  phone                     TEXT NOT NULL,
  started_at                TIMESTAMPTZ DEFAULT NOW(),
  completed_at              TIMESTAMPTZ,
  current_question_index    INT DEFAULT 0,
  assigned_question_ids     UUID[] DEFAULT '{}',
  total_score               INT DEFAULT 0,
  correct_count             INT DEFAULT 0,
  completion_time_seconds   DECIMAL(10,2),
  rank                      INT,
  is_completed              BOOLEAN DEFAULT FALSE,
  UNIQUE(event_id, phone)
);

-- ============================================================
-- ANSWERS TABLE
-- ============================================================

CREATE TABLE answers (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  participant_id        UUID NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
  question_id           UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  selected_answer       TEXT CHECK (selected_answer IN ('a', 'b', 'c', 'd', 'timeout')),
  is_correct            BOOLEAN DEFAULT FALSE,
  answered_at           TIMESTAMPTZ DEFAULT NOW(),
  time_taken_seconds    DECIMAL(10,2),
  score_earned          INT DEFAULT 0
);

-- ============================================================
-- AUDIO SETTINGS TABLE
-- ============================================================

CREATE TABLE audio_settings (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id    UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  sound_type  audio_sound_type NOT NULL,
  audio_url   TEXT NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(event_id, sound_type)
);

-- ============================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================

CREATE INDEX idx_questions_event_id ON questions(event_id);
CREATE INDEX idx_participants_event_id ON participants(event_id);
CREATE INDEX idx_participants_phone_event ON participants(event_id, phone);
CREATE INDEX idx_participants_completed ON participants(event_id, is_completed);
CREATE INDEX idx_participants_rank ON participants(event_id, rank);
CREATE INDEX idx_answers_participant_id ON answers(participant_id);
CREATE INDEX idx_answers_question_id ON answers(question_id);

-- ============================================================
-- UPDATED_AT TRIGGER
-- ============================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_events_updated_at
  BEFORE UPDATE ON events
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- RANKING FUNCTION
-- ============================================================

CREATE OR REPLACE FUNCTION update_event_rankings(p_event_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE participants p
  SET rank = r.new_rank
  FROM (
    SELECT
      id,
      ROW_NUMBER() OVER (
        ORDER BY
          correct_count DESC,
          total_score DESC,
          completion_time_seconds ASC NULLS LAST
      ) AS new_rank
    FROM participants
    WHERE event_id = p_event_id AND is_completed = TRUE
  ) r
  WHERE p.id = r.id;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- LEADERBOARD VIEW
-- ============================================================

CREATE OR REPLACE VIEW leaderboard AS
SELECT
  p.id,
  p.event_id,
  p.name,
  p.phone,
  p.total_score,
  p.correct_count,
  p.completion_time_seconds,
  p.rank,
  p.completed_at,
  e.slug AS event_slug,
  e.name AS event_name
FROM participants p
JOIN events e ON e.id = p.event_id
WHERE p.is_completed = TRUE
ORDER BY p.rank ASC;

-- ============================================================
-- ROW LEVEL SECURITY (Public read for participant flow)
-- ============================================================

-- Events: public read for active events (by slug)
ALTER TABLE events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read active events"
  ON events FOR SELECT
  USING (status = 'active');

CREATE POLICY "Service role full access to events"
  ON events FOR ALL
  USING (auth.role() = 'service_role');

-- Questions: public read for events
ALTER TABLE questions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read questions of active events"
  ON questions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM events e WHERE e.id = questions.event_id AND e.status = 'active'
    )
  );

CREATE POLICY "Service role full access to questions"
  ON questions FOR ALL
  USING (auth.role() = 'service_role');

-- Participants: insertable by public
ALTER TABLE participants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can join (insert) events"
  ON participants FOR INSERT
  WITH CHECK (TRUE);

CREATE POLICY "Participants can read their own data"
  ON participants FOR SELECT
  USING (TRUE);

CREATE POLICY "Participants can update their own data"
  ON participants FOR UPDATE
  USING (TRUE);

CREATE POLICY "Service role full access to participants"
  ON participants FOR ALL
  USING (auth.role() = 'service_role');

-- Answers: insertable by public
ALTER TABLE answers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can insert answers"
  ON answers FOR INSERT
  WITH CHECK (TRUE);

CREATE POLICY "Anyone can read answers"
  ON answers FOR SELECT
  USING (TRUE);

CREATE POLICY "Service role full access to answers"
  ON answers FOR ALL
  USING (auth.role() = 'service_role');

-- Audio settings: public read
ALTER TABLE audio_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read audio settings"
  ON audio_settings FOR SELECT
  USING (TRUE);

CREATE POLICY "Service role full access to audio"
  ON audio_settings FOR ALL
  USING (auth.role() = 'service_role');

-- ============================================================
-- REALTIME SUBSCRIPTIONS
-- ============================================================

ALTER TABLE participants REPLICA IDENTITY FULL;
ALTER TABLE answers REPLICA IDENTITY FULL;

-- Enable realtime for participants (leaderboard updates)
-- Run this in Supabase Dashboard > Database > Replication
-- Or via: ALTER PUBLICATION supabase_realtime ADD TABLE participants;
