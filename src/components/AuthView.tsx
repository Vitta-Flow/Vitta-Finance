import { Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabase';
import type { LanguageCode } from '../types/finance';

interface AuthViewProps {
  initialLanguage?: LanguageCode;
}

const AUTH_COPY = {
  pt: {
    subtitle: 'Controle financeiro sincronizado em nuvem',
    signInTab: 'Entrar',
    signUpTab: 'Criar Conta',
    nameLabel: 'Seu nome',
    namePlaceholder: 'Como quer ser chamado',
    emailLabel: 'E-mail',
    emailPlaceholder: 'voce@exemplo.com',
    passwordLabel: 'Senha',
    passwordPlaceholder: 'Mínimo 6 caracteres',
    signInBtn: 'Entrar no Vitta Flow',
    signUpBtn: 'Criar minha conta',
    loadingBtn: 'Conectando...',
    checkEmail:
      'Conta criada! Verifique seu e-mail para confirmar o cadastro antes de entrar.',
    missingFields: 'Preencha e-mail e senha (mínimo 6 caracteres).',
  },
  en: {
    subtitle: 'Cloud-synced personal finance control',
    signInTab: 'Sign In',
    signUpTab: 'Create Account',
    nameLabel: 'Your name',
    namePlaceholder: 'Display name',
    emailLabel: 'Email',
    emailPlaceholder: 'you@example.com',
    passwordLabel: 'Password',
    passwordPlaceholder: 'At least 6 characters',
    signInBtn: 'Sign in to Vitta Flow',
    signUpBtn: 'Create account',
    loadingBtn: 'Connecting...',
    checkEmail:
      'Account created! Please check your email to confirm before signing in.',
    missingFields: 'Please enter email and password (at least 6 characters).',
  },
} as const;

export function AuthView({ initialLanguage = 'pt' }: AuthViewProps) {
  const [lang, setLang] = useState<LanguageCode>(initialLanguage);
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [userName, setUserName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const t = AUTH_COPY[lang];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!supabase) return;
    if (!email.trim() || password.length < 6) {
      setErrorMsg(t.missingFields);
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) setErrorMsg(error.message);
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              user_name: userName.trim() || email.trim().split('@')[0],
            },
          },
        });
        if (error) {
          setErrorMsg(error.message);
        } else if (!data.session) {
          setInfoMsg(t.checkEmail);
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Authentication error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#00020e] px-4 py-10 text-white">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#000830] p-6 shadow-2xl sm:p-8">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt="Vitta Flow"
              className="h-11 w-11 rounded-2xl object-cover ring-1 ring-white/15"
            />
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">
                Vitta Flow
              </h1>
              <p className="text-xs text-white/55">{t.subtitle}</p>
            </div>
          </div>

          <div className="flex gap-1 rounded-full border border-white/10 bg-[#00020e] p-1">
            {(['pt', 'en'] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase transition-colors ${
                  lang === code
                    ? 'bg-[#8efe00] text-[#000830]'
                    : 'text-white/50 hover:text-white'
                }`}
              >
                {code}
              </button>
            ))}
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="mb-6 grid grid-cols-2 gap-1.5 rounded-full border border-white/10 bg-[#00020e] p-1">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className={`rounded-full py-2 text-xs font-semibold transition-colors ${
              mode === 'signin'
                ? 'bg-[#8efe00] text-[#000830]'
                : 'text-white/60 hover:text-white'
            }`}
          >
            {t.signInTab}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className={`rounded-full py-2 text-xs font-semibold transition-colors ${
              mode === 'signup'
                ? 'bg-[#8efe00] text-[#000830]'
                : 'text-white/60 hover:text-white'
            }`}
          >
            {t.signUpTab}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-white/70">{t.nameLabel}</span>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                <input
                  type="text"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  placeholder={t.namePlaceholder}
                  className="w-full rounded-xl border border-white/10 bg-[#00020e] py-2.5 pl-10 pr-3.5 text-sm text-white placeholder:text-white/30 focus:border-[#8efe00] focus:outline-none"
                />
              </div>
            </label>
          )}

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-white/70">{t.emailLabel}</span>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t.emailPlaceholder}
                className="w-full rounded-xl border border-white/10 bg-[#00020e] py-2.5 pl-10 pr-3.5 text-sm text-white placeholder:text-white/30 focus:border-[#8efe00] focus:outline-none"
              />
            </div>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-white/70">{t.passwordLabel}</span>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t.passwordPlaceholder}
                className="w-full rounded-xl border border-white/10 bg-[#00020e] py-2.5 pl-10 pr-10 text-sm text-white placeholder:text-white/30 focus:border-[#8efe00] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/45 hover:text-white"
                tabIndex={-1}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </label>

          {errorMsg && (
            <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              {errorMsg}
            </p>
          )}

          {infoMsg && (
            <p className="rounded-xl border border-[#8efe00]/35 bg-[#8efe00]/10 px-3.5 py-2.5 text-xs text-[#8efe00]">
              {infoMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-[#8efe00] py-3 text-sm font-semibold text-[#000830] shadow-[0_0_24px_rgba(142,254,0,0.22)] transition-transform hover:brightness-105 active:scale-[0.99] disabled:opacity-60"
          >
            {submitting
              ? t.loadingBtn
              : mode === 'signin'
                ? t.signInBtn
                : t.signUpBtn}
          </button>
        </form>
      </div>
    </div>
  );
}
