export type EventStatus = 'draft' | 'active' | 'archived' | 'completed';
export type QuestionType = 'text' | 'image' | 'video';
export type CorrectAnswer = 'a' | 'b' | 'c' | 'd';

export interface EventRow {
  id: string;
  slug: string;
  name: string;
  description?: string;
  logo_url?: string;
  cover_image_url?: string;
  background_video_url?: string;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  start_date?: string;
  end_date?: string;
  status: EventStatus;
  questions_per_player: number;
  time_per_question: number;
  archive_url?: string;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface QuestionRow {
  id: string;
  event_id: string;
  question_text: string;
  type: QuestionType;
  media_url?: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_answer: CorrectAnswer;
  fun_fact?: string;
  display_order: number;
  created_at: string;
}

export interface ParticipantRow {
  id: string;
  event_id: string;
  name: string;
  phone: string;
  started_at: string;
  completed_at?: string;
  current_question_index: number;
  assigned_question_ids: string[];
  total_score: number;
  correct_count: number;
  completion_time_seconds?: number;
  rank?: number;
  is_completed: boolean;
}

export interface AnswerRow {
  id: string;
  participant_id: string;
  question_id: string;
  selected_answer: string;
  is_correct: boolean;
  answered_at: string;
  time_taken_seconds: number;
  score_earned: number;
}

export interface DbSnapshot {
  events: EventRow[];
  questions: QuestionRow[];
  participants: ParticipantRow[];
  answers: AnswerRow[];
}
