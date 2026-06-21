import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { User, Phone, ArrowRight, Zap } from 'lucide-react';
import { useEventBySlug } from '../../hooks/useEvents';
import { useQuizQuestions } from '../../hooks/useQuizQuestions';
import { useJoinEvent } from '../../hooks/useParticipants';
import { useQuizStore } from '../../store/quizStore';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Loading } from '../../components/ui/Loading';
import { dataClient } from '../../lib/dataClient';
import { validateEgyptianPhone, normalizePhone, pickRandom } from '../../lib/utils';
import type { Answer } from '../../types';
import toast from 'react-hot-toast';

export default function JoinPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const { data: event, isLoading: eventLoading } = useEventBySlug(slug || '');
  const { data: allQuestions } = useQuizQuestions(event?.id || '');
  const joinEvent = useJoinEvent();
  const {
    setParticipant, setEvent, setQuestions,
    setCurrentQuestionIndex, recordAnswer,
  } = useQuizStore();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const [joining, setJoining] = useState(false);

  if (eventLoading) return <Loading fullScreen />;

  if (!event) {
    return (
      <div className="min-h-screen bg-dark-300 flex items-center justify-center p-4">
        <div className="text-center">
          <p className="text-purple-300 text-xl">Event not found</p>
        </div>
      </div>
    );
  }

  if (event.status !== 'active') {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-4"
        style={{ background: `linear-gradient(135deg, ${event.primary_color}22, #0d0714)` }}
      >
        <div className="text-center">
          <p className="text-purple-300 text-xl">
            {event.status === 'completed' ? t('join.eventEnded') : t('join.eventNotStarted')}
          </p>
        </div>
      </div>
    );
  }

  const validate = () => {
    const errs: typeof errors = {};
    if (!name.trim()) errs.name = t('join.nameRequired');
    if (!validateEgyptianPhone(phone)) errs.phone = t('join.invalidPhone');
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || !event?.id || !allQuestions?.length) {
      if (!allQuestions?.length) toast.error('No questions available for this event.');
      return;
    }

    setJoining(true);
    try {
      const normalizedPhone = normalizePhone(phone);
      const questionsPerPlayer = event.questions_per_player || 10;
      const assigned = pickRandom(allQuestions, Math.min(questionsPerPlayer, allQuestions.length));
      const assignedIds = assigned.map((q) => q.id);

      const { participant, isResuming } = await joinEvent.mutateAsync({
        eventId: event.id,
        name: name.trim(),
        phone: normalizedPhone,
        assignedQuestionIds: assignedIds,
      });

      if (participant.is_completed) {
        navigate(`/event/${slug}/complete`);
        return;
      }

      const resumeQuestions = allQuestions
        .filter((q) => participant.assigned_question_ids.includes(q.id))
        .sort((a, b) => a.display_order - b.display_order);

      setEvent(event);
      setParticipant(participant);
      setQuestions(resumeQuestions);
      setCurrentQuestionIndex(participant.current_question_index || 0);

      if (isResuming) {
        const existingAnswers = await dataClient.getParticipantAnswers(participant.id);
        (existingAnswers as Answer[]).forEach((answer) => recordAnswer(answer));
        toast(t('join.alreadyJoined'), { icon: '🔄' });
      }

      navigate(`/event/${slug}/quiz`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to join';
      toast.error(msg);
    } finally {
      setJoining(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden"
      style={{
        background: `linear-gradient(135deg, ${event.primary_color}33 0%, #0d0714 60%, #060309 100%)`,
      }}
    >
      {event.background_video_url && (
        <video
          src={event.background_video_url}
          autoPlay loop muted playsInline
          className="absolute inset-0 w-full h-full object-cover opacity-10"
        />
      )}

      <div
        className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full blur-[120px] pointer-events-none"
        style={{ backgroundColor: `${event.primary_color}25` }}
      />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative w-full max-w-sm"
      >
        <div className="text-center mb-8">
          {event.logo_url ? (
            <img
              src={event.logo_url}
              alt={event.name}
              className="w-20 h-20 rounded-2xl object-contain mx-auto mb-4 shadow-lg"
            />
          ) : (
            <motion.div
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ duration: 3, repeat: Infinity }}
              className="w-20 h-20 rounded-2xl mx-auto mb-4 flex items-center justify-center shadow-lg"
              style={{ background: `linear-gradient(135deg, ${event.primary_color}, ${event.secondary_color})` }}
            >
              <Zap size={36} className="text-white" />
            </motion.div>
          )}
          <h1 className="text-3xl font-display font-bold text-white mb-1">{event.name}</h1>
          {event.description && (
            <p className="text-sm text-white/60">{event.description}</p>
          )}
        </div>

        <div className="glass-strong rounded-2xl p-6 shadow-2xl">
          <p className="text-center text-purple-200 text-sm mb-6">{t('join.enterDetails')}</p>

          <form onSubmit={handleJoin} className="space-y-4" noValidate>
            <Input
              id="join-name"
              label={t('join.name')}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ahmed Mohamed"
              leftIcon={<User size={16} />}
              error={errors.name}
              autoComplete="given-name"
            />

            <Input
              id="join-phone"
              label={t('join.phone')}
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={t('join.phonePlaceholder')}
              leftIcon={<Phone size={16} />}
              error={errors.phone}
              hint={t('join.phoneHint')}
              autoComplete="tel"
              inputMode="tel"
            />

            <Button
              type="submit"
              size="lg"
              loading={joining}
              className="w-full mt-2"
              style={{
                background: `linear-gradient(135deg, ${event.primary_color}, ${event.secondary_color})`,
              } as React.CSSProperties}
              icon={<ArrowRight size={20} />}
              iconPosition="right"
            >
              {joining ? t('join.joining') : t('join.join')}
            </Button>
          </form>
        </div>

        <p className="text-center text-white/30 text-xs mt-6">
          Powered by Shutter Studio Trivia Arena
        </p>
      </motion.div>
    </div>
  );
}
