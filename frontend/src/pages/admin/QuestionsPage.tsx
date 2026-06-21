import { useState, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft, Plus, Trash2, Edit, FileSpreadsheet,
  Image, Video, Type, Check, Sparkles, Upload, QrCode,
} from 'lucide-react';
import { useQuestions, useCreateQuestion, useUpdateQuestion, useDeleteQuestion, useBulkImportQuestions } from '../../hooks/useQuestions';
import { useEvent } from '../../hooks/useEvents';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { Button } from '../../components/ui/Button';
import { Textarea } from '../../components/ui/Input';
import { MediaUploadField } from '../../components/ui/MediaUploadField';
import { Modal } from '../../components/ui/Modal';
import { Loading } from '../../components/ui/Loading';
import { EventQRCode } from '../../components/ui/EventQRCode';
import { cn } from '../../lib/utils';
import { parseQuestionsFile } from '../../lib/parseQuestionsFile';
import { generateStarterQuestions } from '../../lib/generateQuestions';
import type { Question, QuestionFormData, QuestionType, CorrectAnswer } from '../../types';
import toast from 'react-hot-toast';

const QUESTION_TYPES = [
  { value: 'text', label: 'Text', icon: Type },
  { value: 'image', label: 'Image', icon: Image },
  { value: 'video', label: 'Video', icon: Video },
];

const ANSWER_OPTIONS: { key: CorrectAnswer; label: string }[] = [
  { key: 'a', label: 'A' },
  { key: 'b', label: 'B' },
  { key: 'c', label: 'C' },
  { key: 'd', label: 'D' },
];

const emptyForm = (): QuestionFormData => ({
  question_text: '',
  type: 'text',
  media_url: '',
  option_a: '',
  option_b: '',
  option_c: '',
  option_d: '',
  correct_answer: 'a',
  fun_fact: '',
  display_order: 0,
});

export default function QuestionsPage() {
  const { t } = useTranslation();
  const { id: eventId } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: event } = useEvent(eventId || '');
  const { data: questions, isLoading } = useQuestions(eventId || '');
  const createQuestion = useCreateQuestion();
  const updateQuestion = useUpdateQuestion();
  const deleteQuestion = useDeleteQuestion();
  const bulkImport = useBulkImportQuestions();

  const [formOpen, setFormOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Question | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Question | null>(null);
  const [form, setForm] = useState<QuestionFormData>(emptyForm());
  const [formErrors, setFormErrors] = useState<Partial<QuestionFormData>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const openCreate = () => {
    setEditTarget(null);
    setForm(emptyForm());
    setFormOpen(true);
  };

  const openEdit = (q: Question) => {
    setEditTarget(q);
    setForm({
      question_text: q.question_text,
      type: q.type,
      media_url: q.media_url || '',
      option_a: q.option_a,
      option_b: q.option_b,
      option_c: q.option_c,
      option_d: q.option_d,
      correct_answer: q.correct_answer,
      fun_fact: q.fun_fact || '',
      display_order: q.display_order,
    });
    setFormOpen(true);
  };

  const validateForm = () => {
    const errs: Partial<QuestionFormData> = {};
    if (!form.question_text.trim()) errs.question_text = 'Required' as unknown as never;
    if (!form.option_a.trim()) errs.option_a = 'Required' as unknown as never;
    if (!form.option_b.trim()) errs.option_b = 'Required' as unknown as never;
    if (!form.option_c.trim()) errs.option_c = 'Required' as unknown as never;
    if (!form.option_d.trim()) errs.option_d = 'Required' as unknown as never;
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm() || !eventId) return;
    try {
      if (editTarget) {
        await updateQuestion.mutateAsync({ id: editTarget.id, eventId, data: form });
        toast.success('Question updated!');
      } else {
        await createQuestion.mutateAsync({
          eventId,
          data: { ...form, display_order: (questions?.length || 0) },
        });
        toast.success('Question added!');
      }
      setFormOpen(false);
    } catch {
      toast.error('Failed to save question');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || !eventId) return;
    try {
      await deleteQuestion.mutateAsync({ id: deleteTarget.id, eventId });
      toast.success('Question deleted');
      setDeleteTarget(null);
    } catch {
      toast.error('Failed to delete question');
    }
  };

  const handleFileImport = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !eventId) return;

    try {
      const parsed = await parseQuestionsFile(file);

      if (parsed.length === 0) {
        toast.error('No valid questions found in file');
        return;
      }

      if (parsed.length + (questions?.length || 0) > 100) {
        toast.error(`Cannot exceed 100 questions. Currently have ${questions?.length || 0}.`);
        return;
      }

      await bulkImport.mutateAsync({ eventId, questions: parsed });
      toast.success(`${parsed.length} questions imported!`);
    } catch (err) {
      console.error(err);
      toast.error(err instanceof Error ? err.message : 'Failed to parse file');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }, [eventId, questions, bulkImport]);

  const handleGenerateStarter = async () => {
    if (!eventId) return;
    const eventName = event?.name || 'this event';
    const count = Math.min(event?.questions_per_player || 10, 100 - (questions?.length || 0));
    if (count <= 0) {
      toast.error('Question pool is full (max 100)');
      return;
    }
    try {
      const generated = generateStarterQuestions(eventName, count).map((q, i) => ({
        ...q,
        display_order: (questions?.length || 0) + i,
      }));
      await bulkImport.mutateAsync({ eventId, questions: generated });
      toast.success(`${generated.length} starter questions added!`);
    } catch {
      toast.error('Failed to generate questions');
    }
  };

  if (isLoading) {
    return <AdminLayout><Loading /></AdminLayout>;
  }

  const count = questions?.length || 0;
  const max = 100;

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
            <h1 className="text-2xl font-display font-bold gradient-text">
              {t('questions.title')}
            </h1>
            <p className="text-sm text-purple-400/60 mt-0.5">
              {event?.name} · {count}/{max} questions
            </p>
          </div>
          <div className="flex gap-3 flex-wrap">
            {event?.slug && (
              <Button
                variant="secondary"
                icon={<QrCode size={16} />}
                onClick={() => setQrOpen(true)}
              >
                QR Code
              </Button>
            )}
            {/* File Import */}
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv,.json"
              onChange={handleFileImport}
              className="hidden"
              id="file-import"
            />
            <Button
              variant="secondary"
              icon={<FileSpreadsheet size={16} />}
              onClick={() => fileInputRef.current?.click()}
              loading={bulkImport.isPending}
            >
              Import File
            </Button>
            <Button
              variant="secondary"
              icon={<Sparkles size={16} />}
              onClick={handleGenerateStarter}
              loading={bulkImport.isPending}
            >
              Auto-Generate
            </Button>
            {count < max && (
              <Button
                variant="primary"
                icon={<Plus size={18} />}
                onClick={openCreate}
              >
                {t('questions.create')}
              </Button>
            )}
          </div>
        </div>

        {/* Progress bar */}
        <div>
          <div className="flex justify-between text-xs text-purple-400/70 mb-1">
            <span>Question Pool</span>
            <span>{count}/{max}</span>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${(count / max) * 100}%` }} />
          </div>
        </div>

        {/* Questions List */}
        {count === 0 ? (
          <div className="card space-y-6 py-10">
            <div className="text-center">
              <Sparkles size={48} className="mx-auto text-purple-500/40 mb-4" />
              <h2 className="text-lg font-semibold text-purple-200 mb-2">Quick Question Setup</h2>
              <p className="text-purple-400/60 text-sm max-w-md mx-auto">
                No need to write questions manually. Auto-generate a starter pack or import from Excel, CSV, or JSON.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl mx-auto">
              <button
                type="button"
                onClick={handleGenerateStarter}
                disabled={bulkImport.isPending}
                className="flex flex-col items-center gap-3 p-6 rounded-xl border border-purple-500/25 hover:border-purple-400/40 hover:bg-purple-500/5 transition-all text-center"
              >
                <Sparkles size={32} className="text-amber-400" />
                <div>
                  <p className="font-medium text-purple-200">Auto-Generate</p>
                  <p className="text-xs text-purple-400/60 mt-1">
                    Creates {event?.questions_per_player || 10} ready-to-use questions for {event?.name || 'your event'}
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={bulkImport.isPending}
                className="flex flex-col items-center gap-3 p-6 rounded-xl border border-purple-500/25 hover:border-purple-400/40 hover:bg-purple-500/5 transition-all text-center"
              >
                <Upload size={32} className="text-blue-400" />
                <div>
                  <p className="font-medium text-purple-200">Import File</p>
                  <p className="text-xs text-purple-400/60 mt-1">
                    Excel (.xlsx), CSV, or JSON — bulk upload from your computer
                  </p>
                </div>
              </button>
            </div>
            <div className="text-center">
              <button
                type="button"
                onClick={openCreate}
                className="text-sm text-purple-400 hover:text-purple-300 underline underline-offset-2"
              >
                Or add a single question manually
              </button>
            </div>
          </div>
        ) : (
          <motion.div
            className="space-y-3"
            variants={{ show: { transition: { staggerChildren: 0.04 } } }}
            initial="hidden"
            animate="show"
          >
            {questions?.map((q: Question, idx: number) => (
              <motion.div
                key={q.id}
                variants={{ hidden: { opacity: 0, x: -10 }, show: { opacity: 1, x: 0 } }}
                className="card hover:border-purple-500/25 transition-all"
              >
                <div className="flex items-start gap-4">
                  {/* Number */}
                  <div className="w-8 h-8 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 text-sm font-bold flex-shrink-0 mt-0.5">
                    {idx + 1}
                  </div>
                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      {/* Type icon */}
                      {q.type === 'image' && <Image size={14} className="text-blue-400" />}
                      {q.type === 'video' && <Video size={14} className="text-orange-400" />}
                      {q.type === 'text' && <Type size={14} className="text-purple-400" />}
                      <span className="text-xs text-purple-400/60 capitalize">{q.type}</span>
                    </div>
                    <p className="text-purple-100 font-medium text-sm">{q.question_text}</p>
                    {/* Options */}
                    <div className="grid grid-cols-2 gap-x-4 mt-2">
                      {(['a', 'b', 'c', 'd'] as CorrectAnswer[]).map((key) => (
                        <div key={key} className="flex items-center gap-1.5 py-0.5">
                          <span
                            className={cn(
                              'w-4 h-4 rounded flex items-center justify-center text-xs font-bold flex-shrink-0',
                              q.correct_answer === key
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : 'bg-purple-500/10 text-purple-400/60'
                            )}
                          >
                            {key.toUpperCase()}
                          </span>
                          <span className={cn(
                            'text-xs truncate',
                            q.correct_answer === key ? 'text-emerald-300' : 'text-purple-300/70'
                          )}>
                            {q[`option_${key}` as keyof Question] as string}
                          </span>
                          {q.correct_answer === key && <Check size={12} className="text-emerald-400 flex-shrink-0" />}
                        </div>
                      ))}
                    </div>
                    {q.fun_fact && (
                      <p className="text-xs text-amber-400/70 mt-2 italic">💡 {q.fun_fact}</p>
                    )}
                  </div>
                  {/* Actions */}
                  <div className="flex gap-1 flex-shrink-0">
                    <button
                      onClick={() => openEdit(q)}
                      className="p-2 rounded-lg text-purple-400/60 hover:text-purple-300 hover:bg-purple-500/10 transition-all"
                    >
                      <Edit size={16} />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(q)}
                      className="p-2 rounded-lg text-purple-400/60 hover:text-red-400 hover:bg-red-500/10 transition-all"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}

        {/* Question Form Modal */}
        <Modal
          isOpen={formOpen}
          onClose={() => setFormOpen(false)}
          title={editTarget ? 'Edit Question' : t('questions.create')}
          size="lg"
        >
          <div className="space-y-4">
            {/* Type selector */}
            <div>
              <label className="form-label">{t('questions.type')}</label>
              <div className="flex gap-2">
                {QUESTION_TYPES.map(({ value, label, icon: Icon }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, type: value as QuestionType }))}
                    className={cn(
                      'flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border text-sm font-medium transition-all',
                      form.type === value
                        ? 'bg-purple-500/20 border-purple-500/40 text-purple-300'
                        : 'border-purple-900/30 text-purple-400/60 hover:border-purple-500/20 hover:text-purple-300'
                    )}
                  >
                    <Icon size={16} />
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <Textarea
              label={t('questions.questionText')}
              value={form.question_text}
              onChange={(e) => setForm((f) => ({ ...f, question_text: e.target.value }))}
              placeholder="What is...?"
              rows={3}
              error={formErrors.question_text as unknown as string}
            />

            {form.type !== 'text' && (
              <MediaUploadField
                label={t('questions.mediaUrl')}
                value={form.media_url || ''}
                onChange={(url) => setForm((f) => ({ ...f, media_url: url }))}
                accept={form.type === 'video' ? 'video/mp4,video/webm' : 'image/jpeg,image/png,image/gif,image/webp'}
                type={form.type === 'video' ? 'video' : 'image'}
                hint="Upload from your computer"
              />
            )}

            {/* Options */}
            <div>
              <label className="form-label">Answer Options</label>
              <div className="space-y-2">
                {ANSWER_OPTIONS.map(({ key, label }) => (
                  <div key={key} className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, correct_answer: key }))}
                      className={cn(
                        'w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold flex-shrink-0 border transition-all',
                        form.correct_answer === key
                          ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
                          : 'bg-purple-500/10 border-purple-500/20 text-purple-400 hover:border-purple-400'
                      )}
                      title={`Set ${label} as correct`}
                    >
                      {form.correct_answer === key ? <Check size={14} /> : label}
                    </button>
                    <input
                      className="input-field flex-1"
                      placeholder={`Option ${label}`}
                      value={form[`option_${key}` as keyof QuestionFormData] as string}
                      onChange={(e) => setForm((f) => ({ ...f, [`option_${key}`]: e.target.value }))}
                    />
                  </div>
                ))}
              </div>
              <p className="text-xs text-purple-400/60 mt-1.5">Click the letter to set as correct answer</p>
            </div>

            <Textarea
              label={`${t('questions.funFact')} (optional)`}
              value={form.fun_fact || ''}
              onChange={(e) => setForm((f) => ({ ...f, fun_fact: e.target.value }))}
              placeholder="Did you know...?"
              rows={2}
            />

            <div className="flex gap-3 pt-2">
              <Button variant="secondary" className="flex-1" onClick={() => setFormOpen(false)}>
                {t('cancel')}
              </Button>
              <Button
                variant="primary"
                className="flex-1"
                loading={createQuestion.isPending || updateQuestion.isPending}
                onClick={handleSave}
              >
                {t('save')}
              </Button>
            </div>
          </div>
        </Modal>

        {/* QR Modal */}
        {event?.slug && (
          <Modal isOpen={qrOpen} onClose={() => setQrOpen(false)} title="Participant QR Code" size="sm">
            <div className="py-2">
              <EventQRCode
                slug={event.slug}
                eventName={event.name}
                fgColor={event.primary_color || '#3b0764'}
                size={220}
              />
            </div>
          </Modal>
        )}

        {/* Delete Confirm Modal */}
        <Modal isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete Question" size="sm">
          <div className="text-center space-y-4">
            <p className="text-purple-200">Delete this question?</p>
            <p className="text-sm text-purple-400/70 line-clamp-2">"{deleteTarget?.question_text}"</p>
            <div className="flex gap-3">
              <Button variant="secondary" className="flex-1" onClick={() => setDeleteTarget(null)}>Cancel</Button>
              <Button variant="danger" className="flex-1" loading={deleteQuestion.isPending} onClick={handleDelete}>Delete</Button>
            </div>
          </div>
        </Modal>
      </div>
    </AdminLayout>
  );
}
