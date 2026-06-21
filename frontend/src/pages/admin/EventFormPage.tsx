import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Wand2 } from 'lucide-react';
import { useEvent, useCreateEvent, useUpdateEvent } from '../../hooks/useEvents';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { Button } from '../../components/ui/Button';
import { Input, Textarea, Select } from '../../components/ui/Input';
import { MediaUploadField } from '../../components/ui/MediaUploadField';
import { EventLinksPanel } from '../../components/ui/EventLinksPanel';
import { generateSlug } from '../../lib/utils';
import type { EventFormData } from '../../types';
import toast from 'react-hot-toast';

const STATUS_OPTIONS = [
  { value: 'draft', label: 'Draft' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
  { value: 'archived', label: 'Archived' },
];

const defaultForm: EventFormData = {
  name: '',
  slug: '',
  description: '',
  primary_color: '#7e22ce',
  secondary_color: '#a855f7',
  accent_color: '#f59e0b',
  start_date: '',
  end_date: '',
  status: 'draft',
  questions_per_player: 10,
  time_per_question: 15,
  logo_url: '',
  cover_image_url: '',
  background_video_url: '',
};

export default function EventFormPage() {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditing = !!id;

  const { data: existingEvent } = useEvent(id || '');
  const createEvent = useCreateEvent();
  const updateEvent = useUpdateEvent();

  const [form, setForm] = useState<EventFormData>(defaultForm);
  const [errors, setErrors] = useState<Partial<Record<keyof EventFormData, string>>>({});
  const [slugManual, setSlugManual] = useState(false);

  useEffect(() => {
    if (existingEvent && isEditing) {
      setForm({
        name: existingEvent.name || '',
        slug: existingEvent.slug || '',
        description: existingEvent.description || '',
        primary_color: existingEvent.primary_color || '#7e22ce',
        secondary_color: existingEvent.secondary_color || '#a855f7',
        accent_color: existingEvent.accent_color || '#f59e0b',
        start_date: existingEvent.start_date ? existingEvent.start_date.slice(0, 16) : '',
        end_date: existingEvent.end_date ? existingEvent.end_date.slice(0, 16) : '',
        status: existingEvent.status,
        questions_per_player: existingEvent.questions_per_player || 10,
        time_per_question: existingEvent.time_per_question || 15,
        logo_url: existingEvent.logo_url || '',
        cover_image_url: existingEvent.cover_image_url || '',
        background_video_url: existingEvent.background_video_url || '',
      });
      setSlugManual(true);
    }
  }, [existingEvent, isEditing]);

  const updateField = <K extends keyof EventFormData>(key: K, value: EventFormData[K]) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'name' && !slugManual) {
        next.slug = generateSlug(value as string);
      }
      return next;
    });
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const validate = () => {
    const errs: Partial<Record<keyof EventFormData, string>> = {};
    if (!form.name.trim()) errs.name = 'Event name is required';
    if (!form.slug.trim()) errs.slug = 'Slug is required';
    if (!/^[a-z0-9-]+$/.test(form.slug)) errs.slug = 'Slug must be lowercase letters, numbers, and hyphens only';
    if (form.questions_per_player < 1 || form.questions_per_player > 100)
      errs.questions_per_player = 'Must be between 1 and 100' as unknown as never;
    if (form.time_per_question < 5 || form.time_per_question > 120)
      errs.time_per_question = 'Must be between 5 and 120 seconds' as unknown as never;
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    try {
      if (isEditing && id) {
        await updateEvent.mutateAsync({ id, data: form });
        toast.success('Event updated!');
      } else {
        const created = await createEvent.mutateAsync(form);
        toast.success('Event created!');
        navigate(`/admin/events/${created.id}/questions`);
        return;
      }
      navigate('/admin/events');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save event';
      toast.error(msg.includes('duplicate') ? 'Slug already exists. Choose a different slug.' : msg);
    }
  };

  const isSaving = createEvent.isPending || updateEvent.isPending;

  return (
    <AdminLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-xl text-purple-400 hover:text-purple-200 hover:bg-purple-500/10 transition-all"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl font-display font-bold gradient-text">
              {isEditing ? t('events.editEvent') : t('events.create')}
            </h1>
            {isEditing && (
              <p className="text-sm text-purple-400/60 mt-0.5">/{form.slug}</p>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Info */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="card space-y-5"
          >
            <h2 className="text-base font-semibold text-purple-200 border-b border-purple-900/30 pb-3">
              Basic Information
            </h2>

            <Input
              label={t('events.name')}
              value={form.name}
              onChange={(e) => updateField('name', e.target.value)}
              placeholder="BMW Expo 2026"
              error={errors.name}
            />

            <div className="flex gap-3 items-end">
              <div className="flex-1">
                <Input
                  label={t('events.slug')}
                  value={form.slug}
                  onChange={(e) => {
                    setSlugManual(true);
                    updateField('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
                  }}
                  placeholder="bmw-expo-2026"
                  hint="Used in event URL: /event/your-slug"
                  error={errors.slug}
                />
              </div>
              <button
                type="button"
                onClick={() => { setSlugManual(false); updateField('slug', generateSlug(form.name)); }}
                className="p-3 mb-0.5 rounded-xl border border-purple-500/20 text-purple-400 hover:text-purple-200 hover:bg-purple-500/10 transition-all flex-shrink-0"
                title="Auto-generate from name"
              >
                <Wand2 size={16} />
              </button>
            </div>

            <EventLinksPanel
              slug={form.slug}
              eventName={form.name}
              primaryColor={form.primary_color}
            />

            <Textarea
              label={t('events.description')}
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              placeholder="Event description..."
              rows={3}
            />

            <Select
              label={t('events.status')}
              value={form.status}
              onChange={(e) => updateField('status', e.target.value as EventFormData['status'])}
              options={STATUS_OPTIONS}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label={t('events.startDate')}
                type="datetime-local"
                value={form.start_date}
                onChange={(e) => updateField('start_date', e.target.value)}
              />
              <Input
                label={t('events.endDate')}
                type="datetime-local"
                value={form.end_date}
                onChange={(e) => updateField('end_date', e.target.value)}
              />
            </div>
          </motion.div>

          {/* Game Settings */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="card space-y-5"
          >
            <h2 className="text-base font-semibold text-purple-200 border-b border-purple-900/30 pb-3">
              Game Settings
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <Input
                label={t('events.questionsPerPlayer')}
                type="number"
                min={1}
                max={100}
                value={form.questions_per_player}
                onChange={(e) => updateField('questions_per_player', Number(e.target.value))}
                hint="Max: 100"
                error={errors.questions_per_player as unknown as string}
              />
              <Input
                label={t('events.timePerQuestion')}
                type="number"
                min={5}
                max={120}
                value={form.time_per_question}
                onChange={(e) => updateField('time_per_question', Number(e.target.value))}
                hint="Seconds (5-120)"
                error={errors.time_per_question as unknown as string}
              />
            </div>
          </motion.div>

          {/* Branding */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="card space-y-5"
          >
            <h2 className="text-base font-semibold text-purple-200 border-b border-purple-900/30 pb-3">
              Branding & Colors
            </h2>

            <div className="grid grid-cols-3 gap-4">
              {[
                { label: t('events.primaryColor'), key: 'primary_color' as const },
                { label: t('events.secondaryColor'), key: 'secondary_color' as const },
                { label: 'Accent Color', key: 'accent_color' as const },
              ].map(({ label, key }) => (
                <div key={key}>
                  <label className="form-label">{label}</label>
                  <div className="flex gap-2 items-center">
                    <input
                      type="color"
                      value={form[key] as string}
                      onChange={(e) => updateField(key, e.target.value)}
                      className="w-10 h-10 rounded-lg border border-purple-900/40 bg-transparent cursor-pointer"
                    />
                    <input
                      type="text"
                      value={form[key] as string}
                      onChange={(e) => updateField(key, e.target.value)}
                      className="input-field flex-1 font-mono text-xs"
                      placeholder="#7e22ce"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Preview */}
            <div
              className="rounded-xl p-4 text-center text-sm font-medium"
              style={{ background: `linear-gradient(135deg, ${form.primary_color} 0%, ${form.secondary_color} 100%)` }}
            >
              Color Preview
            </div>
          </motion.div>

          {/* Media */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="card space-y-5"
          >
            <h2 className="text-base font-semibold text-purple-200 border-b border-purple-900/30 pb-3">
              Media
            </h2>
            <MediaUploadField
              label={t('events.logo')}
              value={form.logo_url || ''}
              onChange={(url) => updateField('logo_url', url)}
              accept="image/jpeg,image/png,image/gif,image/webp,image/svg+xml"
              hint="Upload event logo (PNG or JPG recommended)"
            />
            <MediaUploadField
              label={t('events.coverImage')}
              value={form.cover_image_url || ''}
              onChange={(url) => updateField('cover_image_url', url)}
              accept="image/jpeg,image/png,image/gif,image/webp"
              hint="Upload cover image for the event page"
            />
            <MediaUploadField
              label={t('events.backgroundVideo')}
              value={form.background_video_url || ''}
              onChange={(url) => updateField('background_video_url', url)}
              accept="video/mp4,video/webm,video/quicktime"
              type="video"
              hint="Upload background video (MP4 recommended, max 50 MB)"
            />
          </motion.div>

          {/* Submit */}
          <div className="flex gap-3 pb-8">
            <Button
              type="button"
              variant="secondary"
              onClick={() => navigate(-1)}
            >
              {t('cancel')}
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={isSaving}
              className="flex-1"
            >
              {isEditing ? t('save') : t('events.create')}
            </Button>
          </div>
        </form>
      </div>
    </AdminLayout>
  );
}
