import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Globe, Volume2, VolumeX } from 'lucide-react';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { useUIStore } from '../../store/uiStore';
import { audioManager } from '../../lib/audio';
import { cn } from '../../lib/utils';
import toast from 'react-hot-toast';

export default function SettingsPage() {
  const { t } = useTranslation();
  const { language, setLanguage } = useUIStore();
  const [audioEnabled, setAudioEnabled] = useState(true);

  const handleAudioToggle = (enabled: boolean) => {
    setAudioEnabled(enabled);
    audioManager.setEnabled(enabled);
    toast.success(enabled ? 'Audio enabled' : 'Audio muted');
  };

  return (
    <AdminLayout>
      <div className="max-w-2xl space-y-6">
        <div>
          <h1 className="text-3xl font-display font-bold gradient-text">{t('nav.settings')}</h1>
          <p className="text-purple-400/60 text-sm mt-1">Platform preferences and configuration</p>
        </div>

        {/* Language */}
        <div className="card space-y-4">
          <div className="flex items-center gap-2 border-b border-purple-900/30 pb-3">
            <Globe size={18} className="text-purple-400" />
            <h2 className="font-semibold text-purple-200">Language / اللغة</h2>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {(['en', 'ar'] as const).map((lang) => (
              <button
                key={lang}
                onClick={() => setLanguage(lang)}
                className={cn(
                  'p-4 rounded-xl border text-center transition-all',
                  language === lang
                    ? 'bg-purple-500/20 border-purple-500/40 text-purple-200'
                    : 'border-purple-900/30 text-purple-400/60 hover:border-purple-500/20 hover:text-purple-300'
                )}
              >
                <p className="text-2xl mb-1">{lang === 'en' ? '🇬🇧' : '🇪🇬'}</p>
                <p className="font-semibold">{lang === 'en' ? 'English' : 'العربية'}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Audio */}
        <div className="card space-y-4">
          <div className="flex items-center gap-2 border-b border-purple-900/30 pb-3">
            {audioEnabled ? <Volume2 size={18} className="text-purple-400" /> : <VolumeX size={18} className="text-purple-400" />}
            <h2 className="font-semibold text-purple-200">Audio Settings</h2>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Enabled', value: true, icon: '🔊' },
              { label: 'Muted', value: false, icon: '🔇' },
            ].map(({ label, value, icon }) => (
              <button
                key={label}
                onClick={() => handleAudioToggle(value)}
                className={cn(
                  'p-4 rounded-xl border text-center transition-all',
                  audioEnabled === value
                    ? 'bg-purple-500/20 border-purple-500/40 text-purple-200'
                    : 'border-purple-900/30 text-purple-400/60 hover:border-purple-500/20'
                )}
              >
                <p className="text-2xl mb-1">{icon}</p>
                <p className="font-semibold">{label}</p>
              </button>
            ))}
          </div>
        </div>

        {/* About */}
        <div className="card">
          <h2 className="font-semibold text-purple-200 mb-3">About</h2>
          <div className="space-y-2 text-sm text-purple-300/70">
            <div className="flex justify-between">
              <span>Platform</span>
              <span className="text-purple-200 font-medium">Shutter Studio Trivia Arena</span>
            </div>
            <div className="flex justify-between">
              <span>Version</span>
              <span className="text-purple-200 font-medium">1.0.0</span>
            </div>
            <div className="flex justify-between">
              <span>Database</span>
              <span className="text-purple-200 font-medium">Supabase PostgreSQL</span>
            </div>
            <div className="flex justify-between">
              <span>Realtime</span>
              <span className="text-purple-200 font-medium">Supabase Realtime</span>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
