import { useEffect, useRef, useState } from 'react';
import { Gta2DGame, type HudSnapshot } from './game2d';
import { createInitialMissionState, createInitialPlayerStats, OPENING_CUTSCENE_BEATS } from './gameLogic';
import { GameHud } from './components/GameHud';
import { MobileControls } from './components/MobileControls';
import { GameModals } from './components/GameModals';

declare global {
  interface Window {
    __GTA_GAME__?: Gta2DGame;
  }
}

function createInitialHud(): HudSnapshot {
  const stats = createInitialPlayerStats();
  const mission = createInitialMissionState();
  return {
    phase: 'title',
    money: stats.money,
    bestMoney: stats.money,
    wantedLevel: stats.wantedLevel,
    policeSearchStatus: 'none',
    health: stats.health,
    maxHealth: stats.maxHealth,
    armor: stats.armor,
    maxArmor: stats.maxArmor,
    weapon: stats.weapon,
    weaponDrawn: false,
    hasSmg: stats.hasSmg,
    magAmmo: stats.pistolMag,
    magSize: 12,
    ammo: stats.ammo,
    isReloading: false,
    reloadProgress: 0,
    inVehicle: false,
    vehicleName: null,
    vehicleHp: 0,
    vehicleSpeedKmh: 0,
    kills: 0,
    carsStolen: 0,
    elapsedSec: 0,
    missionNumber: mission.currentMission,
    missionTitle: mission.title,
    missionObjective: mission.objectiveText,
    contextPrompt: null,
    muted: false,
    spritesReady: false,
    dayPhase: 'DIA',
    timeLabel: '09:00',
    isNight: false,
    cutsceneIndex: 0,
    cutsceneTotal: OPENING_CUTSCENE_BEATS.length,
    cutsceneLine: null,
    activeSpeech: null,
    icons: {
      cash: null,
      smg: null,
      star: null,
      armor: null,
      medkit: null,
      player: null,
      vinnie: null,
      viktor: null,
      cop: null,
      gang: null,
    },
  };
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gameRef = useRef<Gta2DGame | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(() => createInitialHud());

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const game = new Gta2DGame(canvas, (snap) => {
      setHud(snap);
    });
    gameRef.current = game;
    window.__GTA_GAME__ = game;

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      game.startGame(true);
    }

    return () => {
      game.dispose();
      gameRef.current = null;
      delete window.__GTA_GAME__;
    };
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#070a12] text-slate-100">
      <div className="absolute inset-0">
        <canvas
          ref={canvasRef}
          data-testid="game-2d-canvas"
          className="block w-full h-full cursor-crosshair [image-rendering:pixelated]"
        />
      </div>

      <GameHud
        hud={hud}
        onSelectWeapon={(w) => gameRef.current?.selectWeapon(w)}
        onToggleMute={() => gameRef.current?.toggleMute()}
        onToggleDayNight={() => gameRef.current?.toggleDayNight()}
        onPause={() => gameRef.current?.pauseGame()}
        onRestart={() => gameRef.current?.startGame(true)}
      />

      {hud.phase === 'playing' && <MobileControls onMove={() => gameRef.current?.useMovementAim()} />}
      <GameModals
        hud={hud}
        onStartStory={() => gameRef.current?.startGame(false)}
        onRestartFast={() => gameRef.current?.startGame(true)}
        onAdvanceCutscene={() => gameRef.current?.advanceCutscene()}
        onSkipCutscene={() => gameRef.current?.skipCutscene()}
        onResume={() => gameRef.current?.resumeGame()}
        onTitle={() => gameRef.current?.returnToTitle()}
      />
    </main>
  );
}
