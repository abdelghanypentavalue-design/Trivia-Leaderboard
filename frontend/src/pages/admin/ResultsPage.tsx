import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
  Users, CheckCircle, TrendingUp, Award, Download,
  Search, ArrowLeft,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useEvent } from '../../hooks/useEvents';
import { useEventResults, useEventAnalytics } from '../../hooks/useParticipants';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { StatCard } from '../../components/ui/Card';
import { Loading } from '../../components/ui/Loading';
import { formatTime, formatDateTime, getRankEmoji, ordinalRank, cn } from '../../lib/utils';
import type { Participant } from '../../types';

export default function ResultsPage() {
  const { id: eventId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { data: event } = useEvent(eventId || '');
  const { data: participants, isLoading } = useEventResults(eventId || '');
  const { data: analytics } = useEventAnalytics(eventId || '');

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'completed'>('all');

  const filtered = (participants || []).filter((p: Participant) => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.phone.includes(search);
    const matchFilter = filter === 'all' || p.is_completed;
    return matchSearch && matchFilter;
  });

  const exportExcel = async () => {
    const rows = filtered.map((p: Participant) => ({
      Name: p.name,
      Phone: p.phone,
      Score: p.total_score,
      'Correct Answers': p.correct_count,
      'Completion Time': p.completion_time_seconds ? formatTime(p.completion_time_seconds) : '—',
      Rank: p.rank || '—',
      Status: p.is_completed ? 'Completed' : 'In Progress',
      Joined: formatDateTime(p.started_at),
      Completed: p.completed_at ? formatDateTime(p.completed_at) : '—',
    }));

    const XLSX = await import('xlsx');
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'Results');
    XLSX.writeFile(wb, `${event?.slug || 'results'}-results.xlsx`);
  };

  if (isLoading) {
    return <AdminLayout><Loading /></AdminLayout>;
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4 flex-wrap">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-xl text-purple-400 hover:text-purple-200 hover:bg-purple-500/10 transition-all"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="flex-1">
            <h1 className="text-2xl font-display font-bold gradient-text">{t('results.title')}</h1>
            <p className="text-sm text-purple-400/60 mt-0.5">{event?.name}</p>
          </div>
          <Button
            variant="secondary"
            icon={<Download size={16} />}
            onClick={exportExcel}
          >
            {t('results.exportExcel')}
          </Button>
        </div>

        {/* Analytics Stats */}
        {analytics && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label={t('results.totalParticipants')}
              value={analytics.total_participants}
              icon={<Users size={20} />}
            />
            <StatCard
              label={t('results.completionRate')}
              value={`${analytics.completion_rate.toFixed(0)}%`}
              icon={<CheckCircle size={20} />}
            />
            <StatCard
              label={t('results.averageScore')}
              value={analytics.average_score.toFixed(0)}
              icon={<TrendingUp size={20} />}
            />
            <StatCard
              label={t('results.highestScore')}
              value={analytics.highest_score}
              icon={<Award size={20} />}
              color="gold"
            />
          </div>
        )}

        {/* Most missed questions */}
        {analytics?.most_missed_questions && analytics.most_missed_questions.length > 0 && (
          <div className="card">
            <h3 className="text-base font-semibold text-purple-200 mb-3">Most Missed Questions</h3>
            <div className="space-y-2">
              {analytics.most_missed_questions.map((q, i) => (
                <div key={q.question_id} className="flex items-center gap-3">
                  <span className="text-xs text-purple-400/60 w-4">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-purple-200 truncate">{q.question_text}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <div className="h-1.5 w-24 bg-purple-900/30 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-red-500 rounded-full"
                        style={{ width: `${q.miss_rate}%` }}
                      />
                    </div>
                    <span className="text-xs text-red-400 font-medium w-10 text-right">
                      {q.miss_rate.toFixed(0)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Table filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <Input
              placeholder="Search by name or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftIcon={<Search size={16} />}
            />
          </div>
          <div className="flex gap-2">
            {(['all', 'completed'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn(
                  'px-4 py-2 rounded-lg text-xs font-medium capitalize transition-all',
                  filter === f
                    ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                    : 'text-purple-400/60 hover:text-purple-300 hover:bg-purple-500/10'
                )}
              >
                {f === 'all' ? 'All' : 'Completed'}
              </button>
            ))}
          </div>
        </div>

        {/* Results Table */}
        <div className="card p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-purple-900/30">
                  <th className="text-left text-xs font-semibold text-purple-400/70 uppercase tracking-wider px-5 py-3">Rank</th>
                  <th className="text-left text-xs font-semibold text-purple-400/70 uppercase tracking-wider px-4 py-3">Name</th>
                  <th className="text-left text-xs font-semibold text-purple-400/70 uppercase tracking-wider px-4 py-3">Phone</th>
                  <th className="text-right text-xs font-semibold text-purple-400/70 uppercase tracking-wider px-4 py-3">Score</th>
                  <th className="text-right text-xs font-semibold text-purple-400/70 uppercase tracking-wider px-4 py-3">Correct</th>
                  <th className="text-right text-xs font-semibold text-purple-400/70 uppercase tracking-wider px-4 py-3">Time</th>
                  <th className="text-center text-xs font-semibold text-purple-400/70 uppercase tracking-wider px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p: Participant) => (
                  <motion.tr
                    key={p.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="border-b border-purple-900/15 hover:bg-purple-500/5 transition-colors"
                  >
                    <td className="px-5 py-3">
                      <span className="text-sm font-bold">
                        {p.rank ? (
                          p.rank <= 3 ? getRankEmoji(p.rank) : ordinalRank(p.rank)
                        ) : '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-sm font-medium text-white">{p.name}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-sm text-purple-300/70 font-mono">{p.phone}</p>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <p className="text-sm font-bold text-purple-300">{p.total_score}</p>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <p className="text-sm text-purple-300/70">{p.correct_count}</p>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <p className="text-sm text-purple-300/70">
                        {p.completion_time_seconds ? formatTime(p.completion_time_seconds) : '—'}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={p.is_completed ? 'badge-active' : 'badge-draft'}>
                        {p.is_completed ? 'Completed' : 'In Progress'}
                      </span>
                    </td>
                  </motion.tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center py-12 text-purple-400/50">
                      No participants found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
