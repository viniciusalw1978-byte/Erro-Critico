import React, { useState } from 'react';
import { Eye, EyeOff, LogOut, UserCheck } from 'lucide-react';
import type { User } from 'firebase/auth';
import { BrandMark } from './BrandMark';

interface AuthViewProps {
  user: User | null;
  characterCount: number;
  authBusy: boolean;
  authError: string | null;
  initialMode?: 'register' | 'login';
  requiredGate?: boolean;
  onLoginWithGoogle: () => Promise<boolean>;
  onRegister: (input: { name: string; username: string; password: string }) => Promise<boolean>;
  onLogin: (input: { username: string; password: string }) => Promise<boolean>;
  onSignOut: () => Promise<void>;
  onClearError: () => void;
  onGoToCharacters: () => void;
}

export function extractUsername(email: string | null | undefined): string {
  if (!email) return '';
  if (email.endsWith('@erro-critico.app')) {
    return email.slice(0, -'@erro-critico.app'.length);
  }
  return email;
}

function GoogleLogo() {
  return (
    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.29v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.61 4.59 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1c.95-2.84 3.6-4.95 6.72-4.95z"
      />
    </svg>
  );
}

export function AuthView({
  user,
  characterCount,
  authBusy,
  authError,
  initialMode = 'register',
  requiredGate = false,
  onLoginWithGoogle,
  onRegister,
  onLogin,
  onSignOut,
  onClearError,
  onGoToCharacters,
}: AuthViewProps) {
  const [mode, setMode] = useState<'register' | 'login'>(initialMode);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const switchMode = (next: 'register' | 'login') => {
    setMode(next);
    setLocalError(null);
    onClearError();
  };

  const handleGoogleSignIn = async () => {
    setLocalError(null);
    onClearError();
    const ok = await onLoginWithGoogle();
    if (ok) {
      onGoToCharacters();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    onClearError();

    const cleanUser = username.trim().replace(/^@+/, '').toLowerCase();
    if (!cleanUser) {
      setLocalError('Informe seu nome de usuário.');
      return;
    }

    if (mode === 'register') {
      if (name.trim().length < 2) {
        setLocalError('Informe seu nome (mínimo 2 caracteres).');
        return;
      }
      if (!/^[a-z0-9._-]{3,30}$/.test(cleanUser)) {
        setLocalError(
          'O usuário deve ter entre 3 e 30 caracteres (letras, números, ponto, traço ou sublinhado).'
        );
        return;
      }
      if (password.length < 6) {
        setLocalError('A senha deve ter pelo menos 6 caracteres.');
        return;
      }
      const ok = await onRegister({
        name: name.trim(),
        username: cleanUser,
        password,
      });
      if (ok) {
        setName('');
        setUsername('');
        setPassword('');
        onGoToCharacters();
      }
    } else {
      if (password.length < 6) {
        setLocalError('Informe sua senha.');
        return;
      }
      const ok = await onLogin({
        username: cleanUser,
        password,
      });
      if (ok) {
        setPassword('');
        onGoToCharacters();
      }
    }
  };

  if (user) {
    const handle = extractUsername(user.email);
    const isEmail = handle.includes('@');
    return (
      <div className="w-full max-w-md mx-auto px-4 sm:px-6 pt-8 pb-16">
        <div className="bg-white border border-[#E2E5EB] rounded-3xl p-6 text-center">
          <div className="flex justify-center">
            {user.photoURL && !avatarFailed ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'Foto da conta'}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="w-20 h-20 rounded-2xl object-cover border border-[#E2E5EB]"
              />
            ) : (
              <BrandMark size="lg" />
            )}
          </div>
          <h1 className="mt-4 font-display text-2xl font-semibold text-[#14171F]">
            {user.displayName || handle || 'Jogador'}
          </h1>
          {handle && (
            <p className="mt-1 font-mono-num text-sm text-[#525B6D] break-all">
              {isEmail ? handle : `@${handle}`}
            </p>
          )}

          <div className="mt-5 py-4 border-y border-[#ECEEF2] flex items-center justify-center gap-2 text-sm text-[#525B6D]">
            <UserCheck className="w-4 h-4 text-[#1F7A54] shrink-0" />
            <span>
              Cadastro salvo na nuvem ·{' '}
              <strong className="font-mono-num text-[#14171F]">{characterCount}</strong>{' '}
              {characterCount === 1 ? 'ficha salva' : 'fichas salvas'}
            </span>
          </div>

          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onGoToCharacters}
              className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#A61C3C] text-white text-sm font-semibold hover:bg-[#8E1733] transition-colors cursor-pointer"
            >
              Ver meus personagens
            </button>
            <button
              type="button"
              onClick={() => void onSignOut()}
              disabled={authBusy}
              className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-[#D4D9E2] bg-white text-sm font-medium text-[#232836] hover:bg-[#F5F6F8] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              {authBusy ? 'Saindo...' : 'Sair da conta'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const displayError = localError || authError;

  return (
    <div className="w-full max-w-md mx-auto px-4 sm:px-6 pt-6 sm:pt-10 pb-16">
      <div className="bg-white border border-[#E2E5EB] rounded-3xl p-6 sm:p-7">
        {/* Brand Emblem & Title */}
        <div className="flex flex-col items-center text-center">
          <BrandMark size="lg" />
          <h1 className="mt-4 font-display text-2xl font-semibold text-[#14171F]">
            Erro-Crítico
          </h1>
          <p className="mt-1 text-sm text-[#525B6D]">
            Entre com sua conta Google para salvar seu cadastro e suas fichas na nuvem.
          </p>
        </div>

        {displayError && (
          <div className="mt-5 p-3.5 rounded-xl bg-[#FDF2F4] border border-[#F5CBD4] text-xs sm:text-sm text-[#A61C3C] leading-relaxed">
            {displayError}
          </div>
        )}

        {/* Primary Google Sign-In */}
        <button
          type="button"
          onClick={() => void handleGoogleSignIn()}
          disabled={authBusy}
          className="mt-6 w-full min-h-[50px] px-5 py-3 rounded-xl bg-white border border-[#D4D9E2] text-[#14171F] text-sm font-semibold hover:bg-[#F5F6F8] active:scale-[0.98] transition-all inline-flex items-center justify-center gap-3 disabled:opacity-60 cursor-pointer shadow-xs"
        >
          <GoogleLogo />
          <span>{authBusy ? 'Conectando...' : 'Entrar com Google'}</span>
        </button>

        {/* Divider */}
        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#E2E5EB]" />
          <span className="text-xs font-medium text-[#8A93A5] whitespace-nowrap">
            ou usar usuário e senha
          </span>
          <div className="h-px flex-1 bg-[#E2E5EB]" />
        </div>

        {/* Mode Switcher */}
        <div className="p-1 bg-[#F1F3F6] rounded-xl grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => switchMode('register')}
            className={`min-h-[42px] px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
              mode === 'register'
                ? 'bg-white text-[#14171F] shadow-xs'
                : 'text-[#525B6D] hover:text-[#14171F]'
            }`}
          >
            Cadastrar
          </button>
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`min-h-[42px] px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
              mode === 'login'
                ? 'bg-white text-[#14171F] shadow-xs'
                : 'text-[#525B6D] hover:text-[#14171F]'
            }`}
          >
            Entrar
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {mode === 'register' && (
            <div>
              <label
                htmlFor="auth-name"
                className="block text-xs font-medium text-[#525B6D] mb-1.5"
              >
                Nome
              </label>
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={60}
                placeholder="Ex.: Vinicius Silva"
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] text-sm text-[#14171F] placeholder:text-[#8A93A5] focus:outline-none focus:bg-white focus:border-[#A61C3C] transition-colors"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="auth-username"
              className="block text-xs font-medium text-[#525B6D] mb-1.5"
            >
              Usuário
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#8A93A5] select-none">
                @
              </span>
              <input
                id="auth-username"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                value={username}
                onChange={(e) => setUsername(e.target.value.replace(/\s+/g, ''))}
                maxLength={30}
                placeholder="seu_usuario"
                className="w-full min-h-[46px] pl-8 pr-3.5 py-2.5 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] text-sm text-[#14171F] placeholder:text-[#8A93A5] focus:outline-none focus:bg-white focus:border-[#A61C3C] transition-colors"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block text-xs font-medium text-[#525B6D] mb-1.5"
            >
              Senha
            </label>
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={6}
                placeholder="Mínimo 6 caracteres"
                className="w-full min-h-[46px] pl-3.5 pr-12 py-2.5 rounded-xl bg-[#F5F6F8] border border-[#E2E5EB] text-sm text-[#14171F] placeholder:text-[#8A93A5] focus:outline-none focus:bg-white focus:border-[#A61C3C] transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-lg text-[#525B6D] hover:text-[#14171F] cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={authBusy}
            className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-[#A61C3C] text-white text-sm font-semibold hover:bg-[#8E1733] active:scale-[0.98] transition-all disabled:opacity-60 cursor-pointer"
          >
            {authBusy
              ? mode === 'register'
                ? 'Criando conta...'
                : 'Entrando...'
              : mode === 'register'
                ? 'Criar conta'
                : 'Entrar'}
          </button>
        </form>

        {!requiredGate && (
          <div className="mt-5 pt-4 border-t border-[#ECEEF2] text-center">
            <button
              type="button"
              onClick={onGoToCharacters}
              className="min-h-[44px] px-3 py-2 text-xs font-medium text-[#525B6D] hover:text-[#14171F] transition-colors cursor-pointer"
            >
              Continuar sem conta (salvar apenas neste aparelho)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
