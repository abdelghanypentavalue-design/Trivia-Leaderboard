import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dataClient } from '../lib/dataClient';
import type { QuestionFormData } from '../types';

export const questionKeys = {
  all: ['questions'] as const,
  byEvent: (eventId: string) => ['questions', 'event', eventId] as const,
  detail: (id: string) => ['questions', 'detail', id] as const,
};

export function useQuestions(eventId: string) {
  return useQuery({
    queryKey: questionKeys.byEvent(eventId),
    queryFn: () => dataClient.listQuestions(eventId),
    enabled: !!eventId,
  });
}

export function useCreateQuestion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ eventId, data }: { eventId: string; data: QuestionFormData }) =>
      dataClient.createQuestion(eventId, data),
    onSuccess: (_, { eventId }) => {
      qc.invalidateQueries({ queryKey: questionKeys.byEvent(eventId) });
    },
  });
}

export function useUpdateQuestion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id, data,
    }: {
      id: string; eventId: string; data: Partial<QuestionFormData>;
    }) => dataClient.updateQuestion(id, data),
    onSuccess: (_, { eventId }) => {
      qc.invalidateQueries({ queryKey: questionKeys.byEvent(eventId) });
    },
  });
}

export function useDeleteQuestion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, eventId }: { id: string; eventId: string }) =>
      dataClient.deleteQuestion(id).then(() => eventId),
    onSuccess: (_, { eventId }) => {
      qc.invalidateQueries({ queryKey: questionKeys.byEvent(eventId) });
    },
  });
}

export function useBulkImportQuestions() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      eventId,
      questions,
    }: {
      eventId: string;
      questions: QuestionFormData[];
    }) => dataClient.bulkImportQuestions(eventId, questions).then(() => eventId),
    onSuccess: (_, { eventId }) => {
      qc.invalidateQueries({ queryKey: questionKeys.byEvent(eventId) });
    },
  });
}
