import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Zap, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { verifyAdminToken } from '../../lib/auth';
import { DEFAULT_ADMIN_EMAIL, DEFAULT_ADMIN_PASSWORD } from '../../lib/constants';
import { api, ApiError } from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Loading } from '../../components/ui/Loading';
import toast from 'react-hot-toast';

interface LoginResponse {
  token: string;
  user: { id: string; email: string };
  session?: { access_token: string; refresh_token: string };
}

export default function LoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { setAuth, isAuthenticated, adminUser } = useAuthStore();
  const [email, setEmail] = useState(DEFAULT_ADMIN_EMAIL);
  const [password, setPassword] = useState(DEFAULT_ADMIN_PASSWORD);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  useEffect(() => {
    let cancelled = false;

    const checkExisting = async () => {
      if (isAuthenticated && adminUser?.access_token) {
        const valid = await verifyAdminToken(adminUser.access_token);
        if (!cancelled && valid) {
          navigate('/admin/dashboard', { replace: true });
        }
      }
      if (!cancelled) setCheckingSession(false);
    };

    void checkExisting();
    return () => { cancelled = true; };
  }, [isAuthenticated, adminUser?.access_token, navigate]);

  useEffect(() => {
    if (isAuthenticated && !checkingSession) {
      navigate('/admin/dashboard', { replace: true });
    }
  }, [isAuthenticated, checkingSession, navigate]);

  if (checkingSession || isAuthenticated) {
    return <Loading fullScreen />;
  }

  const validate = () => {
    const errs: typeof errors = {};
    if (!email) errs.email = 'Email is required';
    if (!password) errs.password = 'Password is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      const response = await api.post<LoginResponse>('/auth/login', { email, password });
      const accessToken = response.session?.access_token || response.token;

      setAuth({
        id: response.user.id,
        email: response.user.email,
        access_token: accessToken,
        role: 'admin',
      });
      toast.success('Welcome back!');
      navigate('/admin/dashboard');
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        toast.error(err.message);
      } else {
        const msg = err instanceof Error ? err.message : 'Login failed';
        if (msg.includes('Failed to fetch') || msg.includes('NetworkError')) {
          toast.error('Cannot reach the server. Run npm run dev from the project root.');
        } else {
          toast.error(t('auth.invalidCredentials'));
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-dark-300 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-purple-900/20 blur-[120px] pointer-events-none" />

      <div className="relative w-full max-w-md">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-purple-700 to-purple-400 mb-5 shadow-purple-glow">
            <Zap size={36} className="text-white" />
          </div>
          <h1 className="text-3xl font-display font-bold gradient-text mb-1">
            Shutter Studio
          </h1>
          <p className="text-purple-400/80 text-sm font-medium tracking-wider uppercase">
            Trivia Arena — Admin
          </p>
        </div>

        <div className="glass-strong rounded-2xl p-8 shadow-2xl">
          <h2 className="text-xl font-semibold text-purple-100 mb-6">{t('auth.loginTitle')}</h2>

          <form onSubmit={handleLogin} className="space-y-5" noValidate>
            <Input
              id="admin-email"
              label={t('auth.email')}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="abdelghany@admin.com"
              leftIcon={<Mail size={16} />}
              error={errors.email}
              autoComplete="email"
            />

            <Input
              id="admin-password"
              label={t('auth.password')}
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              leftIcon={<Lock size={16} />}
              rightIcon={
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-purple-400 hover:text-purple-200 transition-colors"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              }
              error={errors.password}
              autoComplete="current-password"
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={loading}
              className="w-full mt-2"
            >
              {loading ? t('auth.loggingIn') : t('auth.login')}
            </Button>
          </form>
        </div>

        <p className="text-center text-purple-400/40 text-xs mt-6">
          © {new Date().getFullYear()} Shutter Studio. All rights reserved.
        </p>
      </div>
    </div>
  );
}
