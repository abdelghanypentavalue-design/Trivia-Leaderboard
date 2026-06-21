import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dataClient } from '../lib/dataClient';
import type { Event, EventFormData } from '../types';

export const eventKeys = {
  all: ['events'] as const,
  list: () => [...eventKeys.all, 'list'] as const,
  detail: (id: string) => [...eventKeys.all, 'detail', id] as const,
  bySlug: (slug: string) => [...eventKeys.all, 'slug', slug] as const,
};

export function useEvents() {
  return useQuery({
    queryKey: eventKeys.list(),
    queryFn: () => dataClient.listEvents(),
    staleTime: 60_000,
    gcTime: 5 * 60_000,
  });
}

export function useEvent(id: string) {
  return useQuery({
    queryKey: eventKeys.detail(id),
    queryFn: () => dataClient.getEvent(id),
    enabled: !!id,
    staleTime: 60_000,
  });
}

export function useEventBySlug(slug: string) {
  return useQuery({
    queryKey: eventKeys.bySlug(slug),
    queryFn: async (): Promise<Event | null> => {
      try {
        return await dataClient.getEventBySlug(slug);
      } catch {
        return null;
      }
    },
    enabled: !!slug,
    staleTime: 120_000,
  });
}

export function useCreateEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: EventFormData) => dataClient.createEvent(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: eventKeys.list() });
    },
  });
}

export function useUpdateEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<EventFormData> }) =>
      dataClient.updateEvent(id, data),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: eventKeys.list() });
      qc.invalidateQueries({ queryKey: eventKeys.detail(id) });
    },
  });
}

export function useDeleteEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => dataClient.deleteEvent(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: eventKeys.list() });
    },
  });
}

export function useDuplicateEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => dataClient.duplicateEvent(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: eventKeys.list() });
    },
  });
}

export function useArchiveEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => dataClient.archiveEvent(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: eventKeys.list() });
    },
  });
}
