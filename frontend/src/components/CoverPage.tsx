import React from 'react';
import { ArrowRight, BarChart3, CalendarClock, Coins, Scale, ShieldCheck } from 'lucide-react';
import { PageId } from '../types';

interface CoverPageProps {
  acs: string[];
  onEnter: (targetPage?: PageId) => void;
}

export const CoverPage: React.FC<CoverPageProps> = ({ acs, onEnter }) => {
  const pillars: { id: PageId; title: string; desc: string; icon: React.ReactNode }[] = [
    {
      id: 'home',
      title: 'Visão Executiva',
      desc: 'Consolidado estratégico de benefícios fiscais (Suspensão & Isenção) por Ato Concessório.',
      icon: <BarChart3 className="w-5 h-5 text-[#f5b800]" />,
    },
    {
      id: 'ganhos-impo',
      title: 'Ganhos Fiscais (Impo & MI)',
      desc: 'Apuração detalhada de Saving, Cash e demonstrativo de ICMS por operação.',
      icon: <Coins className="w-5 h-5 text-[#f5b800]" />,
    },
    {
      id: 'saldos-impo',
      title: 'Saldos & Comprovação',
      desc: 'Monitoramento de aquisições, exportações, comprovação de insumos e nacionalização.',
      icon: <Scale className="w-5 h-5 text-[#f5b800]" />,
    },
    {
      id: 'vencimentos',
      title: 'Controles do AC',
      desc: 'Acompanhamento de prazos de vencimento, vigência, aditivos e índice cambial.',
      icon: <CalendarClock className="w-5 h-5 text-[#f5b800]" />,
    },
  ];

  return (
    <div className="min-h-screen relative overflow-hidden bg-gradient-to-br from-[#051224] via-[#08203e] to-[#0d335c] text-white flex flex-col justify-between">
      <div className="pointer-events-none absolute -top-40 -right-40 w-[520px] h-[520px] rounded-full bg-[#f5b800]/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-48 -left-40 w-[520px] h-[520px] rounded-full bg-blue-400/10 blur-3xl" />

      <header className="relative z-10 max-w-6xl w-full mx-auto px-6 pt-8 flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-4 bg-white/95 px-5 py-2.5 rounded-2xl shadow-lg">
          <img src="/logos/pibernat-dark.svg" alt="Pibernat Logística" className="h-7 w-auto object-contain" />
          <span className="h-5 w-px bg-slate-300" />
          <img src="/logos/cba.svg" alt="CBA" className="h-7 w-auto object-contain" />
        </div>

        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-blue-100 backdrop-blur-sm">
          <ShieldCheck className="w-4 h-4 text-[#f5b800]" />
          <span>Regime Especial • Drawback Suspensão & Isenção</span>
        </div>
      </header>

      <main className="relative z-10 max-w-6xl w-full mx-auto px-6 py-12 flex-1 flex flex-col justify-center">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#f5b800] mb-4">
            <span className="w-6 h-0.5 bg-[#f5b800]" />
            Gestão Estratégica de Benefícios Fiscais — CBA
          </div>

          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight text-white">
            Painel Executivo
            <span className="block text-[#f5b800] mt-1">Drawback CBA</span>
          </h1>

          <p className="mt-5 text-base sm:text-lg text-blue-100/90 leading-relaxed max-w-2xl">
            Acompanhamento integrado de Atos Concessórios (Suspensão e Isenção), apuração de ganhos tributários
            (Saving, Cash e ICMS), saldos de aquisição e exportação, comprovação e nacionalização.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              onClick={() => onEnter('home')}
              className="group inline-flex items-center gap-3 bg-[#f5b800] hover:bg-[#e5ab00] text-[#071930] font-bold text-sm sm:text-base px-7 py-3.5 rounded-xl shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
            >
              <span>Acessar Painel</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>

            {acs.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-blue-200/90 bg-white/5 border border-white/10 px-4 py-2.5 rounded-xl">
                <span className="text-blue-300/80 font-medium">{acs.length} ACs monitorados:</span>
                {acs.slice(0, 8).map((ac) => (
                  <span
                    key={ac}
                    className="px-2 py-0.5 rounded-md bg-white/10 text-white font-semibold tabular-nums"
                  >
                    {ac}
                  </span>
                ))}
                {acs.length > 8 && (
                  <span className="px-2 py-0.5 rounded-md bg-white/10 text-[#f5b800] font-semibold">
                    +{acs.length - 8}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {pillars.map((p) => (
            <button
              key={p.id}
              onClick={() => onEnter(p.id)}
              className="text-left group bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 hover:border-[#f5b800]/50 rounded-2xl p-5 transition-all backdrop-blur-sm cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                {p.icon}
              </div>
              <div className="font-semibold text-sm text-white flex items-center justify-between gap-2">
                <span>{p.title}</span>
                <ArrowRight className="w-3.5 h-3.5 text-blue-300 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
              </div>
              <p className="mt-1.5 text-xs text-blue-200/80 leading-relaxed">{p.desc}</p>
            </button>
          ))}
        </div>
      </main>

      <footer className="relative z-10 max-w-6xl w-full mx-auto px-6 py-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-blue-200/70">
        <span>CBA • Companhia Brasileira de Alumínio — Drawback Analytics</span>
        <span>Desenvolvido por Pibernat Logística • Dados BigQuery (Sesiom)</span>
      </footer>
    </div>
  );
};
