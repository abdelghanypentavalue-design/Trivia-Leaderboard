import { api } from './api';
import { getAdminAccessToken } from './auth';
import type {
  Event,
  EventFormData,
  Question,
  QuestionFormData,
  Participant,
  LeaderboardEntry,
  QuizQuestion,
  Answer,
  SubmitAnswerPayload,
  CorrectAnswer,
} from '../types';

export interface SubmitAnswerResult extends Answer {
  correct_answer: CorrectAnswer;
  fun_fact?: string;
}

async function withAuth<T>(fn: (token: string) => Promise<T>): Promise<T> {
  const token = await getAdminAccessToken();
  if (!token) throw new Error('Not authenticated');
  return fn(token);
}

export const dataClient = {
  // Events
  listEvents: () => api.get<Event[]>('/events'),
  getEvent: (id: string) => api.get<Event>(`/events/${id}`),
  getEventBySlug: (slug: string) => api.get<Event>(`/events/slug/${slug}`),
  createEvent: (data: EventFormData) =>
    withAuth((token) => api.post<Event>('/events', data, token)),
  updateEvent: (id: string, data: Partial<EventFormData>) =>
    withAuth((token) => api.put<Event>(`/events/${id}`, data, token)),
  deleteEvent: (id: string) =>
    withAuth((token) => api.delete(`/events/${id}`, token)),
  duplicateEvent: (id: string) =>
    withAuth((token) => api.post<Event>(`/events/${id}/duplicate`, {}, token)),
  archiveEvent: (id: string) =>
    withAuth((token) => api.post<Event>(`/events/${id}/archive`, {}, token)),

  // Questions
  listQuestions: (eventId: string) => api.get<Question[]>(`/events/${eventId}/questions`),
  listQuizQuestions: (eventId: string) => api.get<QuizQuestion[]>(`/events/${eventId}/quiz-questions`),
  createQuestion: (eventId: string, data: QuestionFormData) =>
    withAuth((token) => api.post<Question>(`/events/${eventId}/questions`, data, token)),
  updateQuestion: (id: string, data: Partial<QuestionFormData>) =>
    withAuth((token) => api.put<Question>(`/questions/${id}`, data, token)),
  deleteQuestion: (id: string) =>
    withAuth((token) => api.delete(`/questions/${id}`, token)),
  bulkImportQuestions: (eventId: string, questions: QuestionFormData[]) =>
    withAuth((token) =>
      api.post(`/events/${eventId}/questions/bulk`, { questions }, token)
    ),

  // Participants & quiz
  getLeaderboard: (eventId: string) => api.get<LeaderboardEntry[]>(`/events/${eventId}/leaderboard`),
  joinEvent: (eventId: string, name: string, phone: string, assignedQuestionIds: string[]) =>
    api.post<{ participant: Participant; isResuming: boolean }>(
      `/events/${eventId}/join`,
      { name, phone, assignedQuestionIds }
    ),
  submitAnswer: (payload: SubmitAnswerPayload & { time_per_question: number }) =>
    api.post<SubmitAnswerResult>('/quiz/submit-answer', {
      participant_id: payload.participant_id,
      question_id: payload.question_id,
      selected_answer: payload.selected_answer,
      time_taken_seconds: payload.time_taken_seconds,
      time_per_question: payload.time_per_question,
    }),
  completeQuiz: (participantId: string) =>
    api.post<Participant>('/quiz/complete', { participant_id: participantId }),
  getParticipantAnswers: (participantId: string) =>
    api.get(`/participants/${participantId}/answers`),

  // Admin
  getEventResults: (eventId: string) =>
    withAuth((token) => api.get<Participant[]>(`/events/${eventId}/participants`, token)),
  getEventAnalytics: (eventId: string) =>
    withAuth((token) => api.get<{
      total_participants: number;
      completed_participants: number;
      completion_rate: number;
      average_score: number;
      highest_score: number;
      most_missed_questions: Array<{
        question_id: string;
        question_text: string;
        miss_count: number;
        miss_rate: number;
      }>;
    }>(`/events/${eventId}/analytics`, token)),
  getDashboardStats: () =>
    withAuth((token) => api.get<{
      total_events: number;
      active_events: number;
      total_participants: number;
      completed_participants: number;
    }>('/dashboard/stats', token)),
};
