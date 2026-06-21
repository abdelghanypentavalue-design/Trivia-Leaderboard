// ============================================================
// Shutter Studio Trivia Arena - Core TypeScript Types
// ============================================================

export type EventStatus = 'draft' | 'active' | 'archived' | 'completed';
export type QuestionType = 'text' | 'image' | 'video';
export type AudioSoundType = 'countdown' | 'correct' | 'wrong' | 'leaderboard' | 'celebration';
export type CorrectAnswer = 'a' | 'b' | 'c' | 'd';

// ============================================================
// EVENT
// ============================================================

export interface Event {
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
  // Computed
  _question_count?: number;
  _participant_count?: number;
}

export interface EventFormData {
  name: string;
  slug: string;
  description: string;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  start_date: string;
  end_date: string;
  status: EventStatus;
  questions_per_player: number;
  time_per_question: number;
  logo_url?: string;
  cover_image_url?: string;
  background_video_url?: string;
}

// ============================================================
// QUESTION
// ============================================================

export interface Question {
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

/** Question shown to participants — correct_answer is never exposed */
export interface QuizQuestion {
  id: string;
  event_id: string;
  question_text: string;
  type: QuestionType;
  media_url?: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  display_order: number;
  created_at: string;
}

export interface QuestionFormData {
  question_text: string;
  type: QuestionType;
  media_url?: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_answer: CorrectAnswer;
  fun_fact?: string;
  display_order?: number;
}

export interface QuestionOption {
  key: CorrectAnswer;
  text: string;
}

// ============================================================
// PARTICIPANT
// ============================================================

export interface Participant {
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

export interface JoinEventPayload {
  event_slug: string;
  name: string;
  phone: string;
}

// ============================================================
// ANSWER
// ============================================================

export interface Answer {
  id: string;
  participant_id: string;
  question_id: string;
  selected_answer?: CorrectAnswer | 'timeout';
  is_correct: boolean;
  answered_at: string;
  time_taken_seconds?: number;
  score_earned: number;
}

export interface SubmitAnswerPayload {
  participant_id: string;
  question_id: string;
  selected_answer: CorrectAnswer | 'timeout';
  time_taken_seconds: number;
}

// ============================================================
// LEADERBOARD
// ============================================================

export interface LeaderboardEntry {
  id: string;
  event_id: string;
  name: string;
  phone?: string;
  total_score: number;
  correct_count: number;
  completion_time_seconds?: number;
  rank: number;
  completed_at?: string;
}

// ============================================================
// AUDIO
// ============================================================

export interface AudioSetting {
  id: string;
  event_id: string;
  sound_type: AudioSoundType;
  audio_url: string;
}

// ============================================================
// ANALYTICS
// ============================================================

export interface EventAnalytics {
  total_participants: number;
  completed_participants: number;
  completion_rate: number;
  average_score: number;
  highest_score: number;
  average_correct: number;
  most_missed_questions: MissedQuestion[];
  participation_by_day: DayStats[];
}

export interface MissedQuestion {
  question_id: string;
  question_text: string;
  miss_count: number;
  miss_rate: number;
}

export interface DayStats {
  date: string;
  count: number;
}

// ============================================================
// QUIZ STATE (Zustand)
// ============================================================

export interface QuizState {
  participant: Participant | null;
  event: Event | null;
  questions: QuizQuestion[];
  currentQuestionIndex: number;
  answers: Record<string, Answer>;
  timeRemaining: number;
  isAnswered: boolean;
  selectedAnswer: CorrectAnswer | null;
  showFunFact: boolean;
  funFact: string | null;
  isCompleted: boolean;
  // Actions
  setParticipant: (p: Participant) => void;
  setEvent: (e: Event) => void;
  setQuestions: (q: QuizQuestion[]) => void;
  setCurrentQuestionIndex: (i: number) => void;
  recordAnswer: (answer: Answer) => void;
  setTimeRemaining: (t: number) => void;
  setIsAnswered: (v: boolean) => void;
  setSelectedAnswer: (a: CorrectAnswer | null) => void;
  setShowFunFact: (v: boolean) => void;
  setFunFact: (f: string | null) => void;
  setIsCompleted: (v: boolean) => void;
  reset: () => void;
}

// ============================================================
// AUTH STATE (Zustand)
// ============================================================

export interface AuthState {
  isAuthenticated: boolean;
  adminUser: AdminUser | null;
  setAuth: (user: AdminUser) => void;
  clearAuth: () => void;
}

export interface AdminUser {
  id: string;
  email: string;
  access_token: string;
  role: 'admin';
}

// ============================================================
// UI STATE (Zustand)
// ============================================================

export interface UIState {
  language: 'en' | 'ar';
  sidebarOpen: boolean;
  setLanguage: (l: 'en' | 'ar') => void;
  setSidebarOpen: (v: boolean) => void;
}

// ============================================================
// API RESPONSE
// ============================================================

export interface ApiResponse<T> {
  data: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

// ============================================================
// EXCEL IMPORT
// ============================================================

export interface ExcelQuestionRow {
  question: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_answer: string;
  fun_fact?: string;
  media_url?: string;
  type?: string;
}

// ============================================================
// SCREEN MODE
// ============================================================

export interface ScreenEvent {
  event: Event;
  leaderboard: LeaderboardEntry[];
  recent_joins: RecentJoin[];
}

export interface RecentJoin {
  participant_id: string;
  name: string;
  joined_at: string;
}
