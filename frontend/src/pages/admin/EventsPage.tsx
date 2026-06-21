import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
  Plus, Search, Filter, Edit, Trash2, Copy, Archive,
  Calendar, BarChart2, QrCode, ExternalLink, Monitor, MoreVertical,
} from 'lucide-react';
import { useEvents, useDeleteEvent, useDuplicateEvent, useArchiveEvent } from '../../hooks/useEvents';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Loading } from '../../components/ui/Loading';
import { Modal } from '../../components/ui/Modal';
import { QRCodeModal } from '../../components/events/QRCodeModal';
import { cn, formatDate, getEventUrl } from '../../lib/utils';
import type { Event } from '../../types';
import toast from 'react-hot-toast';

const STATUS_FILTERS = ['all', 'active', 'draft', 'archived', 'completed'];

export default function EventsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: events, isLoading } = useEvents();
  const deleteEvent = useDeleteEvent();
  const duplicateEvent = useDuplicateEvent();
  const archiveEvent = useArchiveEvent();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [deleteTarget, setDeleteTarget] = useState<Event | null>(null);
  const [qrTarget, setQrTarget] = useState<Event | null>(null);
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  const filtered = (events || []).filter((e: Event) => {
    const matchSearch = e.name.toLowerCase().includes(search.toLowerCase()) ||
      e.slug.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || e.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteEvent.mutateAsync(deleteTarget.id);
      toast.success('Event deleted');
      setDeleteTarget(null);
    } catch {
      toast.error('Failed to delete event');
    }
  };

  const handleDuplicate = async (id: string) => {
    try {
      await duplicateEvent.mutateAsync(id);
      toast.success('Event duplicated!');
    } catch {
      toast.error('Failed to duplicate event');
    }
  };

  const handleArchive = async (id: string) => {
    try {
      await archiveEvent.mutateAsync(id);
      toast.success('Event archived');
    } catch {
      toast.error('Failed to archive event');
    }
  };

  const copyLink = (slug: string) => {
    navigator.clipboard.writeText(getEventUrl(slug));
    toast.success('Link copied!');
  };

  if (isLoading) {
    return (
      <AdminLayout>
        <Loading />
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold gradient-text">{t('events.title')}</h1>
            <p className="text-purple-400/60 text-sm mt-1">{filtered.length} events</p>
          </div>
          <Link to="/admin/events/new">
            <Button variant="primary" icon={<Plus size={18} />}>
              {t('events.create')}
            </Button>
          </Link>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <Input
              placeholder={t('search') + ' events...'}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftIcon={<Search size={16} />}
            />
          </div>
          <div className="flex gap-2">
            {STATUS_FILTERS.map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={cn(
                  'px-3 py-2 rounded-lg text-xs font-medium capitalize transition-all',
                  statusFilter === s
                    ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                    : 'text-purple-400/60 hover:text-purple-300 hover:bg-purple-500/10'
                )}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Events Grid */}
        {filtered.length === 0 ? (
          <div className="card text-center py-16">
            <Calendar size={48} className="mx-auto text-purple-500/30 mb-4" />
            <p className="text-purple-300/70 text-lg mb-2">{t('events.empty')}</p>
            <p className="text-purple-400/50 text-sm mb-6">{t('events.emptyDesc')}</p>
            <Link to="/admin/events/new">
              <Button variant="primary" icon={<Plus size={16} />}>
                {t('events.create')}
              </Button>
            </Link>
          </div>
        ) : (
          <motion.div
            className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"
            initial="hidden"
            animate="show"
            variants={{ show: { transition: { staggerChildren: 0.05 } } }}
          >
            {filtered.map((event: Event) => (
              <motion.div
                key={event.id}
                variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }}
                className="card hover:border-purple-500/30 transition-all group relative"
              >
                {/* Status badge */}
                <div className="flex items-start justify-between mb-4">
                  <span className={`badge-${event.status}`}>{event.status}</span>
                  {/* More menu */}
                  <div className="relative">
                    <button
                      onClick={() => setOpenMenu(openMenu === event.id ? null : event.id)}
                      className="p-1.5 rounded-lg text-purple-400/50 hover:text-purple-300 hover:bg-purple-500/10 transition-all"
                    >
                      <MoreVertical size={16} />
                    </button>
                    {openMenu === event.id && (
                      <motion.div
                        initial={{ opacity: 0, y: -5 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="absolute right-0 top-8 w-48 glass-strong rounded-xl border border-purple-500/20 shadow-2xl z-20 py-1"
                      >
                        {[
                          { label: t('events.editEvent'), icon: Edit, onClick: () => navigate(`/admin/events/${event.id}`) },
                          { label: t('events.manageQuestions'), icon: Filter, onClick: () => navigate(`/admin/events/${event.id}/questions`) },
                          { label: t('events.viewResults'), icon: BarChart2, onClick: () => navigate(`/admin/events/${event.id}/results`) },
                          { label: t('events.duplicate'), icon: Copy, onClick: () => handleDuplicate(event.id) },
                          { label: t('events.copyLink'), icon: ExternalLink, onClick: () => copyLink(event.slug) },
                          { label: 'QR Code', icon: QrCode, onClick: () => setQrTarget(event) },
                          { label: t('events.openScreen'), icon: Monitor, onClick: () => window.open(`/screen/${event.slug}`, '_blank') },
                          { label: t('events.archive'), icon: Archive, onClick: () => handleArchive(event.id) },
                          { label: t('delete'), icon: Trash2, onClick: () => setDeleteTarget(event), danger: true },
                        ].map(({ label, icon: Icon, onClick, danger }) => (
                          <button
                            key={label}
                            onClick={() => { onClick(); setOpenMenu(null); }}
                            className={cn(
                              'w-full flex items-center gap-2.5 px-4 py-2 text-sm transition-all',
                              danger
                                ? 'text-red-400 hover:bg-red-500/10'
                                : 'text-purple-300 hover:bg-purple-500/10'
                            )}
                          >
                            <Icon size={14} />
                            {label}
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </div>
                </div>

                {/* Event info */}
                <div className="mb-4">
                  <h3 className="font-semibold text-purple-100 text-lg mb-1">{event.name}</h3>
                  <p className="text-xs text-purple-400/60 font-mono">/{event.slug}</p>
                  {event.description && (
                    <p className="text-sm text-purple-300/60 mt-2 line-clamp-2">{event.description}</p>
                  )}
                </div>

                {/* Dates */}
                {(event.start_date || event.end_date) && (
                  <div className="flex items-center gap-2 text-xs text-purple-400/60 mb-4">
                    <Calendar size={12} />
                    {event.start_date && <span>{formatDate(event.start_date)}</span>}
                    {event.end_date && <><span>→</span><span>{formatDate(event.end_date)}</span></>}
                  </div>
                )}

                {/* Color swatch */}
                <div className="flex items-center gap-2 mb-4">
                  <div
                    className="w-5 h-5 rounded-full border border-white/20"
                    style={{ backgroundColor: event.primary_color }}
                  />
                  <div
                    className="w-5 h-5 rounded-full border border-white/20"
                    style={{ backgroundColor: event.secondary_color }}
                  />
                </div>

                {/* Quick actions */}
                <div className="flex gap-2 pt-4 border-t border-purple-900/20">
                  <Link to={`/admin/events/${event.id}`} className="flex-1">
                    <Button variant="secondary" size="sm" className="w-full" icon={<Edit size={14} />}>
                      {t('edit')}
                    </Button>
                  </Link>
                  <button
                    onClick={() => setQrTarget(event)}
                    className="p-2 rounded-lg border border-purple-500/20 text-purple-400 hover:text-purple-300 hover:bg-purple-500/10 transition-all"
                  >
                    <QrCode size={16} />
                  </button>
                  <button
                    onClick={() => window.open(`/screen/${event.slug}`, '_blank')}
                    className="p-2 rounded-lg border border-purple-500/20 text-purple-400 hover:text-purple-300 hover:bg-purple-500/10 transition-all"
                  >
                    <Monitor size={16} />
                  </button>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}

        {/* Delete Confirm Modal */}
        <Modal
          isOpen={!!deleteTarget}
          onClose={() => setDeleteTarget(null)}
          title="Delete Event"
          size="sm"
        >
          <div className="text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto">
              <Trash2 size={28} className="text-red-400" />
            </div>
            <p className="text-purple-200">{t('events.deleteConfirm')}</p>
            <p className="text-sm text-purple-400/70 font-semibold">"{deleteTarget?.name}"</p>
            <p className="text-xs text-red-400/70">This action cannot be undone.</p>
            <div className="flex gap-3 mt-6">
              <Button variant="secondary" className="flex-1" onClick={() => setDeleteTarget(null)}>
                {t('cancel')}
              </Button>
              <Button
                variant="danger"
                className="flex-1"
                loading={deleteEvent.isPending}
                onClick={handleDelete}
              >
                {t('delete')}
              </Button>
            </div>
          </div>
        </Modal>

        {/* QR Code Modal */}
        {qrTarget && (
          <QRCodeModal
            event={qrTarget}
            isOpen={!!qrTarget}
            onClose={() => setQrTarget(null)}
          />
        )}
      </div>
    </AdminLayout>
  );
}
