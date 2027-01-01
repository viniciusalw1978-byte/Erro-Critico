import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = 'Ocorreu um erro inesperado ao acessar seus dados.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed?.error && typeof parsed.error === 'string') {
        if (parsed.error.includes('permission') || parsed.error.includes('insufficient')) {
          readable = 'Permissão recusada ao sincronizar dados. Tente entrar novamente.';
        } else if (parsed.error.includes('Quota')) {
          readable = 'Limite diário de uso do banco atingido. Ele será reiniciado amanhã.';
        }
      }
    } catch {
      // keep default friendly message
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F5F6F8] flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-white border border-[#E2E5EB] rounded-2xl p-6 text-center">
            <h1 className="font-display text-xl font-semibold text-[#14171F]">
              Não foi possível continuar
            </h1>
            <p className="mt-2 text-sm text-[#525B6D] leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#A61C3C] text-white text-sm font-medium hover:bg-[#8E1733] transition-colors cursor-pointer"
            >
              Recarregar aplicativo
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
