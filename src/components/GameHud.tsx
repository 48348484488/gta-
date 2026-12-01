import type { HudSnapshot } from '../game2d';
import type { WeaponKind } from '../gameLogic';

interface GameHudProps {
  hud: HudSnapshot;
  onSelectWeapon: (w: WeaponKind) => void;
  onToggleMute: () => void;
  onToggleDayNight: () => void;
  onPause: () => void;
  onRestart: () => void;
}

export function GameHud({
  hud,
  onSelectWeapon,
  onToggleMute,
  onToggleDayNight,
  onPause,
  onRestart,
}: GameHudProps) {
  if (hud.phase !== 'playing') return null;

  const hpPct = Math.max(0, Math.min(100, (hud.health / hud.maxHealth) * 100));
  const armorPct = Math.max(0, Math.min(100, (hud.armor / hud.maxArmor) * 100));

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3.5 select-none">
      {/* Top Row: Left Vitality+Mission & Right Money+Wanted+Weapons+Utility */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left Cluster */}
        <div className="pointer-events-auto flex flex-col gap-2 max-w-[320px]">
          <div className="flex items-center gap-3 bg-[#0b101a]/90 border border-slate-700/80 px-3 py-2 shadow-lg">
            <div className="w-10 h-10 bg-slate-950 border border-slate-700 flex items-center justify-center shrink-0">
              {hud.icons.player ? (
                <img
                  src={hud.icons.player}
                  alt="Protagonista"
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 object-contain [image-rendering:pixelated]"
                />
              ) : (
                <svg viewBox="0 0 24 24" className="w-6 h-6 text-cyan-400" fill="currentColor">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M5 20c0-3.8 3.1-6 7-6s7 2.2 7 6" />
                </svg>
              )}
            </div>

            <div className="flex flex-col gap-1.5 min-w-[172px]">
              {/* Health Bar with delayed trailing ghost transition */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold tracking-wider text-rose-400 w-6">HP</span>
                <div className="relative flex-1 h-2.5 bg-slate-950 border border-slate-700 overflow-hidden">
                  <div
                    className="absolute inset-y-0 left-0 bg-rose-300/60 transition-[width] duration-500 ease-out"
                    style={{ width: `${hpPct}%` }}
                  />
                  <div
                    className="relative h-full bg-rose-500 transition-[width] duration-100"
                    style={{ width: `${hpPct}%` }}
                  />
                </div>
                <span className="font-mono text-[11px] font-bold tabular-nums text-slate-100 w-7 text-right">
                  {hud.health}
                </span>
              </div>

              {/* Armor Bar */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold tracking-wider text-sky-400 w-6">COL</span>
                <div className="relative flex-1 h-2 bg-slate-950 border border-slate-700 overflow-hidden">
                  <div
                    className="h-full bg-sky-400 transition-[width] duration-150"
                    style={{ width: `${armorPct}%` }}
                  />
                </div>
                <span className="font-mono text-[11px] font-bold tabular-nums text-slate-200 w-7 text-right">
                  {hud.armor}
                </span>
              </div>
            </div>
          </div>

          {/* Compact Mission Card */}
          <div className="bg-[#0b101a]/90 border border-amber-500/50 px-3 py-2 shadow-lg">
            <div className="text-[11px] font-bold tracking-wide text-amber-300 truncate">
              {hud.missionTitle}
            </div>
            <div className="text-[11.5px] leading-snug text-slate-200 mt-0.5">
              {hud.missionObjective}
            </div>
          </div>
        </div>

        {/* Top-Right Cluster: Money, Wanted Stars, Weapon Slots, Utility */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="flex items-center gap-3 bg-[#0b101a]/90 border border-slate-700/80 px-3 py-2 shadow-lg">
            {/* Money Readout */}
            <div className="flex items-center gap-2 pr-3 border-r border-slate-700/80">
              {hud.icons.cash && (
                <img
                  src={hud.icons.cash}
                  alt="Dinheiro"
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 object-contain [image-rendering:pixelated]"
                />
              )}
              <div className="flex flex-col leading-none">
                <span className="text-[9px] font-semibold tracking-wider text-slate-400">CAIXA</span>
                <span
                  className="font-display text-2xl font-bold tracking-tight text-emerald-400 tabular-nums"
                  data-testid="hud-money"
                >
                  ${hud.money.toLocaleString('pt-BR')}
                </span>
              </div>
            </div>

            {/* Wanted Stars + Realistic Search/Disguise Status */}
            <div className="flex flex-col items-end leading-none">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="text-[9px] font-semibold tracking-wider text-slate-400">
                  PROCURADO
                </span>
                {hud.wantedLevel > 0 && hud.policeSearchStatus !== 'none' && (
                  <span
                    data-testid="hud-search-status"
                    className={`text-[9px] font-bold tracking-wider ${
                      hud.policeSearchStatus === 'spotted'
                        ? 'text-rose-400'
                        : hud.policeSearchStatus === 'disguised'
                          ? 'text-cyan-300'
                          : 'text-amber-300'
                    }`}
                  >
                    {hud.policeSearchStatus === 'spotted'
                      ? 'AVISTADO'
                      : hud.policeSearchStatus === 'disguised'
                        ? 'DISFARCE'
                        : 'BUSCANDO'}
                  </span>
                )}
              </div>
              <div
                className={`flex items-center gap-1 ${
                  hud.wantedLevel > 0 && hud.policeSearchStatus !== 'spotted' ? 'animate-pulse' : ''
                }`}
                aria-label={`Nível de procurado ${hud.wantedLevel} de 5`}
              >
                {[1, 2, 3, 4, 5].map((starIdx) => {
                  const active = starIdx <= hud.wantedLevel;
                  return (
                    <svg
                      key={starIdx}
                      viewBox="0 0 24 24"
                      className={`w-4 h-4 ${
                        !active
                          ? 'text-slate-700'
                          : hud.policeSearchStatus === 'disguised'
                            ? 'text-cyan-400'
                            : 'text-amber-400'
                      }`}
                      fill={active ? 'currentColor' : 'none'}
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <polygon points="12 2 15.1 8.6 22 9.3 16.8 14 18.4 21 12 17.3 5.6 21 7.2 14 2 9.3 8.9 8.6 12 2" />
                    </svg>
                  );
                })}
              </div>
            </div>

            {/* Utility Controls & Day/Night Clock */}
            <div className="flex items-center gap-1.5 pl-2 border-l border-slate-700/80">
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-daynight-toggle"
                aria-label={`Alternar dia e noite (${hud.dayPhase} ${hud.timeLabel}) [T]`}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleDayNight();
                }}
                className={`h-8 px-2 flex items-center gap-1.5 border text-[11px] font-mono font-bold tabular-nums transition-colors ${
                  hud.isNight
                    ? 'bg-indigo-950/90 border-indigo-400/70 text-indigo-200 hover:bg-indigo-900'
                    : 'bg-slate-900 border-amber-400/50 text-amber-200 hover:bg-slate-800'
                }`}
                title="Alternar Dia/Noite [T]"
              >
                {hud.isNight ? (
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-indigo-300" fill="currentColor">
                    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-amber-300" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
                  </svg>
                )}
                <span>{hud.timeLabel}</span>
              </button>

              <button
                type="button"
                tabIndex={-1}
                aria-label={hud.muted ? 'Ativar áudio (M)' : 'Silenciar áudio (M)'}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleMute();
                }}
                className="w-8 h-8 flex items-center justify-center bg-slate-900 border border-slate-700 text-slate-200 hover:bg-slate-800 hover:border-slate-500 transition-colors"
                title="Áudio [M]"
              >
                {hud.muted ? (
                  <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 5L6 9H2v6h4l5 4V5z" />
                    <line x1="23" y1="9" x2="17" y2="15" />
                    <line x1="17" y1="9" x2="23" y2="15" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 5L6 9H2v6h4l5 4V5z" />
                    <path d="M15.5 8.5a5 5 0 0 1 0 7" />
                  </svg>
                )}
              </button>

              <button
                type="button"
                tabIndex={-1}
                aria-label="Pausar jogo (P ou Esc)"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onPause();
                }}
                className="w-8 h-8 flex items-center justify-center bg-slate-900 border border-slate-700 text-slate-200 hover:bg-slate-800 hover:border-slate-500 transition-colors"
                title="Pausar [P / Esc]"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
                  <rect x="6" y="5" width="4" height="14" />
                  <rect x="14" y="5" width="4" height="14" />
                </svg>
              </button>

              <button
                type="button"
                tabIndex={-1}
                aria-label="Reiniciar jogo"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onRestart();
                }}
                className="w-8 h-8 flex items-center justify-center bg-slate-900 border border-slate-700 text-slate-200 hover:bg-slate-800 hover:border-slate-500 transition-colors"
                title="Reiniciar"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
              </button>
            </div>
          </div>

          {/* Weapon Selector + Realistic Magazine & Reserve Ammo */}
          <div className="flex items-center gap-1.5 bg-[#0b101a]/90 border border-slate-700/80 px-2.5 py-1.5 shadow-lg">
            {(
              [
                { id: 'fists', key: '1', label: 'Punhos', disabled: false },
                { id: 'pistol', key: '2', label: 'Pistola', disabled: false },
                { id: 'smg', key: '3', label: 'SMG', disabled: !hud.hasSmg },
              ] as const
            ).map((w) => {
              const active = hud.weapon === w.id;
              const holstered = active && w.id !== 'fists' && !hud.weaponDrawn;
              return (
                <button
                  key={w.id}
                  type="button"
                  tabIndex={-1}
                  disabled={w.disabled}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectWeapon(w.id);
                  }}
                  title={holstered ? 'No coldre — pressione [2]/[3] ou clique para sacar' : undefined}
                  className={`px-2 py-1 text-[11px] font-semibold border transition-colors whitespace-nowrap ${
                    active && !holstered
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : holstered
                        ? 'bg-slate-900/90 border-slate-500/80 text-slate-300 hover:border-amber-400/70'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500 disabled:opacity-35'
                  }`}
                >
                  [{w.key}] {w.label}
                  {holstered && <span className="ml-1 text-[9px] uppercase text-slate-400">(coldre)</span>}
                </button>
              );
            })}

            <div className="flex items-center gap-2 pl-2 ml-1 border-l border-slate-700/80">
              {hud.icons.smg && (
                <img
                  src={hud.icons.smg}
                  alt="Munição"
                  referrerPolicy="no-referrer"
                  className="w-5 h-5 object-contain [image-rendering:pixelated]"
                />
              )}
              {hud.weapon === 'fists' ? (
                <span className="font-mono text-xs font-bold tabular-nums text-cyan-300">∞</span>
              ) : hud.isReloading ? (
                <div className="flex flex-col gap-0.5 min-w-[78px]" data-testid="hud-reloading">
                  <span className="font-mono text-[10px] font-bold text-amber-300 tracking-wide">
                    RECARREGANDO
                  </span>
                  <div className="h-1.5 bg-slate-950 border border-slate-700 overflow-hidden">
                    <div
                      className="h-full bg-amber-400 transition-[width] duration-75"
                      style={{ width: `${Math.round(hud.reloadProgress * 100)}%` }}
                    />
                  </div>
                </div>
              ) : (
                <div className="flex items-baseline gap-1 font-mono tabular-nums" data-testid="hud-ammo">
                  <span className={`text-xs font-bold ${hud.magAmmo <= 3 ? 'text-rose-400' : 'text-cyan-300'}`}>
                    {hud.magAmmo}/{hud.magSize}
                  </span>
                  <span className="text-[10px] text-slate-400">· {hud.ammo}</span>
                  {hud.magAmmo < hud.magSize && hud.ammo > 0 && (
                    <span className="text-[9px] text-amber-300 ml-0.5">[R]</span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Story Radio Speech (center) & Vehicle/Context Prompt (right) */}
      <div className="flex items-end justify-between gap-4">
        <div className="w-[170px] shrink-0" />

        {hud.activeSpeech && (
          <div
            className="pointer-events-none max-w-lg bg-[#0b101a]/95 border-2 border-amber-400/70 px-3.5 py-2.5 shadow-xl flex items-center gap-3"
            data-testid="story-speech-banner"
          >
            {(hud.activeSpeech.role === 'vinnie'
              ? hud.icons.vinnie
              : hud.activeSpeech.role === 'viktor'
                ? hud.icons.viktor
                : hud.icons.player) && (
              <div className="w-11 h-11 bg-slate-950 border border-slate-700 flex items-center justify-center shrink-0">
                <img
                  src={
                    (hud.activeSpeech.role === 'vinnie'
                      ? hud.icons.vinnie
                      : hud.activeSpeech.role === 'viktor'
                        ? hud.icons.viktor
                        : hud.icons.player) || ''
                  }
                  alt={hud.activeSpeech.speaker}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 object-contain [image-rendering:pixelated]"
                />
              </div>
            )}
            <div className="flex flex-col min-w-0">
              <span
                className={`text-[10px] font-bold uppercase tracking-wider ${
                  hud.activeSpeech.role === 'vinnie'
                    ? 'text-cyan-300'
                    : hud.activeSpeech.role === 'viktor'
                      ? 'text-rose-400'
                      : 'text-amber-300'
                }`}
              >
                {hud.activeSpeech.speaker}
              </span>
              <p className="text-xs text-slate-100 leading-snug mt-0.5">{hud.activeSpeech.text}</p>
            </div>
          </div>
        )}

        <div className="flex items-end justify-end min-w-[180px]">
          {(hud.inVehicle || hud.contextPrompt) && (
            <div className="pointer-events-auto flex items-center gap-3 bg-[#0b101a]/92 border border-slate-700/90 px-3.5 py-2 shadow-lg">
              {hud.inVehicle && hud.vehicleName && (
                <div className="flex items-center gap-3 pr-3 border-r border-slate-700/80">
                  <div className="flex flex-col leading-none">
                    <span className="text-[10px] font-bold tracking-wider text-cyan-400">
                      {hud.vehicleName}
                    </span>
                    <span className="font-mono text-base font-bold tabular-nums text-slate-100 mt-0.5">
                      {hud.vehicleSpeedKmh} km/h
                    </span>
                  </div>
                  <div className="flex flex-col leading-none">
                    <span className="text-[9px] text-slate-400">MOTOR</span>
                    <span className="font-mono text-xs font-bold tabular-nums text-emerald-400 mt-0.5">
                      {hud.vehicleHp}%
                    </span>
                  </div>
                </div>
              )}
              {hud.contextPrompt && (
                <span className="text-xs font-semibold text-amber-300 whitespace-nowrap">
                  {hud.contextPrompt}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
