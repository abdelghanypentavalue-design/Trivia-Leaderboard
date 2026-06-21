import { useQuery } from '@tanstack/react-query';
import { dataClient } from '../lib/dataClient';

export const quizQuestionKeys = {
  byEvent: (eventId: string) => ['quiz-questions', eventId] as const,
};

export function useQuizQuestions(eventId: string) {
  return useQuery({
    queryKey: quizQuestionKeys.byEvent(eventId),
    queryFn: () => dataClient.listQuizQuestions(eventId),
    enabled: !!eventId,
  });
}
