import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Maximize2, Minimize2, Trophy, Zap } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { useEventBySlug } from '../../hooks/useEvents';
import { useLeaderboard } from '../../hooks/useParticipants';
import { Loading } from '../../components/ui/Loading';
import { getEventUrl, formatTime, getRankEmoji, cn } from '../../lib/utils';
import type { LeaderboardEntry } from '../../types';

export default function ScreenDisplayPage() {
  const { slug } = useParams<{ slug: string }>();
  const { t } = useTranslation();
  const { data: event, isLoading } = useEventBySlug(slug || '');
  const { data: leaderboard } = useLeaderboard(event?.id || '');
  const [isFullscreen, setIsFullscreen] = useState(false);

  const eventUrl = event ? getEventUrl(event.slug) : '';

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch (e) {
      console.warn('Fullscreen not supported:', e);
    }
  }, []);

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handler);
    return () => document.removeEventListener('fullscreenchange', handler);
  }, []);

  if (isLoading) return <Loading fullScreen />;
  if (!event) {
    return (
      <div className="min-h-screen bg-dark-300 flex items-center justify-center">
        <p className="text-purple-300">Event not found</p>
      </div>
    );
  }

  const primaryColor = event.primary_color || '#7e22ce';
  const secondaryColor = event.secondary_color || '#a855f7';

  return (
    <div
      className="min-h-screen relative overflow-hidden flex"
      style={{ background: `linear-gradient(135deg, #060309 0%, ${primaryColor}15 50%, #060309 100%)` }}
    >
      {/* Background video */}
      {event.background_video_url && (
        <video
          src={event.background_video_url}
          autoPlay loop muted playsInline
          className="absolute inset-0 w-full h-full object-cover opacity-10"
        />
      )}

      {/* Background particles — kept minimal for performance */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {Array.from({ length: 6 }).map((_, i) => (
          <motion.div
            key={i}
            className="absolute rounded-full"
            style={{
              width: Math.random() * 300 + 100,
              height: Math.random() * 300 + 100,
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              background: `radial-gradient(circle, ${primaryColor}20 0%, transparent 70%)`,
            }}
            animate={{
              scale: [1, 1.3, 1],
              opacity: [0.3, 0.6, 0.3],
              x: [0, Math.random() * 100 - 50, 0],
              y: [0, Math.random() * 100 - 50, 0],
            }}
            transition={{
              duration: 8 + Math.random() * 8,
              repeat: Infinity,
              delay: Math.random() * 5,
            }}
          />
        ))}
      </div>

      {/* Fullscreen toggle */}
      <button
        onClick={toggleFullscreen}
        className="absolute top-4 right-4 z-50 p-2 rounded-xl glass text-purple-300 hover:text-white transition-all"
      >
        {isFullscreen ? <Minimize2 size={20} /> : <Maximize2 size={20} />}
      </button>

      {/* Main layout */}
      <div className="relative flex-1 flex flex-col lg:flex-row gap-6 p-6 lg:p-10 items-stretch min-h-screen">

        {/* Left: Branding + QR */}
        <div className="flex flex-col items-center justify-center lg:w-2/5 gap-8">
          {/* Logo */}
          {event.logo_url ? (
            <motion.img
              src={event.logo_url}
              alt={event.name}
              className="max-h-28 max-w-xs object-contain"
              animate={{ scale: [1, 1.03, 1] }}
              transition={{ duration: 4, repeat: Infinity }}
            />
          ) : (
            <motion.div
              className="w-28 h-28 rounded-3xl flex items-center justify-center shadow-2xl"
              style={{ background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})` }}
              animate={{ scale: [1, 1.05, 1], rotate: [0, 2, 0, -2, 0] }}
              transition={{ duration: 5, repeat: Infinity }}
            >
              <Zap size={52} className="text-white" />
            </motion.div>
          )}

          {/* Event name */}
          <div className="text-center">
            <h1
              className="text-4xl lg:text-5xl xl:text-6xl font-display font-bold text-white mb-2"
              style={{ textShadow: `0 0 40px ${primaryColor}80` }}
            >
              {event.name}
            </h1>
            {event.description && (
              <p className="text-purple-300/70 text-lg">{event.description}</p>
            )}
          </div>

          {/* QR Code */}
          <div className="flex flex-col items-center gap-3">
            <motion.div
              className="p-4 bg-white rounded-3xl shadow-2xl"
              animate={{ scale: [1, 1.02, 1] }}
              transition={{ duration: 3, repeat: Infinity }}
              style={{ boxShadow: `0 0 60px ${primaryColor}50` }}
            >
              <QRCodeCanvas
                value={eventUrl}
                size={180}
                level="H"
                bgColor="#ffffff"
                fgColor={primaryColor}
              />
            </motion.div>
            <div className="text-center">
              <motion.p
                className="text-xl font-bold"
                animate={{ opacity: [1, 0.6, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
                style={{ color: secondaryColor }}
              >
                📱 {t('screen.scanToJoin')}
              </motion.p>
              <p className="text-purple-400/70 text-sm font-mono mt-1">{eventUrl}</p>
            </div>
          </div>
        </div>

        {/* Right: Live Leaderboard */}
        <div className="flex-1 flex flex-col">
          <div className="flex items-center gap-3 mb-6">
            <Trophy size={28} className="text-amber-400" />
            <h2 className="text-2xl lg:text-3xl font-display font-bold text-white">
              {t('screen.liveLeaderboard')}
            </h2>
            <motion.div
              animate={{ opacity: [1, 0, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="w-3 h-3 rounded-full bg-red-500 ml-2"
            />
          </div>

          {!leaderboard?.length ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <motion.div
                  animate={{ y: [0, -15, 0], opacity: [0.5, 1, 0.5] }}
                  transition={{ duration: 3, repeat: Infinity }}
                  className="text-6xl mb-4"
                >
                  🎯
                </motion.div>
                <p className="text-purple-300/70 text-xl">{t('leaderboard.empty')}</p>
                <p className="text-purple-400/50 text-base mt-2">{t('screen.joinNow')}</p>
              </div>
            </div>
          ) : (
            <div className="space-y-3 flex-1">
              <AnimatePresence mode="popLayout">
                {leaderboard.slice(0, 10).map((entry: LeaderboardEntry, idx: number) => (
                  <motion.div
                    key={entry.id}
                    layout
                    initial={{ opacity: 0, x: 40, scale: 0.9 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: -40 }}
                    transition={{ type: 'spring', stiffness: 200, damping: 25 }}
                    className={cn(
                      'flex items-center gap-4 p-4 rounded-2xl border transition-all',
                      idx === 0
                        ? 'bg-gradient-to-r from-amber-500/20 to-transparent border-amber-500/30'
                        : idx === 1
                        ? 'bg-gradient-to-r from-gray-500/15 to-transparent border-gray-500/20'
                        : idx === 2
                        ? 'bg-gradient-to-r from-orange-600/15 to-transparent border-orange-600/20'
                        : 'bg-purple-900/10 border-purple-500/10'
                    )}
                  >
                    {/* Rank */}
                    <div className="w-12 text-center flex-shrink-0">
                      {idx < 3 ? (
                        <span className="text-2xl">{getRankEmoji(idx + 1)}</span>
                      ) : (
                        <span className="text-2xl font-bold text-purple-400/60">#{idx + 1}</span>
                      )}
                    </div>

                    {/* Name */}
                    <div className="flex-1 min-w-0">
                      <p className={cn(
                        'font-bold truncate',
                        idx === 0 ? 'text-2xl text-amber-300' :
                        idx === 1 ? 'text-xl text-gray-300' :
                        idx === 2 ? 'text-xl text-orange-300' :
                        'text-lg text-white'
                      )}>
                        {entry.name}
                      </p>
                      <p className="text-purple-400/60 text-sm">
                        {entry.correct_count} correct · {formatTime(entry.completion_time_seconds || 0)}
                      </p>
                    </div>

                    {/* Score */}
                    <div className="text-right flex-shrink-0">
                      <p className={cn(
                        'font-bold font-display',
                        idx === 0 ? 'text-3xl text-amber-400' : 'text-2xl text-white'
                      )}>
                        {entry.total_score}
                      </p>
                      <p className="text-xs text-purple-400/60">pts</p>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
