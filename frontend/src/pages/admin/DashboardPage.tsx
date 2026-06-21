import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Calendar, Users, Trophy, TrendingUp, Plus, ArrowRight } from 'lucide-react';
import { useEvents } from '../../hooks/useEvents';
import { useDashboardStats } from '../../hooks/useDashboardStats';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { StatCard } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Loading } from '../../components/ui/Loading';
import type { Event } from '../../types';

export default function DashboardPage() {
  const { t } = useTranslation();
  const { data: events, isLoading } = useEvents();
  const { data: stats } = useDashboardStats();

  const totalEvents = stats?.total_events ?? events?.length ?? 0;
  const activeEvents = stats?.active_events ?? events?.filter((e: Event) => e.status === 'active').length ?? 0;
  const totalParticipants = stats?.total_participants ?? 0;
  const completedParticipants = stats?.completed_participants ?? 0;

  if (isLoading) {
    return (
      <AdminLayout>
        <Loading />
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-display font-bold gradient-text">
              {t('dashboard.title')}
            </h1>
            <p className="text-purple-400/70 mt-1 text-sm">
              {t('dashboard.welcome')}, Administrator 👋
            </p>
          </div>
          <Link to="/admin/events/new">
            <Button variant="primary" icon={<Plus size={18} />}>
              {t('events.create')}
            </Button>
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label={t('dashboard.totalEvents')}
            value={totalEvents}
            icon={<Calendar size={20} />}
          />
          <StatCard
            label={t('dashboard.activeEvents')}
            value={activeEvents}
            icon={<TrendingUp size={20} />}
          />
          <StatCard
            label={t('dashboard.totalParticipants')}
            value={totalParticipants}
            icon={<Users size={20} />}
          />
          <StatCard
            label={t('dashboard.completions')}
            value={completedParticipants}
            icon={<Trophy size={20} />}
            color="gold"
          />
        </div>

        {/* Recent Events */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-purple-100">Recent Events</h2>
            <Link to="/admin/events" className="text-sm text-purple-400 hover:text-purple-300 flex items-center gap-1">
              View all <ArrowRight size={14} />
            </Link>
          </div>

          {!events?.length ? (
            <div className="card text-center py-12">
              <Calendar size={40} className="mx-auto text-purple-500/40 mb-3" />
              <p className="text-purple-300/70 mb-4">{t('events.empty')}</p>
              <p className="text-purple-400/50 text-sm mb-6">{t('events.emptyDesc')}</p>
              <Link to="/admin/events/new">
                <Button variant="primary" size="sm" icon={<Plus size={16} />}>
                  {t('events.create')}
                </Button>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {events.slice(0, 6).map((event: Event) => (
                <div
                  key={event.id}
                  className="card hover:border-purple-500/30 transition-all"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-purple-100 truncate">{event.name}</h3>
                      <p className="text-xs text-purple-400/60 mt-0.5">/{event.slug}</p>
                    </div>
                    <span className={`badge-${event.status} ml-2 flex-shrink-0`}>
                      {event.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-4">
                    <Link to={`/admin/events/${event.id}`} className="flex-1">
                      <Button variant="secondary" size="sm" className="w-full">
                        {t('events.editEvent')}
                      </Button>
                    </Link>
                    <Link to={`/admin/events/${event.id}/results`}>
                      <Button variant="ghost" size="sm">
                        <ArrowRight size={16} />
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
