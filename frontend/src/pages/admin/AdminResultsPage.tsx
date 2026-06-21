import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { BarChart3, ArrowRight } from 'lucide-react';
import { useEvents } from '../../hooks/useEvents';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { Loading } from '../../components/ui/Loading';
import type { Event } from '../../types';

export default function AdminResultsPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { data: events, isLoading } = useEvents();

  if (isLoading) return <AdminLayout><Loading /></AdminLayout>;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-display font-bold gradient-text">{t('results.title')}</h1>
          <p className="text-purple-400/60 text-sm mt-1">Select an event to view results</p>
        </div>

        {!events?.length ? (
          <div className="card text-center py-16">
            <BarChart3 size={48} className="mx-auto text-purple-500/30 mb-4" />
            <p className="text-purple-300/70">No events yet</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {events.map((event: Event) => (
              <motion.button
                key={event.id}
                whileHover={{ y: -3 }}
                onClick={() => navigate(`/admin/events/${event.id}/results`)}
                className="card text-left hover:border-purple-500/30 transition-all cursor-pointer"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-purple-100">{event.name}</h3>
                    <p className="text-xs text-purple-400/60 mt-0.5">/{event.slug}</p>
                  </div>
                  <span className={`badge-${event.status}`}>{event.status}</span>
                </div>
                <div className="flex items-center justify-end mt-4 text-purple-400 hover:text-purple-300 text-sm">
                  View Results <ArrowRight size={16} className="ml-1" />
                </div>
              </motion.button>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
