import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useQuizStore } from '../../store/quizStore';
import { useSubmitAnswer, useCompleteQuiz } from '../../hooks/useParticipants';
import { audioManager } from '../../lib/audio';
import { Loading } from '../../components/ui/Loading';
import { cn, shuffle } from '../../lib/utils';
import toast from 'react-hot-toast';
import type { CorrectAnswer, QuestionOption } from '../../types';

// Timer ring component
function TimerRing({
  timeRemaining,
  total,
}: {
  timeRemaining: number;
  total: number;
}) {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const progress = timeRemaining / total;
  const offset = circumference * (1 - progress);

  const color =
    timeRemaining <= 3 ? '#ef4444' : timeRemaining <= 6 ? '#f59e0b' : '#a855f7';

  return (
    <div className="relative w-24 h-24 mx-auto">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r={radius} fill="none" strokeWidth="8" stroke="rgba(168,85,247,0.15)" />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          strokeWidth="8"
          stroke={color}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 1s linear, stroke 0.3s' }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <motion.span
          key={timeRemaining}
          initial={{ scale: 1.3, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className={cn(
            'text-2xl font-display font-bold',
            timeRemaining <= 3
              ? 'text-red-400'
              : timeRemaining <= 6
              ? 'text-amber-400'
              : 'text-white'
          )}
        >
          {timeRemaining}
        </motion.span>
      </div>
    </div>
  );
}

export default function QuizPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const {
    participant, event, questions,
    currentQuestionIndex, answers,
    timeRemaining, isAnswered, selectedAnswer,
    showFunFact, funFact,
    setCurrentQuestionIndex, recordAnswer,
    setTimeRemaining, setIsAnswered, setSelectedAnswer,
    setShowFunFact, setFunFact,
  } = useQuizStore();

  const submitAnswer = useSubmitAnswer();
  const completeQuiz = useCompleteQuiz();

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(Date.now());
  const [shuffledOptions, setShuffledOptions] = useState<QuestionOption[]>([]);
  const [scoreEarned, setScoreEarned] = useState(0);
  const [correctAnswerKey, setCorrectAnswerKey] = useState<CorrectAnswer | null>(null);

  const currentQuestion = questions[currentQuestionIndex];
  const totalQuestions = questions.length;
  const timePerQuestion = event?.time_per_question || 15;

  // Redirect if no state
  useEffect(() => {
    if (!participant || !event || questions.length === 0) {
      navigate(`/event/${slug}`);
    }
  }, [participant, event, questions, slug, navigate]);

  // Shuffle options on question change
  useEffect(() => {
    if (!currentQuestion) return;
    const options: QuestionOption[] = [
      { key: 'a', text: currentQuestion.option_a },
      { key: 'b', text: currentQuestion.option_b },
      { key: 'c', text: currentQuestion.option_c },
      { key: 'd', text: currentQuestion.option_d },
    ];
    setShuffledOptions(shuffle(options));
    setTimeRemaining(timePerQuestion);
    setIsAnswered(false);
    setSelectedAnswer(null);
    setShowFunFact(false);
    setFunFact(null);
    setCorrectAnswerKey(null);
    startTimeRef.current = Date.now();
  }, [currentQuestionIndex, currentQuestion, timePerQuestion, setTimeRemaining, setIsAnswered, setSelectedAnswer, setShowFunFact, setFunFact]);

  // Timer
  const handleTimeout = useCallback(async () => {
    if (isAnswered || !participant || !currentQuestion) return;
    audioManager.play('wrong');
    setIsAnswered(true);

    const result = await submitAnswer.mutateAsync({
      participant_id: participant.id,
      question_id: currentQuestion.id,
      selected_answer: 'timeout',
      time_taken_seconds: timePerQuestion,
      time_per_question: timePerQuestion,
    }).catch(() => null);

    if (result) {
      setCorrectAnswerKey(result.correct_answer);
      recordAnswer(result);
    }
  }, [isAnswered, participant, currentQuestion, submitAnswer, recordAnswer, timePerQuestion, setIsAnswered]);

  useEffect(() => {
    if (isAnswered || !currentQuestion) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      const { timeRemaining: prev, setTimeRemaining: setRem } = useQuizStore.getState();
      if (prev <= 1) {
        clearInterval(timerRef.current!);
        if (prev <= 3) audioManager.play('countdown');
        handleTimeout();
        setRem(0);
        return;
      }
      if (prev <= 4) audioManager.play('countdown');
      setRem(prev - 1);
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [currentQuestionIndex, isAnswered, currentQuestion, handleTimeout, setTimeRemaining]);

  const handleAnswer = async (optionKey: CorrectAnswer) => {
    if (isAnswered || !participant || !currentQuestion) return;

    if (timerRef.current) clearInterval(timerRef.current);

    const timeTaken = Math.min((Date.now() - startTimeRef.current) / 1000, timePerQuestion);

    setIsAnswered(true);
    setSelectedAnswer(optionKey);

    try {
      const result = await submitAnswer.mutateAsync({
        participant_id: participant.id,
        question_id: currentQuestion.id,
        selected_answer: optionKey,
        time_taken_seconds: timeTaken,
        time_per_question: timePerQuestion,
      });

      setCorrectAnswerKey(result.correct_answer);
      recordAnswer(result);

      if (result.is_correct) {
        setScoreEarned(result.score_earned);
        audioManager.play('correct');
        if (result.fun_fact) {
          setFunFact(result.fun_fact);
          setTimeout(() => setShowFunFact(true), 600);
        }
      } else {
        audioManager.play('wrong');
      }
    } catch (err) {
      console.error('Submit error:', err);
    }
  };

  const handleNext = async () => {
    const nextIdx = currentQuestionIndex + 1;
    if (nextIdx >= totalQuestions) {
      // Complete
      await handleComplete();
    } else {
      setCurrentQuestionIndex(nextIdx);
    }
  };

  const handleComplete = async () => {
    if (!participant) return;

    try {
      await completeQuiz.mutateAsync(participant.id);
      audioManager.play('celebration');
      navigate(`/event/${slug}/complete`);
    } catch (err) {
      console.error('Complete error:', err);
      toast.error('Failed to complete quiz. Please try again.');
    }
  };

  if (!currentQuestion || !event) {
    return <Loading fullScreen />;
  }

  const primaryColor = event.primary_color || '#7e22ce';
  const isLastQuestion = currentQuestionIndex >= totalQuestions - 1;

  return (
    <div
      className="min-h-screen flex flex-col relative overflow-hidden"
      style={{ background: `linear-gradient(180deg, #0d0714 0%, ${primaryColor}15 100%)` }}
    >
      {/* Background video */}
      {event.background_video_url && (
        <video
          src={event.background_video_url}
          autoPlay loop muted playsInline
          className="absolute inset-0 w-full h-full object-cover opacity-5"
        />
      )}

      <div className="relative flex-1 flex flex-col max-w-xl mx-auto w-full p-4 pb-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-4 mt-2">
          <div className="flex flex-col">
            <span className="text-xs text-purple-400/60 font-medium">{event.name}</span>
            <span className="text-sm text-purple-300 font-semibold">
              {t('quiz.question')} {currentQuestionIndex + 1} {t('quiz.of')} {totalQuestions}
            </span>
          </div>
          <div className="text-right">
            <span className="text-xs text-purple-400/60">{t('quiz.score')}</span>
            <p className="text-lg font-bold text-white">
              {Object.values(answers).reduce((s, a) => s + (a.score_earned || 0), 0)}
              <span className="text-xs text-purple-400/60 ml-1">{t('quiz.points')}</span>
            </p>
          </div>
        </div>

        {/* Progress bar */}
        <div className="progress-bar mb-6">
          <div
            className="progress-fill"
            style={{ width: `${((currentQuestionIndex + 1) / totalQuestions) * 100}%` }}
          />
        </div>

        {/* Timer */}
        <TimerRing timeRemaining={timeRemaining} total={timePerQuestion} />

        {/* Question */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentQuestionIndex}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            className="mt-6 mb-6"
          >
            {/* Media */}
            {currentQuestion.media_url && currentQuestion.type === 'image' && (
              <img
                src={currentQuestion.media_url}
                alt="Question media"
                className="w-full max-h-48 object-cover rounded-xl mb-4"
              />
            )}
            {currentQuestion.media_url && currentQuestion.type === 'video' && (
              <video
                src={currentQuestion.media_url}
                controls
                className="w-full max-h-48 rounded-xl mb-4"
              />
            )}

            <div className="glass rounded-2xl p-5 text-center">
              <p className="text-lg font-semibold text-white leading-relaxed">
                {currentQuestion.question_text}
              </p>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Answer options */}
        <div className="grid grid-cols-1 gap-3">
          {shuffledOptions.map((option, i) => {
            const isSelected = selectedAnswer === option.key;
            const isCorrect = correctAnswerKey === option.key && isAnswered;
            const isWrong = isSelected && isAnswered && !isCorrect;

            return (
              <motion.button
                key={option.key}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                onClick={() => handleAnswer(option.key)}
                disabled={isAnswered}
                className={cn(
                  'answer-option text-left',
                  isAnswered && 'answer-disabled',
                  isCorrect && 'answer-correct',
                  isWrong && 'answer-wrong',
                  isSelected && !isAnswered && 'answer-selected'
                )}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      'w-7 h-7 rounded-lg flex items-center justify-center text-sm font-bold border flex-shrink-0',
                      isCorrect
                        ? 'bg-emerald-500/30 border-emerald-500/50 text-emerald-300'
                        : isWrong
                        ? 'bg-red-500/30 border-red-500/50 text-red-300'
                        : 'bg-purple-500/20 border-purple-500/30 text-purple-300'
                    )}
                  >
                    {option.key.toUpperCase()}
                  </span>
                  <span className="text-sm font-medium flex-1">{option.text}</span>
                  {isCorrect && <span className="text-emerald-400">✓</span>}
                  {isWrong && <span className="text-red-400">✗</span>}
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Fun fact + Continue */}
        <AnimatePresence>
          {isAnswered && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6 space-y-3"
            >
              {/* Score earned feedback */}
              {(selectedAnswer as string) !== 'timeout' && (
                <motion.div
                  initial={{ scale: 0.8 }}
                  animate={{ scale: 1 }}
                  className={cn(
                    'text-center p-3 rounded-xl border',
                    selectedAnswer === correctAnswerKey
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                      : 'border-red-500/30 bg-red-500/10 text-red-300'
                  )}
                >
                  {selectedAnswer === correctAnswerKey ? (
                    <span className="font-bold text-lg">+{scoreEarned} {t('quiz.points')} 🎉</span>
                  ) : (
                    <span>{t('quiz.wrong')}</span>
                  )}
                </motion.div>
              )}

              {/* Fun fact */}
              <AnimatePresence>
                {showFunFact && funFact && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-sm"
                  >
                    <p className="font-semibold mb-1">💡 {t('quiz.funFact')}</p>
                    <p>{funFact}</p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Continue button */}
              <motion.button
                onClick={handleNext}
                className="w-full py-4 rounded-xl font-semibold text-white text-base transition-all"
                style={{ background: `linear-gradient(135deg, ${primaryColor}, ${event.secondary_color})` }}
                whileTap={{ scale: 0.98 }}
              >
                {isLastQuestion ? '🏆 See Results' : `${t('quiz.continue')} →`}
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
