import fs from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';
import type {
  AnswerRow,
  DbSnapshot,
  EventRow,
  EventStatus,
  ParticipantRow,
  QuestionRow,
} from './types';
import { calculateQuizScore, toQuizQuestion, updateEventRankings } from './quizLogic';

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

const EMPTY_DB: DbSnapshot = {
  events: [],
  questions: [],
  participants: [],
  answers: [],
};

function ensureDbFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(EMPTY_DB, null, 2), 'utf-8');
  }
}

function readDb(): DbSnapshot {
  ensureDbFile();
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(raw) as DbSnapshot;
  } catch {
    return structuredClone(EMPTY_DB);
  }
}

function writeDb(db: DbSnapshot) {
  ensureDbFile();
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
}

function mutate<T>(fn: (db: DbSnapshot) => T): T {
  const db = readDb();
  const result = fn(db);
  writeDb(db);
  return result;
}

export function listEvents(): EventRow[] {
  return readDb().events.sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export function getEvent(id: string): EventRow | null {
  return readDb().events.find((e) => e.id === id) ?? null;
}

export function getEventBySlug(slug: string): EventRow | null {
  return readDb().events.find((e) => e.slug === slug) ?? null;
}

export function createEvent(data: Omit<EventRow, 'id' | 'created_at' | 'updated_at' | 'is_archived'>): EventRow {
  const now = new Date().toISOString();
  const event: EventRow = {
    ...data,
    id: randomUUID(),
    is_archived: data.status === 'archived',
    created_at: now,
    updated_at: now,
  };
  mutate((db) => {
    db.events.push(event);
  });
  return event;
}

export function updateEvent(id: string, patch: Partial<EventRow>): EventRow {
  let updated!: EventRow;
  mutate((db) => {
    const idx = db.events.findIndex((e) => e.id === id);
    if (idx === -1) throw new Error('Event not found');
    updated = {
      ...db.events[idx]!,
      ...patch,
      id,
      updated_at: new Date().toISOString(),
    };
    if (patch.status === 'archived') updated.is_archived = true;
    db.events[idx] = updated;
  });
  return updated;
}

export function deleteEvent(id: string) {
  mutate((db) => {
    db.events = db.events.filter((e) => e.id !== id);
    db.questions = db.questions.filter((q) => q.event_id !== id);
    const pIds = db.participants.filter((p) => p.event_id === id).map((p) => p.id);
    db.participants = db.participants.filter((p) => p.event_id !== id);
    db.answers = db.answers.filter((a) => !pIds.includes(a.participant_id));
  });
}

export function duplicateEvent(id: string): EventRow {
  const db = readDb();
  const original = db.events.find((e) => e.id === id);
  if (!original) throw new Error('Event not found');

  const newEvent = createEvent({
    ...original,
    slug: `${original.slug}-copy-${Date.now()}`,
    name: `${original.name} (Copy)`,
    status: 'draft' as EventStatus,
  });

  const questions = db.questions.filter((q) => q.event_id === id);
  if (questions.length) {
    mutate((inner) => {
      for (const q of questions) {
        inner.questions.push({
          ...q,
          id: randomUUID(),
          event_id: newEvent.id,
          created_at: new Date().toISOString(),
        });
      }
    });
  }
  return newEvent;
}

export function listQuestions(eventId: string): QuestionRow[] {
  return readDb()
    .questions.filter((q) => q.event_id === eventId)
    .sort((a, b) => a.display_order - b.display_order);
}

export function createQuestion(eventId: string, data: Omit<QuestionRow, 'id' | 'event_id' | 'created_at'>): QuestionRow {
  const question: QuestionRow = {
    ...data,
    id: randomUUID(),
    event_id: eventId,
    created_at: new Date().toISOString(),
  };
  mutate((db) => db.questions.push(question));
  return question;
}

export function updateQuestion(id: string, patch: Partial<QuestionRow>): QuestionRow {
  let updated!: QuestionRow;
  mutate((db) => {
    const idx = db.questions.findIndex((q) => q.id === id);
    if (idx === -1) throw new Error('Question not found');
    updated = { ...db.questions[idx]!, ...patch, id };
    db.questions[idx] = updated;
  });
  return updated;
}

export function deleteQuestion(id: string) {
  mutate((db) => {
    db.questions = db.questions.filter((q) => q.id !== id);
    db.answers = db.answers.filter((a) => a.question_id !== id);
  });
}

export function bulkCreateQuestions(eventId: string, rows: Omit<QuestionRow, 'id' | 'event_id' | 'created_at'>[]) {
  mutate((db) => {
    for (const row of rows) {
      db.questions.push({
        ...row,
        id: randomUUID(),
        event_id: eventId,
        created_at: new Date().toISOString(),
      });
    }
  });
}

export function listQuizQuestions(eventId: string) {
  return listQuestions(eventId).map(toQuizQuestion);
}

export function getLeaderboard(eventId: string) {
  return readDb()
    .participants.filter((p) => p.event_id === eventId && p.is_completed)
    .sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999))
    .slice(0, 10)
    .map((p) => ({
      id: p.id,
      event_id: p.event_id,
      name: p.name,
      total_score: p.total_score,
      correct_count: p.correct_count,
      completion_time_seconds: p.completion_time_seconds,
      rank: p.rank,
      completed_at: p.completed_at,
    }));
}

export function joinEvent(eventId: string, name: string, phone: string, assignedQuestionIds: string[]) {
  const db = readDb();
  const existing = db.participants.find((p) => p.event_id === eventId && p.phone === phone);
  if (existing) return { participant: existing, isResuming: true };

  const participant: ParticipantRow = {
    id: randomUUID(),
    event_id: eventId,
    name,
    phone,
    started_at: new Date().toISOString(),
    current_question_index: 0,
    assigned_question_ids: assignedQuestionIds,
    total_score: 0,
    correct_count: 0,
    is_completed: false,
  };
  mutate((inner) => inner.participants.push(participant));
  return { participant, isResuming: false };
}

export function submitAnswer(
  participantId: string,
  questionId: string,
  selectedAnswer: string,
  timeTakenSeconds: number,
  timePerQuestion: number
) {
  return mutate((db) => {
    const pIdx = db.participants.findIndex((p) => p.id === participantId);
    if (pIdx === -1) throw new Error('Participant not found');
    const participant = db.participants[pIdx]!;
    if (participant.is_completed) throw new Error('Quiz already completed');
    if (!participant.assigned_question_ids.includes(questionId)) {
      throw new Error('Question not assigned to this participant');
    }
    if (db.answers.some((a) => a.participant_id === participantId && a.question_id === questionId)) {
      throw new Error('Question already answered');
    }

    const question = db.questions.find((q) => q.id === questionId);
    if (!question) throw new Error('Question not found');

    let isCorrect = false;
    let score = 0;
    if (selectedAnswer !== 'timeout') {
      isCorrect = selectedAnswer === question.correct_answer;
      if (isCorrect) score = calculateQuizScore(timeTakenSeconds, timePerQuestion);
    }

    const answer: AnswerRow = {
      id: randomUUID(),
      participant_id: participantId,
      question_id: questionId,
      selected_answer: selectedAnswer,
      is_correct: isCorrect,
      answered_at: new Date().toISOString(),
      time_taken_seconds: timeTakenSeconds,
      score_earned: score,
    };
    db.answers.push(answer);

    db.participants[pIdx] = {
      ...participant,
      current_question_index: participant.current_question_index + 1,
      total_score: participant.total_score + score,
      correct_count: participant.correct_count + (isCorrect ? 1 : 0),
    };

    return {
      ...answer,
      correct_answer: question.correct_answer,
      fun_fact: question.fun_fact,
    };
  });
}

export function completeQuiz(participantId: string): ParticipantRow {
  return mutate((db) => {
    const idx = db.participants.findIndex((p) => p.id === participantId);
    if (idx === -1) throw new Error('Participant not found');
    const participant = db.participants[idx]!;
    if (participant.is_completed) throw new Error('Quiz already completed');

    const completionTime =
      (Date.now() - new Date(participant.started_at).getTime()) / 1000;

    db.participants[idx] = {
      ...participant,
      is_completed: true,
      completed_at: new Date().toISOString(),
      completion_time_seconds: completionTime,
    };

    db.participants = updateEventRankings(db.participants, participant.event_id);
    return db.participants.find((p) => p.id === participantId)!;
  });
}

export function listParticipantAnswers(participantId: string) {
  return readDb()
    .answers.filter((a) => a.participant_id === participantId)
    .sort((a, b) => new Date(a.answered_at).getTime() - new Date(b.answered_at).getTime());
}

export function listEventParticipants(eventId: string) {
  return readDb()
    .participants.filter((p) => p.event_id === eventId)
    .sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999));
}

export function getDashboardStats() {
  const db = readDb();
  return {
    total_events: db.events.length,
    active_events: db.events.filter((e) => e.status === 'active').length,
    total_participants: db.participants.length,
    completed_participants: db.participants.filter((p) => p.is_completed).length,
  };
}

export function getEventAnalytics(eventId: string) {
  const db = readDb();
  const participants = db.participants.filter((p) => p.event_id === eventId);
  const pIds = new Set(participants.map((p) => p.id));
  const answers = db.answers.filter((a) => pIds.has(a.participant_id));
  const completed = participants.filter((p) => p.is_completed);

  const totalScore = completed.reduce((s, p) => s + p.total_score, 0);
  const highestScore = completed.reduce((m, p) => Math.max(m, p.total_score), 0);

  const missMap = new Map<string, { text: string; count: number; total: number }>();
  for (const a of answers) {
    const q = db.questions.find((x) => x.id === a.question_id);
    const curr = missMap.get(a.question_id) || { text: q?.question_text || '', count: 0, total: 0 };
    curr.total++;
    if (!a.is_correct) curr.count++;
    missMap.set(a.question_id, curr);
  }

  const mostMissed = Array.from(missMap.entries())
    .map(([id, v]) => ({
      question_id: id,
      question_text: v.text,
      miss_count: v.count,
      miss_rate: v.total > 0 ? (v.count / v.total) * 100 : 0,
    }))
    .sort((a, b) => b.miss_rate - a.miss_rate)
    .slice(0, 5);

  return {
    total_participants: participants.length,
    completed_participants: completed.length,
    completion_rate: participants.length > 0 ? (completed.length / participants.length) * 100 : 0,
    average_score: completed.length > 0 ? totalScore / completed.length : 0,
    highest_score: highestScore,
    most_missed_questions: mostMissed,
  };
}
