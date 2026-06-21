import { useQuery } from '@tanstack/react-query';
import { dataClient } from '../lib/dataClient';

export interface DashboardStats {
  total_events: number;
  active_events: number;
  total_participants: number;
  completed_participants: number;
}

export function useDashboardStats() {
  return useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => dataClient.getDashboardStats(),
    staleTime: 120_000,
    gcTime: 5 * 60_000,
  });
}
