import { useQuery, useMutation } from '@tanstack/react-query';
import { dataClient } from '../lib/dataClient';
import type { Answer, SubmitAnswerPayload, CorrectAnswer } from '../types';

interface SubmitAnswerResult extends Answer {
  correct_answer: CorrectAnswer;
  fun_fact?: string;
}

export function useLeaderboard(eventId: string) {
  return useQuery({
    queryKey: ['leaderboard', eventId],
    queryFn: () => dataClient.getLeaderboard(eventId),
    enabled: !!eventId,
    refetchInterval: 8000,
  });
}

export function useJoinEvent() {
  return useMutation({
    mutationFn: ({
      eventId,
      name,
      phone,
      assignedQuestionIds,
    }: {
      eventId: string;
      name: string;
      phone: string;
      assignedQuestionIds: string[];
    }) => dataClient.joinEvent(eventId, name, phone, assignedQuestionIds),
  });
}

export function useSubmitAnswer() {
  return useMutation({
    mutationFn: (payload: SubmitAnswerPayload & { time_per_question: number }) =>
      dataClient.submitAnswer(payload) as Promise<SubmitAnswerResult>,
  });
}

export function useCompleteQuiz() {
  return useMutation({
    mutationFn: (participantId: string) => dataClient.completeQuiz(participantId),
  });
}

export function useParticipantAnswers(participantId: string) {
  return useQuery({
    queryKey: ['answers', participantId],
    queryFn: () => dataClient.getParticipantAnswers(participantId),
    enabled: !!participantId,
  });
}

export function useEventResults(eventId: string) {
  return useQuery({
    queryKey: ['results', eventId],
    queryFn: () => dataClient.getEventResults(eventId),
    enabled: !!eventId,
  });
}

export function useEventAnalytics(eventId: string) {
  return useQuery({
    queryKey: ['analytics', eventId],
    queryFn: () => dataClient.getEventAnalytics(eventId),
    enabled: !!eventId,
  });
}
