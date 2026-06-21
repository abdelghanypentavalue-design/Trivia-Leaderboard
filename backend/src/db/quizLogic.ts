import type { ParticipantRow, QuestionRow } from './types';

export function calculateQuizScore(timeTaken: number, totalTime: number): number {
  if (timeTaken < 0 || totalTime <= 0) return 0;
  const speedBonus = Math.floor(((totalTime - timeTaken) / totalTime) * 50);
  return 100 + Math.max(0, speedBonus);
}

export function updateEventRankings(participants: ParticipantRow[], eventId: string): ParticipantRow[] {
  const completed = participants
    .filter((p) => p.event_id === eventId && p.is_completed)
    .sort((a, b) => {
      if (b.correct_count !== a.correct_count) return b.correct_count - a.correct_count;
      if (b.total_score !== a.total_score) return b.total_score - a.total_score;
      const aTime = a.completion_time_seconds ?? Infinity;
      const bTime = b.completion_time_seconds ?? Infinity;
      return aTime - bTime;
    });

  const rankMap = new Map(completed.map((p, i) => [p.id, i + 1]));

  return participants.map((p) =>
    p.event_id === eventId && rankMap.has(p.id)
      ? { ...p, rank: rankMap.get(p.id) }
      : p
  );
}

export function toQuizQuestion(q: QuestionRow) {
  const { correct_answer: _c, fun_fact: _f, ...rest } = q;
  return rest;
}
