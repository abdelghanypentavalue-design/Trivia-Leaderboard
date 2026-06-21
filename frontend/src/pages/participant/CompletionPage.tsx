import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Trophy, Clock, Target, Star } from 'lucide-react';
import { useQuizStore } from '../../store/quizStore';
import { useLeaderboard } from '../../hooks/useParticipants';
import { Loading } from '../../components/ui/Loading';
import { formatTime, ordinalRank, getRankEmoji, cn } from '../../lib/utils';
import type { LeaderboardEntry } from '../../types';

// Confetti effect
function Confetti() {
  const colors = ['#a855f7', '#f59e0b', '#10b981', '#ec4899', '#3b82f6'];
  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {Array.from({ length: 60 }).map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-2.5 h-2.5 rounded-sm"
          style={{
            left: `${Math.random() * 100}%`,
            backgroundColor: colors[Math.floor(Math.random() * colors.length)],
            top: '-20px',
          }}
          animate={{
            y: ['0vh', '110vh'],
            rotate: [0, 360 + Math.random() * 720],
            opacity: [1, 1, 0],
            x: [0, (Math.random() - 0.5) * 200],
          }}
          transition={{
            duration: 2.5 + Math.random() * 2,
            delay: Math.random() * 2,
            ease: 'easeIn',
            repeat: 2,
          }}
        />
      ))}
    </div>
  );
}

export default function CompletionPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { participant, event, answers, reset } = useQuizStore();
  const [showConfetti, setShowConfetti] = useState(true);

  const { data: leaderboard } = useLeaderboard(event?.id || '');

  useEffect(() => {
    if (!participant || !event) {
      navigate(`/event/${slug}`);
    }
    const timer = setTimeout(() => setShowConfetti(false), 6000);
    return () => clearTimeout(timer);
  }, [participant, event, slug, navigate]);

  if (!participant || !event) return <Loading fullScreen />;

  const totalScore = Object.values(answers).reduce((s, a) => s + (a.score_earned || 0), 0);
  const correctCount = Object.values(answers).filter((a) => a.is_correct).length;
  const totalQuestions = Object.values(answers).length;
  const completionTime = participant.completion_time_seconds || 0;
  const rank = participant.rank;

  const primaryColor = event.primary_color || '#7e22ce';

  const handlePlayAgain = () => {
    reset();
    navigate(`/event/${slug}`);
  };

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-start pt-8 pb-16 px-4 relative overflow-hidden"
      style={{ background: `linear-gradient(180deg, #0d0714, ${primaryColor}20)` }}
    >
      {showConfetti && <Confetti />}

      {/* Glow */}
      <div
        className="absolute top-20 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full blur-[100px] opacity-30"
        style={{ backgroundColor: primaryColor }}
      />

      <div className="relative w-full max-w-sm space-y-5">
        {/* Trophy header */}
        <motion.div
          initial={{ scale: 0, rotate: -15 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 200, damping: 15 }}
          className="text-center"
        >
          <div
            className="w-24 h-24 rounded-full mx-auto mb-4 flex items-center justify-center shadow-lg"
            style={{ background: `linear-gradient(135deg, ${primaryColor}, ${event.secondary_color})` }}
          >
            {rank && rank <= 3 ? (
              <span className="text-4xl">{getRankEmoji(rank)}</span>
            ) : (
              <Trophy size={44} className="text-white" />
            )}
          </div>
          <h1 className="text-3xl font-display font-bold text-white mb-1">
            {t('completion.title')}
          </h1>
          <p className="text-purple-300/70 text-sm">{participant.name}</p>
        </motion.div>

        {/* Stats grid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="grid grid-cols-2 gap-3"
        >
          {[
            {
              icon: <Star size={20} />,
              label: t('completion.score'),
              value: totalScore,
              suffix: 'pts',
              highlight: true,
            },
            {
              icon: <Trophy size={20} />,
              label: t('completion.rank'),
              value: rank ? ordinalRank(rank) : '—',
              suffix: '',
              highlight: rank !== undefined && rank <= 3,
            },
            {
              icon: <Target size={20} />,
              label: t('completion.correct'),
              value: `${correctCount}/${totalQuestions}`,
              suffix: '',
            },
            {
              icon: <Clock size={20} />,
              label: t('completion.time'),
              value: formatTime(completionTime),
              suffix: '',
            },
          ].map(({ icon, label, value, suffix, highlight }) => (
            <div
              key={label}
              className={cn(
                'rounded-2xl p-4 text-center border',
                highlight
                  ? 'border-amber-500/30 bg-amber-500/10'
                  : 'border-purple-500/20 bg-purple-500/10'
              )}
            >
              <div className={cn(
                'flex items-center justify-center mb-1',
                highlight ? 'text-amber-400' : 'text-purple-400'
              )}>
                {icon}
              </div>
              <p className="text-xs text-purple-300/60 mb-1">{label}</p>
              <p className={cn(
                'text-xl font-bold font-display',
                highlight ? 'text-amber-300' : 'text-white'
              )}>
                {value}
                {suffix && <span className="text-xs ml-1 opacity-70">{suffix}</span>}
              </p>
            </div>
          ))}
        </motion.div>

        {/* Leaderboard */}
        {leaderboard && leaderboard.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="glass rounded-2xl p-4"
          >
            <h2 className="text-sm font-semibold text-purple-300 mb-3 flex items-center gap-2">
              <Trophy size={16} className="text-amber-400" />
              {t('leaderboard.title')}
            </h2>
            <div className="space-y-2">
              {leaderboard.slice(0, 5).map((entry: LeaderboardEntry) => (
                <motion.div
                  key={entry.id}
                  className={cn(
                    'flex items-center gap-3 p-2.5 rounded-xl transition-all',
                    entry.id === participant.id ? 'bg-purple-500/20 border border-purple-500/30' : ''
                  )}
                >
                  <span className={cn(
                    'w-7 h-7 rounded-lg flex items-center justify-center text-sm font-bold flex-shrink-0',
                    entry.rank === 1 ? 'rank-1 bg-yellow-500/10' :
                    entry.rank === 2 ? 'rank-2 bg-gray-500/10' :
                    entry.rank === 3 ? 'rank-3 bg-orange-500/10' :
                    'text-purple-300/60 bg-purple-500/10'
                  )}>
                    {entry.rank <= 3 ? getRankEmoji(entry.rank) : `#${entry.rank}`}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">{entry.name}</p>
                    <p className="text-xs text-purple-400/60">{formatTime(entry.completion_time_seconds || 0)}</p>
                  </div>
                  <span className="text-sm font-bold text-purple-300">
                    {entry.total_score}
                  </span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="space-y-3"
        >
          <button
            onClick={handlePlayAgain}
            className="w-full py-4 rounded-xl font-semibold text-white text-base transition-all"
            style={{ background: `linear-gradient(135deg, ${primaryColor}, ${event.secondary_color})` }}
          >
            {t('completion.playAgain')}
          </button>
        </motion.div>
      </div>
    </div>
  );
}
