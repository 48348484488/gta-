import type { HudSnapshot } from '../game2d';

interface GameModalsProps {
  hud: HudSnapshot;
  onStartStory: () => void;
  onRestartFast: () => void;
  onAdvanceCutscene: () => void;
  onSkipCutscene: () => void;
  onResume: () => void;
  onTitle: () => void;
}

export function GameModals({
  hud,
  onStartStory,
  onRestartFast,
  onAdvanceCutscene,
  onSkipCutscene,
  onResume,
  onTitle,
}: GameModalsProps) {
  if (hud.phase === 'playing') return null;

  if (hud.phase === 'title') {
    return (
      <div
        className="fixed inset-0 z-20 flex flex-col justify-between p-6 md:p-10 bg-gradient-to-r from-[#070a12]/85 via-[#070a12]/45 to-transparent"
        data-testid="title-overlay"
      >
        <div className="h-4" />

        <div className="max-w-md flex flex-col items-start gap-5">
          <svg
            viewBox="0 0 390 128"
            className="w-[360px] max-w-full h-auto drop-shadow-[0_6px_0_rgba(5,7,12,0.95)]"
            aria-label="Vice Pixel 2D"
            role="img"
          >
            <circle cx="54" cy="58" r="38" fill="#f59e0b" stroke="#0b101a" strokeWidth="4" />
            <rect x="16" y="64" width="76" height="6" fill="#e11d48" />
            <rect x="20" y="75" width="68" height="5" fill="#be123c" />
            <path
              d="M52 94 L56 48 L40 36 M56 48 L74 34 M56 50 L34 49 M56 50 L78 52 M56 46 L55 24"
              stroke="#0b101a"
              strokeWidth="4.5"
              strokeLinecap="square"
              fill="none"
            />
            <text
              x="108"
              y="56"
              fill="#f8fafc"
              stroke="#0b101a"
              strokeWidth="7"
              paintOrder="stroke fill"
              fontFamily="'Barlow Condensed', sans-serif"
              fontSize="46"
              fontWeight="800"
              letterSpacing="1"
            >
              VICE PIXEL
            </text>
            <rect x="110" y="68" width="148" height="32" fill="#e11d48" stroke="#0b101a" strokeWidth="3.5" />
            <text
              x="184"
              y="91"
              textAnchor="middle"
              fill="#fef08a"
              fontFamily="'Barlow Condensed', sans-serif"
              fontSize="20"
              fontWeight="800"
              letterSpacing="1.5"
            >
              MODO HISTÓRIA
            </text>
            <text
              x="270"
              y="90"
              fill="#22d3ee"
              stroke="#0b101a"
              strokeWidth="4"
              paintOrder="stroke fill"
              fontFamily="'JetBrains Mono', monospace"
              fontSize="14"
              fontWeight="700"
            >
              GTA 2D
            </text>
          </svg>

          <p className="text-sm text-slate-200 max-w-sm leading-relaxed">
            Assuma o papel de Rico Vega: enfrente os Lobos Roxos, assalte o Banco Central, despiste a polícia e derrube Don Viktor no Cassino da Orla.
          </p>

          <div className="flex items-center gap-3">
            <button
              type="button"
              data-start="true"
              onClick={onStartStory}
              className="px-7 py-3 bg-amber-400 hover:bg-amber-300 text-slate-950 font-display text-lg font-bold tracking-wide uppercase border-2 border-slate-950 shadow-[0_4px_0_#05070c] active:translate-y-0.5 transition-colors whitespace-nowrap"
            >
              Jogar Agora
            </button>
          </div>
        </div>

        <div className="text-xs font-mono text-slate-300/90 tracking-wide">
          WASD Andar · Shift Correr · F Dirigir · Clique / Espaço Atirar · R Recarregar · 1-3 Armas · E Comprar / Reparar · Esc Pausar
        </div>
      </div>
    );
  }

  if (hud.phase === 'cutscene' && hud.cutsceneLine) {
    const portraitSrc =
      hud.cutsceneLine.role === 'vinnie'
        ? hud.icons.vinnie
        : hud.cutsceneLine.role === 'viktor'
          ? hud.icons.viktor
          : hud.icons.player;

    return (
      <div
        className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-auto"
        data-testid="cutscene-overlay"
      >
        {/* Top Letterbox Cinema Bar */}
        <div className="h-14 bg-[#05070c] border-b border-slate-800/80 px-6 flex items-center justify-between">
          <span className="font-mono text-xs tracking-widest uppercase text-amber-400">
            Cena de Abertura · {hud.cutsceneIndex + 1} / {hud.cutsceneTotal}
          </span>
          <button
            type="button"
            data-skip-cutscene="true"
            onClick={onSkipCutscene}
            className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-semibold border border-slate-700 transition-colors"
          >
            Pular [Esc]
          </button>
        </div>

        <div className="flex-1" />

        {/* Bottom Letterbox + Story Dialogue Card */}
        <div className="bg-[#05070c] border-t border-slate-800/80 px-6 py-4 flex justify-center">
          <div className="w-full max-w-2xl flex items-center gap-4">
            <div className="w-16 h-16 bg-slate-950 border-2 border-amber-400/70 flex items-center justify-center shrink-0">
              {portraitSrc && (
                <img
                  src={portraitSrc}
                  alt={hud.cutsceneLine.speaker}
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 object-contain [image-rendering:pixelated]"
                />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div
                className={`text-xs font-bold uppercase tracking-wider ${
                  hud.cutsceneLine.role === 'vinnie' ? 'text-cyan-300' : 'text-amber-300'
                }`}
              >
                {hud.cutsceneLine.speaker}
              </div>
              <p className="text-sm md:text-base text-slate-100 leading-snug mt-1">
                {hud.cutsceneLine.text}
              </p>
            </div>

            <button
              type="button"
              data-next-cutscene="true"
              onClick={onAdvanceCutscene}
              className="px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs uppercase tracking-wider border border-slate-950 shrink-0 transition-colors"
            >
              {hud.cutsceneIndex < hud.cutsceneTotal - 1 ? 'Próximo [Espaço]' : 'Começar Missão'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (hud.phase === 'paused') {
    return (
      <div className="fixed inset-0 z-20 flex items-center justify-center p-6 bg-[#05070c]/75">
        <div
          className="w-full max-w-sm bg-[#0f1624] border-2 border-slate-600 p-6 flex flex-col gap-5 shadow-2xl"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-title"
        >
          <div>
            <h2 id="pause-title" className="font-display text-3xl font-bold tracking-wide text-slate-50">
              JOGO PAUSADO
            </h2>
            <p className="text-xs text-slate-400 mt-1">{hud.missionTitle}</p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="bg-slate-950/90 border border-slate-800 px-3 py-2">
              <div className="text-[10px] text-slate-400 uppercase">Caixa</div>
              <div className="font-mono text-base font-bold text-emerald-400 tabular-nums">
                ${hud.money.toLocaleString('pt-BR')}
              </div>
            </div>
            <div className="bg-slate-950/90 border border-slate-800 px-3 py-2">
              <div className="text-[10px] text-slate-400 uppercase">Procurado</div>
              <div className="font-mono text-base font-bold text-amber-400 tabular-nums">
                {hud.wantedLevel} / 5 ★
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={onResume}
              className="w-full py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm border border-slate-950 transition-colors"
            >
              Continuar
            </button>
            <button
              type="button"
              onClick={onRestartFast}
              className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-sm border border-slate-600 transition-colors"
            >
              Reiniciar História
            </button>
            <button
              type="button"
              onClick={onTitle}
              className="w-full py-2 bg-transparent hover:bg-slate-900 text-slate-300 font-semibold text-xs border border-slate-700 transition-colors"
            >
              Voltar ao Menu
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isVictory = hud.phase === 'victory';

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center p-6 bg-[#05070c]/80">
      <div
        className={`w-full max-w-md bg-[#0f1624] border-2 p-6 flex flex-col gap-5 shadow-2xl ${
          isVictory ? 'border-emerald-400' : 'border-rose-500'
        }`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="end-modal-title"
      >
        <div>
          <h2
            id="end-modal-title"
            className={`font-display text-4xl font-bold tracking-wide ${
              isVictory ? 'text-emerald-400' : 'text-rose-500'
            }`}
          >
            {isVictory ? 'CIDADE DOMINADA!' : 'WASTED'}
          </h2>
          <p className="text-sm text-slate-300 mt-1">
            {isVictory
              ? 'Don Viktor foi derrotado e Rico Vega assumiu o controle absoluto de Vice Pixel!'
              : 'Rico Vega caiu nas ruas de Vice Pixel antes de concluir a história.'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="bg-slate-950/90 border border-slate-800 px-3 py-2.5">
            <div className="text-[10px] text-slate-400 uppercase">Dinheiro</div>
            <div className="font-mono text-lg font-bold text-emerald-400 tabular-nums">
              ${hud.money.toLocaleString('pt-BR')}
            </div>
          </div>
          <div className="bg-slate-950/90 border border-slate-800 px-3 py-2.5">
            <div className="text-[10px] text-slate-400 uppercase">Recorde</div>
            <div className="font-mono text-lg font-bold text-amber-300 tabular-nums">
              ${hud.bestMoney.toLocaleString('pt-BR')}
            </div>
          </div>
          <div className="bg-slate-950/90 border border-slate-800 px-3 py-2.5">
            <div className="text-[10px] text-slate-400 uppercase">
              {isVictory ? 'Veículos' : 'Capítulo'}
            </div>
            <div className="font-mono text-lg font-bold text-cyan-300 tabular-nums">
              {isVictory ? hud.carsStolen : `${hud.missionNumber} / 5`}
            </div>
          </div>
          <div className="bg-slate-950/90 border border-slate-800 px-3 py-2.5">
            <div className="text-[10px] text-slate-400 uppercase">Tempo / Baixas</div>
            <div className="font-mono text-lg font-bold text-slate-100 tabular-nums">
              {hud.elapsedSec}s · {hud.kills}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onRestartFast}
            className="flex-1 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm border border-slate-950 transition-colors"
          >
            {isVictory ? 'Jogar Novamente' : 'Tentar Novamente'}
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm border border-slate-600 transition-colors"
          >
            Menu
          </button>
        </div>
      </div>
    </div>
  );
}
