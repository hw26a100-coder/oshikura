import React, { useEffect, useRef, useState } from 'react';
import { 
  Flame, 
  Sun, 
  Zap, 
  Sparkles, 
  Plus, 
  Volume2, 
  VolumeX, 
  Info, 
  HelpCircle, 
  RotateCcw, 
  TrendingUp, 
  Gauge, 
  Thermometer, 
  Users, 
  Layers, 
  ZapOff
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Manju, Particle, Upgrade, GameStage, GameStats } from './types';
import { 
  initAudio, 
  setMute, 
  playSquelchSound, 
  playFrictionSparkSound, 
  playShoveBlastSound, 
  playVocalChantSynth, 
  playFusionIgnitionSound, 
  playSupernovaBlastSound 
} from './utils/audio';

// Constants for winter names and emoji heads
const MANJU_NAMES = [
  'つぶあん', 'こしあん', 'みたらし', 'ずんだ', 'ごま', 
  '白あん', 'きなこ', 'くりあん', 'いちご大福', 'よもぎ',
  'さくらもち', 'うぐいす', '八ツ橋', 'かすてら', 'たい焼き'
];

// Cozy pastel winter clothing colors
const CLOTHING_COLORS = [
  '#f43f5e', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', 
  '#ec4899', '#06b6d4', '#14b8a6', '#f97316', '#a855f7'
];

export default function App() {
  // Game currencies and metrics
  const [joules, setJoules] = useState<number>(0);
  const [temperature, setTemperature] = useState<number>(15); // Starts at room temp/cool
  const [stage, setStage] = useState<GameStage>('cold');
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [showTutorial, setShowTutorial] = useState<boolean>(true);
  const [tempHistory, setTempHistory] = useState<number[]>(() => Array(35).fill(15));

  // Periodic sampling of temperature for the history graph
  useEffect(() => {
    const intervalId = setInterval(() => {
      if (gameStateRef.current) {
        const currentTemp = gameStateRef.current.temperature;
        setTempHistory(prev => {
          const next = [...prev, currentTemp];
          if (next.length > 35) {
            next.shift();
          }
          return next;
        });
      }
    }, 400);
    return () => clearInterval(intervalId);
  }, []);
  
  // Upgrade levels
  const [upgrades, setUpgrades] = useState<Upgrade[]>([
    {
      id: 'member',
      name: 'メンバー増員',
      japaneseName: 'おしくら仲間',
      description: 'おしくらまんじゅうに参加する仲間を1人増やします。密度が高まり、衝突頻度が劇的にアップ！',
      cost: 15,
      level: 2, // Starts with 2 members
      multiplier: 1,
      icon: 'Users'
    },
    {
      id: 'friction',
      name: '超摩擦タイツ',
      japaneseName: '極限摩擦',
      description: '生地の摩擦係数を高め、押し合うたびに発生する熱量（ジュール）と温度の上昇強度を1.5倍にします。',
      cost: 50,
      level: 0,
      multiplier: 1.5,
      icon: 'Flame'
    },
    {
      id: 'insulation',
      name: 'あったか泥棒布団',
      japaneseName: '断熱布団',
      description: '極厚の断熱布団でおしくら集団を包みます。温度の宇宙空間への冷却速度が減少します。',
      cost: 120,
      level: 0,
      multiplier: 0.85,
      icon: 'Layers'
    },
    {
      id: 'shove_power',
      name: '全力のおしくら神拳',
      japaneseName: '大押し力',
      description: 'プレイヤーの「押す（SHOVE）」ボタンやフリックによる押し込み力を強化。1回のプッシュで大量の衝撃熱ジュールを発生させます。',
      cost: 80,
      level: 1,
      multiplier: 1.25,
      icon: 'Zap'
    },
    {
      id: 'radio',
      name: '極楽爆音ラジカセ',
      japaneseName: '自動おしくら',
      description: 'ハイテンポな運動曲を流して、仲間たちが一定間隔で自動的に中心に押し合って熱を発生し続けます。',
      cost: 250,
      level: 0,
      multiplier: 1,
      icon: 'TrendingUp'
    }
  ]);

  // Game Stats
  const [stats, setStats] = useState<GameStats>({
    totalFrictionEnergy: 0,
    totalShoves: 0,
    maxTemperature: 15,
    timeToFusion: 0,
    activeStarsCreated: 0
  });

  // Cosmic Sun Stats (dynamic once Sun is active)
  const [sunMass, setSunMass] = useState<number>(0); // In solar masses
  const [sunDiameter, setSunDiameter] = useState<number>(0); // In km
  const [isSupernovaTime, setIsSupernovaTime] = useState<boolean>(false);
  const [showSupernovaScreen, setShowSupernovaScreen] = useState<boolean>(false);
  const [nebulaColor, setNebulaColor] = useState<string>('');
  const [screenShake, setScreenShake] = useState<boolean>(false);
  const [isCinematicFlashing, setIsCinematicFlashing] = useState<boolean>(false);

  // Refs for canvas and game-loop handling
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gameStateRef = useRef({
    manjus: [] as Manju[],
    particles: [] as Particle[],
    temperature: 15,
    joules: 0,
    upgrades: [] as Upgrade[],
    stage: 'cold' as GameStage,
    particleIdCounter: 0,
    lastAutoShove: 0,
    frictionSoundCooldown: 0,
    activeDraggedId: null as number | null,
    mouseX: 0,
    mouseY: 0,
    canvasWidth: 500,
    canvasHeight: 500
  });

  // Synchronize dynamic state with refs for high performance in canvas animation loop
  useEffect(() => {
    gameStateRef.current.joules = joules;
    gameStateRef.current.temperature = temperature;
    gameStateRef.current.upgrades = upgrades;
    gameStateRef.current.stage = stage;
  }, [joules, temperature, upgrades, stage]);

  // Audio mute handler
  const handleToggleMute = () => {
    setIsMuted(!isMuted);
    setMute(!isMuted);
  };

  // Helper to get upgrade by ID
  const getUpgradeLevel = (id: string) => upgrades.find(u => u.id === id)?.level || 0;

  // Initialize and run Canvas physics simulation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Resize handlers setup
    const updateCanvasSize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * window.devicePixelRatio;
      canvas.height = rect.height * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
      gameStateRef.current.canvasWidth = rect.width;
      gameStateRef.current.canvasHeight = rect.height;
    };
    updateCanvasSize();
    
    const resizeObserver = new ResizeObserver(() => {
      updateCanvasSize();
    });
    if (canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement);
    }

    // Initialize first batch of cute manju members
    const initMembers = (count: number) => {
      const currentManjus = gameStateRef.current.manjus;
      const arenaCenter = { X: gameStateRef.current.canvasWidth / 2, Y: gameStateRef.current.canvasHeight / 2 };
      
      // Calculate missing or extra
      if (currentManjus.length < count) {
        const toAdd = count - currentManjus.length;
        for (let i = 0; i < toAdd; i++) {
          const id = Date.now() + Math.random() + i;
          const radius = 24 + Math.random() * 6; // juicy bouncy sizes
          // Place around the circle center slightly randomized
          const angle = Math.random() * Math.PI * 2;
          const dist = 30 + Math.random() * 80;
          
          currentManjus.push({
            id,
            x: arenaCenter.X + Math.cos(angle) * dist,
            y: arenaCenter.Y + Math.sin(angle) * dist,
            vx: (Math.random() - 0.5) * 4,
            vy: (Math.random() - 0.5) * 4,
            radius,
            mass: radius * radius * 0.05, // scalable mass based on volume
            color: '#ffffff', // base color, face drawing will match style
            clothingColor: CLOTHING_COLORS[Math.floor(Math.random() * CLOTHING_COLORS.length)],
            characterType: Math.floor(Math.random() * 5), // hat types / accessories
            name: MANJU_NAMES[Math.floor(Math.random() * MANJU_NAMES.length)],
            isDragged: false,
            shiverTime: Math.random() * 100,
            squishX: 1,
            squishY: 1,
            emotion: 'cold',
            temperature: 15,
            angle: (Math.random() - 0.5) * 0.5,
            angularVelocity: 0
          });
        }
      } else if (currentManjus.length > count) {
        // Remove extra back
        gameStateRef.current.manjus = currentManjus.slice(0, count);
      }
    };

    // Keep manju list synchronized with level of Upgrade
    const memberUpgrade = upgrades.find(u => u.id === 'member');
    const memberCount = memberUpgrade ? memberUpgrade.level : 2;
    initMembers(memberCount);

    // Particle generator
    const spawnParticle = (
      x: number, y: number, 
      vx: number, vy: number, 
      color: string, size: number, 
      type: Particle['type'], 
      text?: string, 
      fontSize?: number
    ) => {
      gameStateRef.current.particleIdCounter++;
      gameStateRef.current.particles.push({
        id: gameStateRef.current.particleIdCounter,
        x, y, vx, vy,
        life: 1.0,
        decay: 0.012 + Math.random() * 0.02,
        color,
        size,
        type,
        text,
        fontSize: fontSize || 14,
        angle: (Math.random() - 0.5) * 1.5,
        spin: (Math.random() - 0.5) * 0.1
      });
    };

    // Physics Engine loop
    let animationFrameId: number;
    
    const gameLoop = (timestamp: number) => {
      const gState = gameStateRef.current;
      const currentStage = gState.stage;
      const arenaCenter = { x: gState.canvasWidth / 2, y: gState.canvasHeight / 2 };
      const arenaRadius = Math.min(gState.canvasWidth, gState.canvasHeight) * 0.42;

      // Draw background
      ctx.clearRect(0, 0, gState.canvasWidth, gState.canvasHeight);

      // --- DYNAMIC BACKGROUND SCALE SCENERY ---
      const tempVal = gState.temperature;
      let scaleText = "";
      let altitudeText = "";

      if (tempVal < 1500) {
        // --- 1. EARTH: COZY TOWNSHIP PARK (地球の下町公園 - スタート地点) ---
        scaleText = "Scale: 1x (10m - 秘密の公園)";
        altitudeText = "高度: 地上 0m (あったかおしくらプレイグラウンド)";

        // Soft winter twilight sky gradient with a warm dusk glow
        const bgGrad = ctx.createLinearGradient(0, 0, 0, gState.canvasHeight);
        bgGrad.addColorStop(0, '#0a0d1a');
        bgGrad.addColorStop(0.55, '#151c33');
        bgGrad.addColorStop(0.85, '#1e2445');
        bgGrad.addColorStop(1, '#332742'); // Warm sunset horizon glow near ground
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, gState.canvasWidth, gState.canvasHeight);

        // Draw snowy grassy hill at the bottom
        ctx.fillStyle = '#1e293b'; // ground outline
        ctx.beginPath();
        ctx.ellipse(gState.canvasWidth * 0.5, gState.canvasHeight + 110, gState.canvasWidth * 0.7, 180, 0, 0, Math.PI * 2);
        ctx.fill();

        // Draw a cozy blanket of snow over the grassy hill
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.ellipse(gState.canvasWidth * 0.45, gState.canvasHeight + 105, gState.canvasWidth * 0.65, 160, 0, 0, Math.PI * 2);
        ctx.fill();

        // Draw a romantic park bench silhouette
        ctx.strokeStyle = 'rgba(71, 85, 105, 0.8)';
        ctx.lineWidth = 3;
        const benchX = gState.canvasWidth * 0.15;
        const benchY = gState.canvasHeight - 55;
        // Bench legs
        ctx.beginPath();
        ctx.moveTo(benchX, benchY); ctx.lineTo(benchX, benchY + 20);
        ctx.moveTo(benchX + 35, benchY); ctx.lineTo(benchX + 35, benchY + 20);
        ctx.stroke();
        // Bench seat & backrest
        ctx.fillStyle = 'rgba(100, 116, 139, 0.9)';
        ctx.fillRect(benchX - 8, benchY - 4, 51, 6); // Seat
        ctx.fillRect(benchX - 8, benchY - 14, 51, 6); // Backrest
        // Support posts
        ctx.fillRect(benchX, benchY - 14, 3, 10);
        ctx.fillRect(benchX + 32, benchY - 14, 3, 10);

        // Draw a glowing warm streetlight (街灯)
        const lampX = gState.canvasWidth * 0.82;
        const lampY = gState.canvasHeight - 160;
        
        // Light glow (radial gradient)
        const glowGrad = ctx.createRadialGradient(lampX, lampY, 2, lampX, lampY, 80);
        glowGrad.addColorStop(0, 'rgba(253, 224, 71, 0.45)');
        glowGrad.addColorStop(0.3, 'rgba(253, 224, 71, 0.18)');
        glowGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = glowGrad;
        ctx.beginPath();
        ctx.arc(lampX, lampY, 80, 0, Math.PI * 2);
        ctx.fill();

        // Lamp post
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(lampX, lampY);
        ctx.lineTo(lampX, gState.canvasHeight - 10);
        ctx.stroke();
        
        // Lamp head bulb
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(lampX, lampY, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#334155';
        ctx.fillRect(lampX - 9, lampY - 11, 18, 4); // cap

        // Draw cute park trees (silhouettes with snow caps)
        for (let i = 0; i < 3; i++) {
          const treeX = gState.canvasWidth * 0.4 + i * 75;
          const treeY = gState.canvasHeight - 45 - (i % 2) * 8;
          // Trunk
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(treeX - 3, treeY, 6, 40);
          // Leaves
          ctx.fillStyle = '#1e293b';
          ctx.beginPath();
          ctx.moveTo(treeX, treeY - 35);
          ctx.lineTo(treeX - 18, treeY + 5);
          ctx.lineTo(treeX + 18, treeY + 5);
          ctx.closePath();
          ctx.fill();
          // Snow on tree branch
          ctx.fillStyle = '#475569';
          ctx.beginPath();
          ctx.moveTo(treeX, treeY - 35);
          ctx.lineTo(treeX - 9, treeY - 15);
          ctx.lineTo(treeX + 9, treeY - 15);
          ctx.closePath();
          ctx.fill();
        }

        // Playground swing silhouette
        const swingX = gState.canvasWidth * 0.65;
        const swingY = gState.canvasHeight - 75;
        ctx.strokeStyle = 'rgba(51, 65, 85, 0.6)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        // frame
        ctx.moveTo(swingX - 25, swingY + 40);
        ctx.lineTo(swingX, swingY);
        ctx.lineTo(swingX + 25, swingY + 40);
        ctx.moveTo(swingX, swingY);
        // chains
        ctx.lineTo(swingX - 8, swingY + 28);
        ctx.moveTo(swingX, swingY);
        ctx.lineTo(swingX + 8, swingY + 28);
        ctx.stroke();
        // seat
        ctx.fillStyle = 'rgba(71, 85, 105, 0.7)';
        ctx.fillRect(swingX - 12, swingY + 28, 24, 3);

        // Falling soft fluffy snowflakes in the cold winter air
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        for (let i = 0; i < 18; i++) {
          const x = ((timestamp * 0.02 + i * 97) % gState.canvasWidth);
          const y = ((timestamp * 0.035 + i * 149) % (gState.canvasHeight + 10));
          ctx.beginPath();
          ctx.arc(x, y, 1.0 + (i % 3) * 0.9, 0, Math.PI * 2);
          ctx.fill();
        }

      } else if (tempVal < 15000) {
        // --- 2. TROPOSPHERE: ABOVE THE CLOUDS (対流圏・地球を見下ろす) ---
        scaleText = "Scale: 15x (1.5km - 雲海)";
        altitudeText = "高度: 上空 1,500m (おしくら上昇気流・街が遠ざかる)";

        // Rich bright indigo to warm blue dawning
        const bgGrad = ctx.createLinearGradient(0, 0, 0, gState.canvasHeight);
        bgGrad.addColorStop(0, '#060a17');
        bgGrad.addColorStop(0.5, '#0f172a');
        bgGrad.addColorStop(1, '#1e3a8a');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, gState.canvasWidth, gState.canvasHeight);

        // Clouds passing by underneath
        ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
        for (let i = 0; i < 6; i++) {
          const cloudY = ((timestamp * 0.05 + i * 140) % (gState.canvasHeight + 120)) - 60;
          const cloudX = (i * 110 + Math.sin(timestamp * 0.0012 + i) * 25) % gState.canvasWidth;
          const radius = 30 + (i % 3) * 12;
          ctx.beginPath();
          ctx.arc(cloudX, cloudY, radius, 0, Math.PI * 2);
          ctx.arc(cloudX - radius * 0.6, cloudY + 8, radius * 0.75, 0, Math.PI * 2);
          ctx.arc(cloudX + radius * 0.6, cloudY + 8, radius * 0.75, 0, Math.PI * 2);
          ctx.fill();
        }

        // Draw tiny blinking city/park lights deep below the clouds
        ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
        for (let i = 0; i < 15; i++) {
          const px = (i * 47 + 23) % gState.canvasWidth;
          const py = gState.canvasHeight - 5 - (i * 11 % 20);
          const flash = 0.2 + (Math.sin(timestamp * 0.0035 + i) * 0.5 + 0.5) * 0.8;
          ctx.globalAlpha = flash;
          ctx.beginPath();
          ctx.arc(px, py, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1.0;

      } else if (tempVal < 100000) {
        // --- 3. STRATOSPHERE: SPACE HORIZON (成層圏・宇宙の門) ---
        scaleText = "Scale: 100x (10km)";
        altitudeText = "高度: 成層圏 30,000m (青空の限界)";

        // Dark sky with a beautiful purple glowing curved atmospheric edge
        const bgGrad = ctx.createLinearGradient(0, 0, 0, gState.canvasHeight);
        bgGrad.addColorStop(0, '#02040a');
        bgGrad.addColorStop(0.6, '#0b0f19');
        bgGrad.addColorStop(1, '#3b0764');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, gState.canvasWidth, gState.canvasHeight);

        // Cosmic stars starting to twinkle bright
        ctx.fillStyle = 'rgba(251, 146, 60, 0.5)';
        for (let i = 0; i < 15; i++) {
          const starX = (i * 79 + 41) % gState.canvasWidth;
          const starY = (i * 53 + 17) % (gState.canvasHeight * 0.85);
          const starSize = 0.5 + Math.sin(timestamp * 0.0035 + i) * 0.8;
          ctx.beginPath();
          ctx.arc(starX, starY, Math.max(0.4, starSize), 0, Math.PI * 2);
          ctx.fill();
        }

        // Faint clouds deep below near bottom
        ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
        ctx.beginPath();
        ctx.ellipse(gState.canvasWidth * 0.5, gState.canvasHeight + 10, gState.canvasWidth * 0.7, 40, 0, 0, Math.PI * 2);
        ctx.fill();

      } else if (tempVal < 5000000) {
        // --- 4. THERMOSPHERE: INTERACTIVE ORBIT (熱圏・地球周回) ---
        scaleText = "Scale: 1,000x (100km)";
        altitudeText = "高度: 地球周回軌道 200km (惑星の曲率)";

        ctx.fillStyle = '#010204';
        ctx.fillRect(0, 0, gState.canvasWidth, gState.canvasHeight);

        // Twinkling stars
        ctx.fillStyle = '#60a5fa';
        for (let i = 0; i < 22; i++) {
          const starX = (i * 71 + 23) % gState.canvasWidth;
          const starY = (i * 43 + 37) % gState.canvasHeight;
          const twinkle = 0.3 + (Math.sin(timestamp * 0.004 + i) * 0.5 + 0.5) * 0.7;
          ctx.globalAlpha = twinkle;
          ctx.beginPath();
          ctx.arc(starX, starY, i % 3 === 0 ? 1.4 : 0.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1.0;

        // Draw magnificent glowing cyan curved Earth limb at the very bottom
        const earthCx = gState.canvasWidth / 2;
        const earthCy = gState.canvasHeight + 220;
        const earthRad = gState.canvasHeight * 0.72;
        
        const earthGrad = ctx.createRadialGradient(earthCx, earthCy, earthRad * 0.8, earthCx, earthCy, earthRad);
        earthGrad.addColorStop(0, '#020617');
        earthGrad.addColorStop(0.72, '#1e3a8a');
        earthGrad.addColorStop(0.92, '#0ea5e9');
        earthGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');

        ctx.fillStyle = earthGrad;
        ctx.beginPath();
        ctx.arc(earthCx, earthCy, earthRad, Math.PI, Math.PI * 2);
        ctx.fill();

        // High altitude weather satellite silhouette floating slowly
        ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        const satX = ((timestamp * 0.015) % (gState.canvasWidth + 60)) - 30;
        const satY = gState.canvasHeight * 0.2;
        ctx.fillRect(satX, satY, 12, 6);
        ctx.fillRect(satX - 6, satY + 2, 4, 2);
        ctx.fillRect(satX + 14, satY + 2, 4, 2);

      } else if (tempVal < 15000000) {
        // --- 5. EXOSPHERE: ESCAPE STELLAR HUB (外気圏・恒星工場系) ---
        scaleText = "Scale: 10,000x (1,000km)";
        altitudeText = "高度: 深宇宙境界 (恒星誕生前：星間分子雲)";

        ctx.fillStyle = '#010102';
        ctx.fillRect(0, 0, gState.canvasWidth, gState.canvasHeight);

        // Constellations and space dust
        ctx.fillStyle = '#e879f9'; // magenta stars
        for (let i = 0; i < 28; i++) {
          const starX = (i * 89 + 13) % gState.canvasWidth;
          const starY = (i * 57 + 47) % gState.canvasHeight;
          const twinkle = 0.2 + (Math.sin(timestamp * 0.005 + i) * 0.5 + 0.5) * 0.8;
          ctx.globalAlpha = twinkle;
          ctx.beginPath();
          ctx.arc(starX, starY, i % 4 === 0 ? 1.6 : 0.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1.0;

        // Draw Moon or glowing proto-planet in the distant background
        const moonGrad = ctx.createRadialGradient(
          gState.canvasWidth * 0.85, gState.canvasHeight * 0.25, 2,
          gState.canvasWidth * 0.85, gState.canvasHeight * 0.25, 30
        );
        moonGrad.addColorStop(0, '#ffffff');
        moonGrad.addColorStop(0.3, '#cbd5e1');
        moonGrad.addColorStop(1, 'rgba(203, 213, 225, 0)');
        ctx.fillStyle = moonGrad;
        ctx.beginPath();
        ctx.arc(gState.canvasWidth * 0.85, gState.canvasHeight * 0.25, 30, 0, Math.PI * 2);
        ctx.fill();

        // Small cosmic cloud swirl
        const dustGrad = ctx.createRadialGradient(
          gState.canvasWidth * 0.25, gState.canvasHeight * 0.65, 5,
          gState.canvasWidth * 0.25, gState.canvasHeight * 0.65, 120
        );
        dustGrad.addColorStop(0, 'rgba(168, 85, 247, 0.06)');
        dustGrad.addColorStop(0.5, 'rgba(244, 63, 94, 0.03)');
        dustGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = dustGrad;
        ctx.beginPath();
        ctx.arc(gState.canvasWidth * 0.25, gState.canvasHeight * 0.65, 120, 0, Math.PI * 2);
        ctx.fill();

      } else {
        // --- 6. DEEP SPACE: COSMIC ENGINE SOLAR CORE (深宇宙・核融合炉) ---
        scaleText = "Scale: 100,000x (10,000km)";
        altitudeText = "高度: 深宇宙領域（核融合・恒星創造炉）";

        ctx.fillStyle = '#000001';
        ctx.fillRect(0, 0, gState.canvasWidth, gState.canvasHeight);

        // High density stars
        ctx.fillStyle = '#ffffff';
        for (let i = 0; i < 40; i++) {
          const starX = (i * 93 + 7) % gState.canvasWidth;
          const starY = (i * 61 + 29) % gState.canvasHeight;
          const twinkle = 0.3 + (Math.sin(timestamp * 0.006 + i) * 0.5 + 0.5) * 0.7;
          ctx.globalAlpha = twinkle;
          ctx.beginPath();
          ctx.arc(starX, starY, i % 5 === 0 ? 1.8 : 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1.0;

        // Swirling colorful nebula dust structures
        const neb1 = ctx.createRadialGradient(
          gState.canvasWidth * 0.35, gState.canvasHeight * 0.35, 10,
          gState.canvasWidth * 0.35, gState.canvasHeight * 0.35, 200
        );
        neb1.addColorStop(0, 'rgba(124, 58, 237, 0.08)');
        neb1.addColorStop(0.5, 'rgba(236, 72, 153, 0.03)');
        neb1.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = neb1;
        ctx.beginPath();
        ctx.arc(gState.canvasWidth * 0.35, gState.canvasHeight * 0.35, 200, 0, Math.PI * 2);
        ctx.fill();

        const neb2 = ctx.createRadialGradient(
          gState.canvasWidth * 0.72, gState.canvasHeight * 0.72, 5,
          gState.canvasWidth * 0.72, gState.canvasHeight * 0.72, 160
        );
        neb2.addColorStop(0, 'rgba(6, 182, 212, 0.07)');
        neb2.addColorStop(0.5, 'rgba(99, 102, 241, 0.03)');
        neb2.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = neb2;
        ctx.beginPath();
        ctx.arc(gState.canvasWidth * 0.72, gState.canvasHeight * 0.72, 160, 0, Math.PI * 2);
        ctx.fill();
      }

      // 1. Draw Ring backdrop depending on the Stage
      let ringColor = 'rgba(200, 240, 255, 0.2)';
      let shadowColor = 'rgba(100, 220, 255, 0.4)';
      let pulseIntensity = Math.sin(timestamp * 0.003) * 0.1 + 1.0;

      if (currentStage === 'warm') {
        ringColor = `rgba(251, 146, 60, ${0.25 * pulseIntensity})`;
        shadowColor = 'rgba(251, 90, 30, 0.6)';
      } else if (currentStage === 'plasma') {
        ringColor = `rgba(244, 63, 94, ${0.35 * pulseIntensity})`;
        shadowColor = 'rgba(168, 85, 247, 0.8)';
      } else if (currentStage === 'fusion' || currentStage === 'supernova') {
        ringColor = `rgba(253, 224, 71, ${0.45 * pulseIntensity})`;
        shadowColor = 'rgba(239, 68, 68, 0.9)';
      }

      // Arena glow aura
      ctx.shadowBlur = (currentStage === 'cold') ? 15 : (currentStage === 'warm') ? 35 : 60;
      ctx.shadowColor = shadowColor;
      
      ctx.beginPath();
      ctx.arc(arenaCenter.x, arenaCenter.y, arenaRadius, 0, Math.PI * 2);
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = (currentStage === 'fusion') ? 12 : 6;
      ctx.stroke();
      ctx.shadowBlur = 0; // reset shadow for performance

      // Ambient text background details reflecting state
      ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.font = 'bold 34px var(--font-sans)';
      ctx.textAlign = 'center';
      
      let stageJapaneseTag = '凍えるおしくらサークル';
      if (currentStage === 'warm') stageJapaneseTag = 'ぽかぽかホットサークル';
      if (currentStage === 'plasma') stageJapaneseTag = '熱核エネルギー融合炉';
      if (currentStage === 'fusion') stageJapaneseTag = '太陽中心炉系';
      if (currentStage === 'supernova') stageJapaneseTag = '極超新星コラプサー極点';

      ctx.fillText(stageJapaneseTag, arenaCenter.x, arenaCenter.y + 100);

      // Draw active scale info under circle in tiny neon font
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.font = '500 13px var(--font-mono)';
      ctx.fillText(`${altitudeText}  |  ${scaleText}`, arenaCenter.x, arenaCenter.y + 130);

      // Handle Automatic Shover (Rhythmic pulse) from Radio Casino upgrade
      const radioLvl = gState.upgrades.find(u => u.id === 'radio')?.level || 0;
      if (radioLvl > 0) {
        const interval = 3000 / (1 + radioLvl * 0.2); // Shover speed scales with level
        if (timestamp - gState.lastAutoShove > interval) {
          gState.lastAutoShove = timestamp;
          
          // Apply centering implosion wave
          const force = 4 + radioLvl * 1.5;
          gState.manjus.forEach(b => {
            const dx = arenaCenter.x - b.x;
            const dy = arenaCenter.y - b.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 10) {
              b.vx += (dx / dist) * force;
              b.vy += (dy / dist) * force;
            }
          });
          
          // Audio chant play
          const chantTypes: ('oshi' | 'kura' | 'manju' | 'wasshoi')[] = ['oshi', 'kura', 'manju', 'wasshoi'];
          const randomChant = chantTypes[Math.floor(Math.random() * chantTypes.length)];
          playVocalChantSynth(randomChant);

          // Spark blast text of lyrics!
          const lyrics = ['おしくら！', 'まんじゅう！', 'おされて！', 'なくな！', 'それわっしょい！', 'あったまれ！'];
          const randomText = lyrics[Math.floor(Math.random() * lyrics.length)];
          spawnParticle(
            arenaCenter.x + (Math.random() - 0.5) * 100,
            arenaCenter.y + (Math.random() - 0.5) * 100,
            (Math.random() - 0.5) * 1.5,
            -2 - Math.random() * 2,
            '#fef08a', 
            26, 
            'text', 
            randomText,
            24
          );

          // Large glowing ripple particle wave
          spawnParticle(arenaCenter.x, arenaCenter.y, 0, 0, 'rgba(253, 224, 71, 0.4)', arenaRadius, 'ring-wave');
        }
      }

      // Decay logic of friction sound cooldown
      if (gState.frictionSoundCooldown > 0) {
        gState.frictionSoundCooldown--;
      }

      // Dynamic variables for upgrades to use in loop
      const frictionLvl = gState.upgrades.find(u => u.id === 'friction')?.level || 0;
      const frictionMult = 1.0 + frictionLvl * 0.5;

      const insulationLvl = gState.upgrades.find(u => u.id === 'insulation')?.level || 0;
      // temperature decays over time back to 15 degrees
      let decayRate = 0.0022; // Base cooling speed
      // Decays slower with insulation upgrades
      decayRate /= (1.0 + insulationLvl * 0.4);

      // Once Fusion/Supernova is reached, the core manages constant fusion ignition, so it NEVER cools back down!
      if (currentStage !== 'fusion' && currentStage !== 'supernova') {
        const coolTarget = 15;
        gState.temperature -= (gState.temperature - coolTarget) * decayRate;
        if (gState.temperature < 15) gState.temperature = 15;
      }

      // 2. SUN STAGE / FUSION ENGINE IN ACTION
      if (currentStage === 'fusion' || currentStage === 'supernova') {
        // Drawn a spectacular burning Sun in the center!
        // Sun pulses dynamically
        const sunRadius = 65 + Math.min(gState.temperature / 1000000, 70); // grows with temperature
        const gradient = ctx.createRadialGradient(
          arenaCenter.x, arenaCenter.y, 5,
          arenaCenter.x, arenaCenter.y, sunRadius
        );

        let c1 = '#ffffff';
        let c2 = '#fef08a';
        let c3 = '#ea580c';
        let c4 = 'rgba(239, 68, 68, 0)';

        if (currentStage === 'supernova') {
          c1 = '#ffffff';
          c2 = '#a78bfa'; // violet plasma core
          c3 = '#3b82f6'; // deep hydrogen blue
          c4 = 'rgba(59, 130, 246, 0)';
        }

        gradient.addColorStop(0, c1);
        gradient.addColorStop(0.2, c2);
        gradient.addColorStop(0.75, c3);
        gradient.addColorStop(1.0, c4);

        // Ambient solar wind lines
        ctx.beginPath();
        ctx.arc(arenaCenter.x, arenaCenter.y, sunRadius * 1.5, 0, Math.PI * 2);
        ctx.fillStyle = (currentStage === 'supernova') ? 'rgba(139, 92, 246, 0.05)' : 'rgba(239, 68, 68, 0.05)';
        ctx.fill();

        ctx.shadowBlur = 40 + Math.sin(timestamp * 0.005) * 15;
        ctx.shadowColor = (currentStage === 'supernova') ? '#60a5fa' : '#ef4444';
        
        ctx.beginPath();
        ctx.arc(arenaCenter.x, arenaCenter.y, sunRadius, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();
        ctx.shadowBlur = 0;

        // Draw Solar Flares (Prominences) rotating around center
        const flareCount = 6;
        for (let i = 0; i < flareCount; i++) {
          const angle = (timestamp * 0.0008) + (i * ((Math.PI * 2) / flareCount));
          const flareHeight = sunRadius * (0.2 + Math.sin(timestamp * 0.003 + i) * 0.1);
          
          const startX = arenaCenter.x + Math.cos(angle) * sunRadius;
          const startY = arenaCenter.y + Math.sin(angle) * sunRadius;
          const endX = arenaCenter.x + Math.cos(angle) * (sunRadius + flareHeight);
          const endY = arenaCenter.y + Math.sin(angle) * (sunRadius + flareHeight);

          ctx.beginPath();
          ctx.moveTo(startX, startY);
          // quadratic curve for beautiful solar loop
          const cpAngle = angle + 0.15;
          const cpX = arenaCenter.x + Math.cos(cpAngle) * (sunRadius + flareHeight * 1.4);
          const cpY = arenaCenter.y + Math.sin(cpAngle) * (sunRadius + flareHeight * 1.4);
          ctx.quadraticCurveTo(cpX, cpY, endX, endY);
          
          ctx.strokeStyle = (currentStage === 'supernova') ? '#c084fc' : '#f97316';
          ctx.lineWidth = 4 + Math.sin(timestamp * 0.01 + i) * 2;
          ctx.lineCap = 'round';
          ctx.stroke();
        }

        // Draw gravity pull rays sucking in items
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 15]);
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const angle = (timestamp * 0.0002) + (i * (Math.PI / 4));
          ctx.moveTo(arenaCenter.x + Math.cos(angle) * (sunRadius + 10), arenaCenter.y + Math.sin(angle) * (sunRadius + 10));
          ctx.lineTo(arenaCenter.x + Math.cos(angle) * arenaRadius, arenaCenter.y + Math.sin(angle) * arenaRadius);
        }
        ctx.stroke();
        ctx.setLineDash([]); // reset

        // Constantly emit plasma solar wind particles
        if (Math.random() < 0.15) {
          const angle = Math.random() * Math.PI * 2;
          const startX = arenaCenter.x + Math.cos(angle) * sunRadius;
          const startY = arenaCenter.y + Math.sin(angle) * sunRadius;
          const speed = 1.0 + Math.random() * 2;
          spawnParticle(
            startX, startY,
            Math.cos(angle) * speed, Math.sin(angle) * speed,
            (currentStage === 'supernova') ? '#3b82f6' : '#fdba74',
            2 + Math.random() * 4,
            'plasma'
          );
        }

        // Nuclear auto-heating! The sun generates heavy fusion energy itself!
        // At Supernova state it heats 2.5x quicker
        const selfHeat = (currentStage === 'supernova' ? 1200 : 350) * (1.0 + frictionLvl * 0.12);
        gState.temperature += selfHeat;
      }

      // 3. PHYSICAL MOCHI MANJUS SIMULATION
      const draggedManju = gState.manjus.find(m => m.isDragged);
      
      // Update dragged position relative to canvas coordinate
      if (draggedManju) {
        const prevX = draggedManju.x;
        const prevY = draggedManju.y;

        draggedManju.x = gState.mouseX;
        draggedManju.y = gState.mouseY;

        // Calculate kinetic displacement delta per frame to generate real-time physical momentum (throw / inertia)
        const dx = draggedManju.x - prevX;
        const dy = draggedManju.y - prevY;

        if (Math.hypot(dx, dy) > 0.1) {
          // Responsive velocity coefficient
          draggedManju.vx = dx * 0.65;
          draggedManju.vy = dy * 0.65;
        } else {
          // Dampen velocity to 0 if held completely stationary before release
          draggedManju.vx *= 0.8;
          draggedManju.vy *= 0.8;
        }

        // Keep throwing speed capped within high-fidelity limits to prevent collision tunnel-through
        const speed = Math.hypot(draggedManju.vx, draggedManju.vy);
        const maxThrowSpeed = 35;
        if (speed > maxThrowSpeed) {
          draggedManju.vx = (draggedManju.vx / speed) * maxThrowSpeed;
          draggedManju.vy = (draggedManju.vy / speed) * maxThrowSpeed;
        }
      }

      // Iterate and apply physics forces
      gState.manjus.forEach((b1, idx) => {
        const dx = arenaCenter.x - b1.x;
        const dy = arenaCenter.y - b1.y;
        const distToCenter = Math.hypot(dx, dy);

        if (!b1.isDragged) {
          // Gravitational Pull-In force to center of arena (Creating Oshikura Pack)
          // Core pull intensity scales with temperature stage to simulate magnetic cohesion/gravitational collapse!
          let pullIntensity = 0.015;
          if (currentStage === 'warm') pullIntensity = 0.03;
          if (currentStage === 'plasma') pullIntensity = 0.06;
          if (currentStage === 'fusion' || currentStage === 'supernova') pullIntensity = 0.14; // heavy gravity collapse

          if (distToCenter > 1) {
            b1.vx += (dx / distToCenter) * pullIntensity;
            b1.vy += (dy / distToCenter) * pullIntensity;
          }

          // Mild Thermal wandering vibration (shivery squirming)
          // Shivers more if shivering cold or energetically warm
          const activeShiverAmp = (currentStage === 'cold') ? 0.35 : (currentStage === 'warm') ? 0.2 : 0.6;
          b1.vx += (Math.random() - 0.5) * activeShiverAmp;
          b1.vy += (Math.random() - 0.5) * activeShiverAmp;

          // Apply friction resistance / damping (standard air drag)
          b1.vx *= 0.985;
          b1.vy *= 0.985;

          // Keep inside bounds of the huddle ring
          const maxCircleBoundaryRange = arenaRadius - b1.radius - 2;
          if (distToCenter > maxCircleBoundaryRange) {
            // Push inside gently or bounce
            const nx = dx / distToCenter;
            const ny = dy / distToCenter;
            b1.x = arenaCenter.x - nx * maxCircleBoundaryRange;
            b1.y = arenaCenter.y - ny * maxCircleBoundaryRange;
            
            // Reverse velocity on normal
            const dot = b1.vx * nx + b1.vy * ny;
            if (dot < 0) { // moving outwards
              b1.vx -= 2.05 * dot * nx;
              b1.vy -= 2.05 * dot * ny;
            }
          }

          // Apply velocities on positions
          b1.x += b1.vx;
          b1.y += b1.vy;
        }

        // Smooth squash return
        b1.squishX += (1.0 - b1.squishX) * 0.12;
        b1.squishY += (1.0 - b1.squishY) * 0.12;
        b1.shiverTime += 0.15;

        // Spin rendering support
        b1.angle += b1.angularVelocity;
        b1.angularVelocity *= 0.95;

        // Resolve Collision checking between another Manju
        for (let j = idx + 1; j < gState.manjus.length; j++) {
          const b2 = gState.manjus[j];
          const cdx = b2.x - b1.x;
          const cdy = b2.y - b1.y;
          const cdist = Math.hypot(cdx, cdy);
          const bound = b1.radius + b2.radius;

          if (cdist < bound) {
            // Overlay correction
            const overlap = bound - cdist;
            const nx = cdx / cdist;
            const ny = cdy / cdist;

            if (!b1.isDragged) {
              b1.x -= nx * overlap * 0.52;
              b1.y -= ny * overlap * 0.52;
            }
            if (!b2.isDragged) {
              b2.x += nx * overlap * 0.52;
              b2.y += ny * overlap * 0.52;
            }

            // Normal impulse momentum calculation
            const kx = b1.vx - b2.vx;
            const ky = b1.vy - b2.vy;
            const relativeVelocity = Math.hypot(kx, ky);

            const impulse = 2 * (nx * kx + ny * ky) / (b1.mass + b2.mass);
            const coeffOfRestit = 0.72; // bouncy mochis

            if (impulse > 0) {
              b1.vx -= impulse * b2.mass * nx * coeffOfRestit;
              b1.vy -= impulse * b2.mass * ny * coeffOfRestit;
              b2.vx += impulse * b1.mass * nx * coeffOfRestit;
              b2.vy += impulse * b1.mass * ny * coeffOfRestit;
            }

            // Squash deform on visual rendering
            const squishImp = Math.min(1.0, relativeVelocity * 0.08);
            if (squishImp > 0.05) {
              b1.squishX = 1 + squishImp * 0.6;
              b1.squishY = 1 - squishImp * 0.6;
              b2.squishX = 1 + squishImp * 0.6;
              b2.squishY = 1 - squishImp * 0.6;
              
              b1.angularVelocity += (Math.random() - 0.5) * 0.15;
              b2.angularVelocity += (Math.random() - 0.5) * 0.15;
            }

            // FRICTION HEAT & JOULES ECONOMY GENERATION
            const rawHeatFactor = Math.max(0.01, relativeVelocity);
            const energyEarned = Math.round(rawHeatFactor * 1.5 * frictionMult);

            if (energyEarned > 0) {
              // Fuel currency
              setJoules(prev => {
                const draft = prev + energyEarned;
                // Accumulate statistics
                setStats(s => ({
                  ...s, 
                  totalFrictionEnergy: s.totalFrictionEnergy + energyEarned
                }));
                return draft;
              });

              // Apply warmth directly to temperature
              // Formula: Non-linear heat additions based on physical momentum
              const baseTempGain = rawHeatFactor * 22 * frictionMult;
              // Heat decays exponentially with current state (harder to heat up as it gets hotter)
              const heatDamp = Math.max(0.02, 1.0 - (gState.temperature / 16000000));
              const finalTempGain = baseTempGain * heatDamp;
              
              gState.temperature += finalTempGain;
              if (gState.temperature > gameStateRef.current.temperature) {
                setTemperature(gState.temperature);
              }

              // Sound triggering with moderate cooldown throttles so it doesn't clip
              if (relativeVelocity > 0.8 && gState.frictionSoundCooldown === 0) {
                gState.frictionSoundCooldown = 4; // count in frames
                playSquelchSound(0.8 + (gState.temperature / 3000000));
                
                if (relativeVelocity > 3.0) {
                  playFrictionSparkSound(relativeVelocity * 0.2);
                }
              }

              // Collision visual sparks
              if (relativeVelocity > 1.8) {
                const sparkCount = Math.min(6, Math.floor(relativeVelocity * 1.5));
                const contactX = b1.x + nx * b1.radius;
                const contactY = b1.y + ny * b1.radius;
                for (let k = 0; k < sparkCount; k++) {
                  const sAngle = Math.random() * Math.PI * 2;
                  const sSpeed = 0.5 + Math.random() * relativeVelocity * 0.5;
                  
                  // Color shifts relative to current temperature stage
                  let sColor = '#38bdf8'; // icy blue sparks at starting cold mode
                  if (currentStage === 'warm') sColor = '#fb923c'; // orange
                  if (currentStage === 'plasma') sColor = '#ec4899'; // pink fusion plasma
                  if (currentStage === 'fusion') sColor = '#fef08a'; // white-hot sun loops
                  if (currentStage === 'supernova') sColor = '#a78bfa'; // violet plasma sparks

                  spawnParticle(
                    contactX, contactY,
                    Math.cos(sAngle) * sSpeed, Math.sin(sAngle) * sSpeed,
                    sColor,
                    2.0 + Math.random() * 3,
                    'spark'
                  );
                }
              }
            }
          }
        }

        // Draw the Cute Manju on Canvas
        ctx.save();
        
        // Handle shivering vibrations in cold state
        let xOffset = 0;
        let yOffset = 0;
        if (currentStage === 'cold') {
          xOffset = Math.sin(b1.shiverTime) * 1.5;
          yOffset = Math.cos(b1.shiverTime * 1.3) * 1.5;
        }

        ctx.translate(b1.x + xOffset, b1.y + yOffset);
        ctx.rotate(b1.angle);
        ctx.scale(b1.squishX, b1.squishY);

        // Sun state makes the blobs dissolve directly into plasma fire balls!
        const heatPercentOfSun = Math.min(1.0, gState.temperature / 15000000);
        
        ctx.lineWidth = 2.5;
        ctx.lineJoin = 'round';

        // Choose color glow or plasma wrapper
        if (currentStage === 'fusion' || currentStage === 'supernova') {
          // Blobs become actual blazing fire sunspots orbits!
          const fireGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, b1.radius);
          fireGrad.addColorStop(0, '#ffffff');
          fireGrad.addColorStop(0.3, '#fef08a');
          fireGrad.addColorStop(0.7, '#ef4444');
          fireGrad.addColorStop(1, 'rgba(239,68,68,0)');

          ctx.beginPath();
          ctx.arc(0, 0, b1.radius + 6, 0, Math.PI * 2);
          ctx.fillStyle = fireGrad;
          ctx.fill();
        } else {
          // Gorgeous standard Mochi look with cozy clothing colored rings / coat hoodies!
          // Draw hood (clothing)
          ctx.fillStyle = b1.clothingColor;
          ctx.beginPath();
          ctx.arc(0, 0, b1.radius, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = '#0f172a';
          ctx.stroke();

          // Draw the inner face mask (the tasty manju dough)
          const faceRadius = b1.radius * 0.72;
          ctx.fillStyle = '#fffebb'; // warm creamy mochi color
          ctx.beginPath();
          ctx.arc(0, 5, faceRadius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Dress Details: Cute tiny buttons on coat
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, -b1.radius * 0.6, 2.5, 0, Math.PI * 2);
          ctx.arc(0, -b1.radius * 0.3, 2.5, 0, Math.PI * 2);
          ctx.fill();

          // Draw cute winter accessories based on index
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 3;
          if (b1.characterType === 0) { // Round winter earmuffs
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(-b1.radius + 1, 5, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(b1.radius - 1, 5, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            // earmuff headband
            ctx.beginPath();
            ctx.arc(0, 2, b1.radius * 0.9, Math.PI, 0);
            ctx.stroke();
          } else if (b1.characterType === 1) { // Cozy Beanie Wool Hat cap on top
            ctx.fillStyle = '#ff4500';
            ctx.beginPath();
            ctx.arc(0, -b1.radius * 0.4, b1.radius * 0.6, Math.PI, 0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // pompom ball on top
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(0, -b1.radius * 1.0, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          } else if (b1.characterType === 2) { // Cat Ears hood
            ctx.fillStyle = b1.clothingColor;
            ctx.beginPath();
            ctx.moveTo(-b1.radius * 0.6, -b1.radius * 0.7);
            ctx.lineTo(-b1.radius * 0.8, -b1.radius * 1.1);
            ctx.lineTo(-b1.radius * 0.2, -b1.radius * 0.9);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(b1.radius * 0.6, -b1.radius * 0.7);
            ctx.lineTo(b1.radius * 0.8, -b1.radius * 1.1);
            ctx.lineTo(b1.radius * 0.2, -b1.radius * 0.9);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          } else if (b1.characterType === 3) { // Warm wool muffler scarf
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.roundRect(-b1.radius * 0.52, b1.radius * 0.52, b1.radius * 1.04, 7, 3);
            ctx.fill();
            ctx.stroke();
          }

          // Draw the Face Expression relative to Game stage / Heat
          ctx.fillStyle = '#0f172a';
          ctx.lineWidth = 2;
          
          if (currentStage === 'cold') {
            // Cold Expression: Shivering eyes, cold wavy mouth
            // Eyes: "T_T" or ">_<"
            if (b1.id % 2 === 0) { // Type 1: >_<
              ctx.beginPath();
              ctx.moveTo(-7, 2); ctx.lineTo(-4, 0); ctx.lineTo(-7, -2);
              ctx.moveTo(7, 2); ctx.lineTo(4, 0); ctx.lineTo(7, -2);
              ctx.stroke();
            } else { // Type 2: shivering vertical drop tear eyes
              ctx.fillRect(-6, -1, 2, 4);
              ctx.fillRect(4, -1, 2, 4);
              // tiny blue tear drops
              ctx.fillStyle = '#38bdf8';
              ctx.beginPath();
              ctx.arc(-5, 6, 2.5, 0, Math.PI, false);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = '#0f172a';
            }
            
            // Cold squiggly mouth: ~
            ctx.beginPath();
            ctx.moveTo(-4, 7);
            ctx.quadraticCurveTo(-2, 5, 0, 7);
            ctx.quadraticCurveTo(2, 9, 4, 7);
            ctx.stroke();
            
            // Shiver blue cheeks rather than pink
            ctx.fillStyle = 'rgba(14, 165, 233, 0.4)';
            ctx.beginPath();
            ctx.arc(-8, 4, 3, 0, Math.PI * 2);
            ctx.arc(8, 4, 3, 0, Math.PI * 2);
            ctx.fill();
            
          } else if (currentStage === 'warm') {
            // Warm/Toasty Expression: happy smiley eyes, cheerful open mouth, rosy pink cheeks
            ctx.beginPath();
            ctx.arc(-5, -1, 3, Math.PI, 0, false); // curved smile eyes
            ctx.arc(5, -1, 3, Math.PI, 0, false);
            ctx.stroke();

            // Joyous smiley mouth: ▽
            ctx.beginPath();
            ctx.moveTo(-3, 4);
            ctx.lineTo(3, 4);
            ctx.lineTo(0, 8);
            ctx.closePath();
            ctx.fillStyle = '#fda4af'; // tongue pink
            ctx.fill();
            ctx.stroke();

            // Nice warming steam droplet on head
            if (timestamp % 200 > 170) {
              ctx.fillStyle = '#ffffff';
              ctx.beginPath();
              ctx.arc(-2, -b1.radius - 2, 1.5, 0, Math.PI * 2);
              ctx.fill();
            }
            
            // Rosy coral pink cheeks
            ctx.fillStyle = 'rgba(244, 63, 94, 0.5)';
            ctx.beginPath();
            ctx.arc(-8, 3, 3.5, 0, Math.PI * 2);
            ctx.arc(8, 3, 3.5, 0, Math.PI * 2);
            ctx.fill();

          } else if (currentStage === 'plasma') {
            // Plasma Expression: energetic, starry-eyes, screaming mouth, burning high-heat aura
            // Star Eyes
            ctx.fillStyle = '#eab308';
            ctx.font = 'bold 9px var(--font-sans)';
            ctx.textAlign = 'center';
            ctx.fillText('★', -5, 1);
            ctx.fillText('★', 5, 1);

            // Screaming open mouth of sheer fusion hype!
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(0, 6, 3.5, 0, Math.PI * 2);
            ctx.fill();

            // Rosy cheeks
            ctx.fillStyle = 'rgba(239, 68, 68, 0.7)';
            ctx.beginPath();
            ctx.arc(-8, 3, 4, 0, Math.PI * 2);
            ctx.arc(8, 3, 4, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.restore();
      });

      // 4. ANIMATE & RENDER ALL COZY PARTICLES
      gState.particles = gState.particles.filter(p => {
        p.life -= p.decay;
        if (p.life <= 0) return false;

        // Apply velocities
        p.x += p.vx;
        p.y += p.vy;

        if (p.type === 'spark') {
          // spark sparks fade out and shrink
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.globalAlpha = p.life;
          ctx.fill();
          ctx.globalAlpha = 1.0;
        } else if (p.type === 'plasma') {
          // plasma fire floating up outwards
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1.5 - p.life), 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.shadowBlur = 10;
          ctx.shadowColor = p.color;
          ctx.globalAlpha = p.life * 0.8;
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.globalAlpha = 1.0;
        } else if (p.type === 'ring-wave') {
          // shockwave ring
          const radius = p.size * (1 - p.life);
          ctx.beginPath();
          ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 4 * p.life;
          ctx.globalAlpha = p.life;
          ctx.stroke();
          ctx.globalAlpha = 1.0;
        } else if (p.type === 'text' && p.text) {
          // text floats up and spins mildly
          ctx.save();
          ctx.translate(p.x, p.y);
          if (p.angle !== undefined && p.spin !== undefined) {
            p.angle += p.spin;
            ctx.rotate(p.angle);
          }
          ctx.font = `black ${p.fontSize}px var(--font-sans)`;
          ctx.fillStyle = p.color;
          ctx.textAlign = 'center';
          ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
          ctx.shadowBlur = 4;
          ctx.fillText(p.text, 0, 0);
          ctx.restore();
        }

        return true;
      });

      // Request next frame
      animationFrameId = requestAnimationFrame(gameLoop);
    };

    animationFrameId = requestAnimationFrame(gameLoop);

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
    };
  }, [upgrades, stage]);

  // Main interaction: Squeezing / Shoving (押しつぶす) button trigger
  const handleManualShove = () => {
    initAudio();
    
    const arenaCenter = { X: gameStateRef.current.canvasWidth / 2, Y: gameStateRef.current.canvasHeight / 2 };
    const powerLevel = getUpgradeLevel('shove_power');
    const multiplier = 1.0 + (powerLevel - 1) * 0.35;

    // Apply rapid radial shoving impulses inwards
    gameStateRef.current.manjus.forEach(b => {
      // Vector towards center
      const dx = arenaCenter.X - b.x;
      const dy = arenaCenter.Y - b.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 10) {
        // Slam inwards with extra explosive speed!
        const slamStrength = (5 + Math.random() * 6) * multiplier;
        // Also add lateral shearing velocity for chaos friction
        const shearAngle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 1.2;
        b.vx = Math.cos(shearAngle) * slamStrength;
        b.vy = Math.sin(shearAngle) * slamStrength;
        
        // spin them
        b.angularVelocity += (Math.random() - 0.5) * 0.5;
        b.squishX = 0.6; // squash
        b.squishY = 1.4;
      }
    });

    // Sound FX
    playShoveBlastSound();

    // Rhythmical sound triggers for cozy voice chants
    const chants: ('oshi' | 'kura' | 'manju' | 'wasshoi')[] = ['oshi', 'kura', 'manju', 'wasshoi'];
    const selectedChant = chants[gameStateRef.current.totalShoves % chants.length];
    playVocalChantSynth(selectedChant);

    // Score Addition
    const clicksBonus = Math.round(10 * multiplier);
    setJoules(prev => {
      const nextJoules = prev + clicksBonus;
      setStats(s => ({
        ...s, 
        totalFrictionEnergy: s.totalFrictionEnergy + clicksBonus,
        totalShoves: s.totalShoves + 1
      }));
      return nextJoules;
    });

    // Temp increase
    const tempBumps = 220 * multiplier;
    const finalNewTemp = gameStateRef.current.temperature + tempBumps;
    gameStateRef.current.temperature = finalNewTemp;
    setTemperature(finalNewTemp);

    // Spawn funny lyric words
    const listWords = ['おしくら！', 'まんじゅう！', 'おされて！', 'なくな！', 'それわっしょい！', 'もっと！！', '燃えろ！！'];
    const chosenWord = listWords[gameStateRef.current.totalShoves % listWords.length];
    
    // Spawns text floating particles
    gameStateRef.current.particleIdCounter++;
    gameStateRef.current.particles.push({
      id: gameStateRef.current.particleIdCounter,
      x: arenaCenter.X + (Math.random() - 0.5) * 80,
      y: arenaCenter.Y - 50 + (Math.random() - 0.5) * 40,
      vx: (Math.random() - 0.5) * 2,
      vy: -3 - Math.random() * 2,
      life: 1.0,
      decay: 0.015,
      color: '#fb7185', // bright rose pink
      size: 16,
      type: 'text',
      text: chosenWord,
      fontSize: 27,
      angle: (Math.random() - 0.5) * 0.8,
      spin: (Math.random() - 0.5) * 0.05
    });

    // Shockwave ripple ring particle
    gameStateRef.current.particleIdCounter++;
    gameStateRef.current.particles.push({
      id: gameStateRef.current.particleIdCounter,
      x: arenaCenter.X,
      y: arenaCenter.Y,
      vx: 0,
      vy: 0,
      life: 1.0,
      decay: 0.025,
      color: 'rgba(244, 63, 94, 0.35)',
      size: 260,
      type: 'ring-wave'
    });
  };

  // Manage upgrades purchases
  const handleBuyUpgrade = (upgradeId: string) => {
    initAudio();
    const upgradeIndex = upgrades.findIndex(u => u.id === upgradeId);
    if (upgradeIndex === -1) return;

    const u = upgrades[upgradeIndex];
    if (joules < u.cost) return; // not enough score

    const nextUpgrades = [...upgrades];
    const target = { ...nextUpgrades[upgradeIndex] };
    
    // Deduct cost
    setJoules(prev => prev - target.cost);

    // Scale level and exponential costs
    target.level += 1;
    target.cost = Math.round(target.cost * 1.55);

    // Special effects per upgrade item
    if (target.id === 'member') {
      // Add more bodies to physical scene
      const currentManjus = gameStateRef.current.manjus;
      const arenaCenter = { X: gameStateRef.current.canvasWidth / 2, Y: gameStateRef.current.canvasHeight / 2 };
      const radius = 24 + Math.random() * 6;
      const angle = Math.random() * Math.PI * 2;
      const dist = 30 + Math.random() * 60;

      currentManjus.push({
        id: Date.now() + Math.random(),
        x: arenaCenter.X + Math.cos(angle) * dist,
        y: arenaCenter.Y + Math.sin(angle) * dist,
        vx: (Math.random() - 0.5) * 6,
        vy: (Math.random() - 0.5) * 6,
        radius,
        mass: radius * radius * 0.05,
        color: '#ffffff',
        clothingColor: CLOTHING_COLORS[Math.floor(Math.random() * CLOTHING_COLORS.length)],
        characterType: Math.floor(Math.random() * 5),
        name: MANJU_NAMES[Math.floor(Math.random() * MANJU_NAMES.length)],
        isDragged: false,
        shiverTime: Math.random() * 100,
        squishX: 1,
        squishY: 1,
        emotion: 'cold',
        temperature: 15,
        angle: (Math.random() - 0.5) * 0.6,
        angularVelocity: 0
      });

      // Sound
      playVocalChantSynth('oshi');
    } else {
      // Spark/Chant sound feedback
      playVocalChantSynth('wasshoi');
    }

    nextUpgrades[upgradeIndex] = target;
    setUpgrades(nextUpgrades);
  };

  // Evolution trigger states checked whenever temperature increments
  useEffect(() => {
    let nextStage: GameStage = 'cold';
    if (temperature >= 15000000) {
      nextStage = 'fusion';
    } else if (temperature >= 100000) {
      nextStage = 'plasma';
    } else if (temperature >= 1500) {
      nextStage = 'warm';
    }

    if (stage !== nextStage) {
      setStage(nextStage);
      
      // Perform cinematic transitions!
      if (nextStage === 'fusion') {
        // Giant celebration nuclear fusion sound!
        playFusionIgnitionSound();
        
        // Solar Stats calculation details
        const calculatedMass = parseFloat((1.0 + (temperature / 150000000)).toFixed(3));
        const calculatedDiameter = Math.round(1392700 * (1.0 + (temperature / 500000000)));
        setSunMass(calculatedMass);
        setSunDiameter(calculatedDiameter);

        // Turn on Supernova potential check
        setIsSupernovaTime(true);

        // Explode massive beautiful screen sparkles particles
        if (canvasRef.current) {
          const w = canvasRef.current.width;
          const h = canvasRef.current.height;
          for (let i = 0; i < 40; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 3 + Math.random() * 12;
            gameStateRef.current.particleIdCounter++;
            gameStateRef.current.particles.push({
              id: gameStateRef.current.particleIdCounter,
              x: w / 4,
              y: h / 4,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed,
              life: 1.0,
              decay: 0.01 + Math.random() * 0.015,
              color: '#fef08a',
              size: 5 + Math.random() * 8,
              type: 'ring-wave'
            });
          }
        }
      }
    }

    // Capture historic highest temp
    if (temperature > stats.maxTemperature) {
      setStats(s => ({ ...s, maxTemperature: Math.round(temperature) }));
    }
  }, [temperature, stage]);

  // Handle Drag / Interaction flinging click handlers direct on canvas
  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    initAudio();
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    gameStateRef.current.mouseX = x;
    gameStateRef.current.mouseY = y;

    // Check if clicked inside any manju blob circle
    let foundId: number | null = null;
    gameStateRef.current.manjus.forEach(b => {
      const dist = Math.hypot(b.x - x, b.y - y);
      if (dist <= b.radius) {
        foundId = b.id;
        b.isDragged = true;
        b.emotion = 'striving';
        playSquelchSound(1.3);
      }
    });

    gameStateRef.current.activeDraggedId = foundId;
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    gameStateRef.current.mouseX = x;
    gameStateRef.current.mouseY = y;

    const draggedId = gameStateRef.current.activeDraggedId;
    if (draggedId !== null) {
      const dragged = gameStateRef.current.manjus.find(m => m.id === draggedId);
      if (dragged) {
        // Calculate fling velocities based on drag motion speed
        dragged.vx = (x - dragged.x) * 0.6;
        dragged.vy = (y - dragged.y) * 0.6;
      }
    }
  };

  const handleCanvasMouseUpOrLeave = () => {
    const draggedId = gameStateRef.current.activeDraggedId;
    if (draggedId !== null) {
      const dragged = gameStateRef.current.manjus.find(m => m.id === draggedId);
      if (dragged) {
        dragged.isDragged = false;
        dragged.emotion = 'neutral';
        // Add robust fling boost to create high heat collision flinging!
        playSquelchSound(0.95);
      }
      gameStateRef.current.activeDraggedId = null;
    }
  };

  // Cosmic trigger: SUPERNOVA (超新星爆発)!
  const triggerSupernovaCosmicExplosion = () => {
    initAudio();
    
    const w = gameStateRef.current.canvasWidth || 500;
    const h = gameStateRef.current.canvasHeight || 500;
    const centerX = w / 2;
    const centerY = h / 2;

    // PHASE 1: IMMEDIATE MASSIVE DETONATION WITH RUMBLE
    setScreenShake(true);
    setIsCinematicFlashing(true);
    
    // Play sequence of explosive sound FX
    playSupernovaBlastSound();
    setTimeout(() => {
      playShoveBlastSound();
    }, 150);
    setTimeout(() => {
      playFusionIgnitionSound();
    }, 300);

    // Blast out multiple huge colorful shockwave rings!
    const ringColors = [
      'rgba(255, 255, 255, 0.95)', // main bright white core
      'rgba(168, 85, 247, 0.85)',  // violet plasma ring
      'rgba(244, 63, 94, 0.75)',   // fuchsia ring
      'rgba(56, 189, 248, 0.65)',  // cyan ring
      'rgba(253, 224, 71, 0.55)'   // gold ring
    ];

    ringColors.forEach((color, i) => {
      gameStateRef.current.particleIdCounter++;
      gameStateRef.current.particles.push({
        id: gameStateRef.current.particleIdCounter,
        x: centerX,
        y: centerY,
        vx: 0,
        vy: 0,
        life: 1.0,
        decay: 0.015 + (i * 0.004), // staggered expansion speeds
        color,
        size: 380 + (i * 90),
        type: 'ring-wave'
      });
    });

    // Spawn 100 fast neon plasma/spark particles with full radial spread
    for (let i = 0; i < 110; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 5 + Math.random() * 18;
      const colorOptions = ['#ffffff', '#fcf6bd', '#a78bfa', '#f472b6', '#3b82f6', '#fb7185', '#60a5fa', '#fde047', '#4ade80', '#fdba74'];
      const color = colorOptions[Math.floor(Math.random() * colorOptions.length)];
      
      gameStateRef.current.particleIdCounter++;
      gameStateRef.current.particles.push({
        id: gameStateRef.current.particleIdCounter,
        x: centerX + (Math.random() - 0.5) * 40,
        y: centerY + (Math.random() - 0.5) * 40,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1.0,
        decay: 0.007 + Math.random() * 0.013, // long trail lifetime
        color,
        size: 5 + Math.random() * 9,
        type: Math.random() < 0.4 ? 'plasma' : 'spark'
      });
    }

    // Shoot bold galactic titles spinning out
    const cosmicWords = ['SUPERNOVA!', '超新星爆発!!!', 'BIG BANG!', '極限重力崩壊!!', 'FRICTION OVERFLOW!'];
    cosmicWords.forEach((word, index) => {
      const angle = (index / cosmicWords.length) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const speed = 2.5 + Math.random() * 4.5;
      gameStateRef.current.particleIdCounter++;
      gameStateRef.current.particles.push({
        id: gameStateRef.current.particleIdCounter,
        x: centerX,
        y: centerY - 25,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1.0,
        decay: 0.009,
        color: ['#fde047', '#a78bfa', '#fb7185', '#4ade80', '#60a5fa'][index % 5],
        size: 28,
        type: 'text',
        text: word,
        fontSize: 24 + Math.floor(Math.random() * 7),
        angle: (Math.random() - 0.5) * 0.6,
        spin: (Math.random() - 0.5) * 0.07
      });
    });

    // PHASE 2: SECONDARY SHOCK AND NEBULA FORMATION (Delayed for maximum kinetic pacing)
    setTimeout(() => {
      // Choose beautiful random color for the cosmic nebula residue!
      const nebulaColors = [
        'from-fuchsia-600 via-pink-600 to-indigo-900',
        'from-blue-600 via-teal-500 to-purple-900',
        'from-emerald-600 via-cyan-500 to-amber-900',
        'from-red-600 via-amber-500 to-violet-900'
      ];
      setNebulaColor(nebulaColors[Math.floor(Math.random() * nebulaColors.length)]);

      // Another 60 high-velocity multi-color spark particles
      for (let i = 0; i < 70; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 7 + Math.random() * 15;
        gameStateRef.current.particleIdCounter++;
        gameStateRef.current.particles.push({
          id: gameStateRef.current.particleIdCounter,
          x: centerX,
          y: centerY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 1.0,
          decay: 0.013 + Math.random() * 0.014,
          color: i % 2 === 0 ? '#ec4899' : '#38bdf8',
          size: 4 + Math.random() * 6,
          type: 'spark'
        });
      }

      // Fun additional celebratory labels
      const cuteReactionPhrase = ['もち達の祈り!', '究極摩擦・臨界点!', 'コズミック熱量!', '大輪の宇宙星雲形成!', '太陽が生まれ変わる！'];
      cuteReactionPhrase.forEach((word, index) => {
        const angle = Math.random() * Math.PI * 2;
        const speed = 2.0 + Math.random() * 3.0;
        gameStateRef.current.particleIdCounter++;
        gameStateRef.current.particles.push({
          id: gameStateRef.current.particleIdCounter,
          x: centerX + Math.cos(angle) * 45,
          y: centerY + Math.sin(angle) * 45,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 1.0,
          decay: 0.011,
          color: '#ffffff',
          size: 22,
          type: 'text',
          text: word,
          fontSize: 19,
          angle: (Math.random() - 0.5) * 0.4,
          spin: (Math.random() - 0.5) * 0.09
        });
      });
    }, 250);

    // PHASE 3: CALM COLLAPSE / DATA RESET / STATE PRESTIGE FLUSH
    setTimeout(() => {
      // Increment astronomical count of solar systems created
      setStats(s => ({ ...s, activeStarsCreated: s.activeStarsCreated + 1 }));

      // Pay massive bonus friction multiplier payout
      const cosmicStardustPayout = Math.round(10000 + (temperature / 500));
      setJoules(prev => prev + cosmicStardustPayout);

      // Cooling down core state parameters and reset loop to safe cold boundaries
      setTemperature(100);
      gameStateRef.current.temperature = 100;
      setTempHistory(Array(35).fill(100));
      setStage('cold');
      setIsSupernovaTime(false);
    }, 700);

    // PHASE 4: DISMISS FLASH OVERLAY AND REVEAL STATS CARD
    setTimeout(() => {
      setIsCinematicFlashing(false);
      setScreenShake(false);
      setShowSupernovaScreen(true);
    }, 1300);
  };

  // Formatting helper for standard Temperature units nicely
  const formatTemperature = (num: number) => {
    if (num >= 1000000) {
      return `${(num / 1000000).toFixed(2)}M`;
    }
    return Math.floor(num).toLocaleString();
  };

  return (
    <div className={`min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-rose-500 selection:text-white overflow-x-hidden antialiased ${screenShake ? 'animate-shake-heavy' : ''}`}>
      
      {/* CINEMATIC SUPERNOVA EXPLOSION FLASH OVERLAY */}
      <AnimatePresence>
        {isCinematicFlashing && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 1, 0.7, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.3, ease: "easeOut" }}
            className="fixed inset-0 z-50 bg-white flex items-center justify-center pointer-events-none"
            style={{
              background: 'radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(192,132,252,1) 35%, rgba(59,130,246,0.85) 65%, rgba(15,23,42,1) 100%)'
            }}
          >
            <motion.div
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: [0.4, 2.5, 5], opacity: [0, 1, 0] }}
              transition={{ duration: 1.1, ease: "easeInOut" }}
              className="w-96 h-96 rounded-full bg-yellow-200 blur-3xl"
            />
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* HEADER HUD BAR */}
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur-md px-4 py-3 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-3">
          
          {/* Logo & Slogan */}
          <div className="flex items-center gap-3.5">
            <div className="p-2 bg-gradient-to-tr from-amber-500 to-rose-500 rounded-xl shadow-lg shadow-rose-900/20 animate-float">
              <Sun className="h-6 w-6 text-white animate-spin-slow" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-amber-200 via-orange-300 to-rose-400">
                おしくらまんじゅう太陽創造
              </h1>
              <p className="text-[10px] text-slate-400 font-medium tracking-wide block sm:inline">
                〜体を押し合い、極限摩擦熱で核融合を起こせ！〜
              </p>
            </div>
          </div>

          {/* Stats Bar */}
          <div className="flex items-center gap-4 flex-wrap justify-center">
            
            {/* Joules (Currency) */}
            <div className="flex items-center gap-2 px-3.5 py-1.5 bg-slate-950/60 rounded-full border border-slate-800/80 shadow-inner">
              <Zap className="h-4.5 w-4.5 text-amber-400 animate-pulse" />
              <div className="flex flex-col">
                <span className="text-[9px] uppercase tracking-wider text-slate-500 font-bold leading-none">
                  Friction Energy
                </span>
                <span className="text-md font-bold font-mono text-amber-200 leading-none">
                  {Math.round(joules).toLocaleString()} <span className="text-xs font-medium text-amber-400">J</span>
                </span>
              </div>
            </div>

            {/* Temperature Gauge */}
            <div className="flex items-center gap-2 px-3.5 py-1.5 bg-slate-950/60 rounded-full border border-slate-800/80 shadow-inner">
              <Thermometer className="h-4.5 w-4.5 text-rose-500" />
              <div className="flex flex-col">
                <span className="text-[9px] uppercase tracking-wider text-slate-500 font-bold leading-none">
                  Core Temp
                </span>
                <span className="text-md font-bold font-mono text-rose-300 leading-none">
                  {formatTemperature(temperature)} <span className="text-xs font-semibold text-rose-400">°C</span>
                </span>
              </div>
            </div>

            {/* Mute Button & Info Toggle */}
            <div className="flex items-center gap-1.5">
              <button 
                onClick={handleToggleMute}
                className="p-2 hover:bg-slate-800 bg-slate-900 rounded-lg border border-slate-800 transition-all flex items-center justify-center text-slate-400 hover:text-slate-200"
                title={isMuted ? 'ミュート解除' : 'サウンド停止'}
              >
                {isMuted ? <VolumeX className="h-4.5 w-4.5 text-red-400" /> : <Volume2 className="h-4.5 w-4.5" />}
              </button>
              <button 
                onClick={() => setShowTutorial(!showTutorial)}
                className={`p-2 rounded-lg border transition-all flex items-center justify-center ${
                  showTutorial 
                    ? 'bg-rose-950/40 text-rose-400 border-rose-900/60 hover:bg-rose-950/60' 
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:bg-slate-800 hover:text-slate-200'
                }`}
                title="チュートリアル情報"
              >
                <Info className="h-4.5 w-4.5" />
              </button>
            </div>

          </div>

        </div>
      </header>

      {/* CORE CONTENT LAYOUT */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch relative">
        
        {/* TUTORIAL / EXPLANATION DRAWER */}
        <AnimatePresence>
          {showTutorial && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="lg:col-span-12 overflow-hidden"
            >
              <div className="p-4 bg-gradient-to-r from-slate-900 via-rose-950/20 to-slate-900 border border-rose-900/40 rounded-2xl relative shadow-md">
                <button 
                  onClick={() => setShowTutorial(false)}
                  className="absolute top-3 right-3 text-slate-500 hover:text-slate-200 text-sm font-bold bg-slate-950/40 py-1 px-2.5 rounded-md border border-slate-800"
                >
                  閉じる
                </button>
                <h3 className="text-sm font-bold text-rose-300 flex items-center gap-1.5 mb-2">
                  <Sparkles className="h-4 w-4 text-rose-400" />
                  おしくら物理の宇宙原理
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed max-w-5xl">
                  おしくらまんじゅう（押し合い）は、体に発生する摩擦と運動エネルギーを熱に変換する日本伝統の物理ゲームです。
                  本ゲームでは、この原理を極限まで加速させ、粒子密度の重力崩壊と<b>15,000,000°C（1500万度）</b>を超える極限摩擦状態を達成することで、
                  最終的に水素原子核の<b>「核融合（Nuclear Fusion）」</b>を発生させて<b>満天に輝く恒星・太陽</b>を創造することを目的としています。
                </p>
                <div className="flex gap-4 mt-3 flex-wrap">
                  <div className="bg-slate-950 p-2 rounded-lg border border-slate-900 flex items-center gap-2 text-[11px]">
                    <span className="w-2.5 h-2.5 rounded-full bg-sky-400 inline-block animate-pulse"></span>
                    <span>ドラッグしてメンバー達を弾き飛ばし、勢いよく衝突させろ！</span>
                  </div>
                  <div className="bg-slate-950 p-2 rounded-lg border border-slate-900 flex items-center gap-2 text-[11px]">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-400 inline-block animate-pulse"></span>
                    <span>「SHOVE（強力プッシュ）」で中心方向に強烈な衝撃波を放ち、熱量を爆発させろ！</span>
                  </div>
                  <div className="bg-slate-950 p-2 rounded-lg border border-slate-900 flex items-center gap-2 text-[11px]">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block animate-pulse"></span>
                    <span>太陽誕生後は、さらに仲間を投入して水素燃料を与え、より巨大な超新星を目指そう！</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* LEFT COLUMN: PRIMARY INTERACTIVE PHYSICS CAVAS (6 or 7 cols) */}
        <section className="lg:col-span-7 xl:col-span-8 flex flex-col gap-4">
          
          {/* Main Simulation Container */}
          <div className="flex-1 bg-slate-900/40 border border-slate-800/80 rounded-3xl p-4 flex flex-col relative overflow-hidden min-h-[480px] justify-between shadow-2xl">
            
            {/* Overlay indicators inside canvas */}
            <div className="absolute top-4 left-4 z-10 flex flex-col gap-1.5 pointer-events-none">
              
              {/* CURRENT STAGE LABEL */}
              <div className="flex items-center gap-2 bg-slate-950/80 border border-slate-800 px-3 py-1.5 rounded-xl backdrop-blur-md">
                <span className={`w-3 h-3 rounded-full ${
                  stage === 'cold' ? 'bg-sky-400 shadow-[0_0_8px_#38bdf8]' :
                  stage === 'warm' ? 'bg-orange-400 shadow-[0_0_8px_#fb923c]' :
                  stage === 'plasma' ? 'bg-rose-400 shadow-[0_0_10px_#f43f5e]' :
                  'bg-yellow-300 shadow-[0_0_15px_#fde047]'
                }`}></span>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  状態: {
                    stage === 'cold' ? '冷え冷えおしくら' :
                    stage === 'warm' ? 'ぽかぽかおしくら' :
                    stage === 'plasma' ? '超高熱プラズマ崩壊' :
                    '核融合反応・太陽稼働中！'
                  }
                </span>
              </div>

              {/* Progress percentage bar towards Nuclear Fusion (Goal) */}
              {stage !== 'fusion' && stage !== 'supernova' && (
                <div className="bg-slate-950/80 border border-slate-800/80 px-3 py-1.5 rounded-xl backdrop-blur-md w-48">
                  <div className="flex justify-between items-center text-[9px] font-bold text-slate-400 mb-1">
                    <span>核融合臨界点(15M°C)まで</span>
                    <span className="text-rose-400 font-mono">
                      {Math.min(100, Math.max(0, (temperature / 15000000) * 100)).toFixed(3)}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                    <div 
                      className="bg-gradient-to-r from-sky-500 via-orange-500 to-rose-500 h-full rounded-full transition-all duration-300"
                      style={{ width: `${Math.min(100, (temperature / 15000000) * 100)}%` }}
                    />
                  </div>
                </div>
              )}

              {/* ACTIVE SUN STATS */}
              {(stage === 'fusion' || stage === 'supernova') && (
                <motion.div 
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="bg-slate-950/90 border border-yellow-500/30 p-2.5 rounded-xl backdrop-blur-md w-52 text-slate-300"
                >
                  <div className="text-[10px] font-extrabold text-yellow-400 flex items-center gap-1 mb-1">
                    <Sun className="h-3 w-3 animate-spin-slow" />
                    太陽質量パラメーター
                  </div>
                  <div className="space-y-0.5 text-xs font-mono">
                    <div className="flex justify-between border-b border-slate-900/60 pb-0.5">
                      <span className="text-[10px] text-slate-400">太陽質量(M☉):</span>
                      <span className="font-bold text-yellow-200">
                        {(1.0 + (temperature / 150000000)).toFixed(4)} M☉
                      </span>
                    </div>
                    <div className="flex justify-between pt-0.5">
                      <span className="text-[10px] text-slate-400">核直径:</span>
                      <span className="font-bold text-amber-200">
                        {Math.round(1392700 + (temperature / 200)).toLocaleString()} km
                      </span>
                    </div>
                  </div>
                </motion.div>
              )}
            </div>

            {/* Quick Actions overlay (Info toggle) */}
            <div className="absolute top-4 right-4 z-10 flex flex-col items-end gap-2 pointer-events-none">
              
              {/* MEMBER TOTAL HUD */}
              <div className="bg-slate-950/85 border border-slate-800 px-3 py-1.5 rounded-xl shadow-lg backdrop-blur-md flex items-center gap-2">
                <Users className="h-4 w-4 text-indigo-400" />
                <div className="text-right">
                  <span className="text-[9px] uppercase tracking-wider text-slate-500 font-bold block leading-none">
                    Members
                  </span>
                  <span className="text-xs font-bold text-indigo-200 leading-none">
                    {upgrades.find(u => u.id === 'member')?.level} 名
                  </span>
                </div>
              </div>

              {/* Automatic Shoving Radio Indicator if Active */}
              {getUpgradeLevel('radio') > 0 && (
                <div className="bg-slate-950/85 border border-amber-950/60 px-3 py-1.5 rounded-xl shadow-lg backdrop-blur-md flex items-center gap-2 text-[10px] text-emerald-400 font-bold">
                  <span className="flex h-2 w-2 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  <span>ラジカセ音頭 稼働中</span>
                </div>
              )}

            </div>

            {/* CANVAS INTERACTIVE PORTAL */}
            <div className="relative w-full aspect-square max-w-[490px] mx-auto rounded-full p-2 flex items-center justify-center">
              
              {/* Outer decorative gauge bar ring */}
              <div 
                className={`absolute inset-0 rounded-full border-2 border-dashed pointer-events-none transition-all duration-700 ${
                  stage === 'cold' ? 'border-sky-800/40 animate-spin-slow' :
                  stage === 'warm' ? 'border-orange-600/40 animate-spin-medium' :
                  stage === 'plasma' ? 'border-pink-600/60 animate-spin-fast' :
                  'border-yellow-400/80 animate-spin-fast'
                }`}
              />

              {/* Ambient internal state overlay */}
              <canvas 
                ref={canvasRef}
                onMouseDown={handleCanvasMouseDown}
                onMouseMove={handleCanvasMouseMove}
                onMouseUp={handleCanvasMouseUpOrLeave}
                onMouseLeave={handleCanvasMouseUpOrLeave}
                className="w-full h-full rounded-full cursor-grab active:cursor-grabbing relative z-0 transition-shadow duration-500"
                style={{
                  boxShadow: stage === 'cold' 
                    ? '0 0 35px rgba(56, 189, 248, 0.05) inset' 
                    : stage === 'warm' 
                    ? '0 0 45px rgba(251, 146, 60, 0.1) inset' 
                    : stage === 'plasma'
                    ? '0 0 70px rgba(244, 63, 94, 0.2) inset'
                    : '0 0 110px rgba(253, 224, 71, 0.3) inset'
                }}
              />

            </div>

            {/* GAMEPAD INPUT / MANUAL SHOVE SECTION */}
            <div className="relative z-10 w-full flex flex-col gap-2 mt-2">
              
              <div className="flex gap-2">
                
                {/* SHOVE ACTIONS */}
                <button
                  onClick={handleManualShove}
                  className={`flex-1 py-4.5 px-6 rounded-2xl font-black text-xl tracking-widest uppercase transition-all duration-150 transform active:scale-97 shadow-xl border flex items-center justify-center gap-3 ${
                    stage === 'cold' 
                      ? 'bg-gradient-to-r from-sky-600 via-indigo-600 to-sky-700 hover:from-sky-500 hover:to-indigo-600 border-sky-400/30 text-white shadow-sky-950/40' 
                      : stage === 'warm'
                      ? 'bg-gradient-to-r from-orange-500 via-amber-500 to-rose-600 hover:from-orange-400 hover:to-rose-500 border-orange-400/35 text-white shadow-orange-950/50'
                      : stage === 'plasma'
                      ? 'bg-gradient-to-r from-rose-500 via-pink-600 to-violet-600 hover:from-rose-400 hover:to-violet-500 border-rose-400/40 text-white shadow-rose-950/60'
                      : 'bg-gradient-to-r from-yellow-400 via-amber-500 to-red-500 hover:from-yellow-300 hover:to-red-400 border-yellow-300/50 text-slate-950 shadow-amber-950/80 animate-pulse-ring'
                  }`}
                >
                  <Zap className="h-6 w-6 fill-current" />
                  <span>おしくら・押す! (SHOVE)</span>
                  <Zap className="h-6 w-6 fill-current" />
                </button>

              </div>

              {/* Shove Instruction text */}
              <p className="text-[10px] text-center text-slate-500 font-semibold tracking-wide">
                ※ 画面内の「おもちメンバー」達を取っ掴んでフリックで投げ飛ばしてぶつけ合うことでも、莫大な摩擦エネルギー(J)が発生します。
              </p>

            </div>

          </div>

          {/* SUPERNOVA PRESTIGE FOOTER (only if solar expansion achieved) */}
          <AnimatePresence>
            {isSupernovaTime && (
              <motion.div 
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 15 }}
                className="bg-gradient-to-r from-indigo-900/60 via-purple-950/80 to-indigo-900/60 border border-purple-500/40 rounded-2xl p-4 flex flex-col sm:flex-row justify-between items-center gap-4 shadow-xl shadow-purple-950/40"
              >
                <div className="space-y-1 text-center sm:text-left">
                  <h4 className="text-sm font-bold text-purple-300 flex items-center justify-center sm:justify-start gap-1.5">
                    <Sun className="h-4.5 w-4.5 text-purple-400 animate-pulse" />
                    超新星爆発（コズミック・プレステージ）発動可能！
                  </h4>
                  <p className="text-xs text-slate-300 max-w-xl">
                    核融合が超加速し、蓄積温度が極限に達しました。ここで生命を終え<b>極超新星爆発（Supernova）</b>を発生させることで、膨大なコア重力エネルギーから<b>ボーナス（+{Math.round(10000 + temperature / 500)} ジュール）</b>を回収し、次なる星の一生に向けたサイクルを進めることができます！
                  </p>
                </div>
                <button
                  onClick={triggerSupernovaCosmicExplosion}
                  className="py-3 px-5 whitespace-nowrap text-xs font-extrabold uppercase bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 text-white rounded-xl shadow-lg border border-purple-400/30 transition-all transform hover:scale-103 active:scale-98"
                >
                  超新星爆発を起こす!
                </button>
              </motion.div>
            )}
          </AnimatePresence>

        </section>

        {/* RIGHT COLUMN: COSMIC UPGRADES BOARD (5 cols) */}
        <section className="lg:col-span-5 xl:col-span-4 flex flex-col gap-4">
          
          {/* STATISTICS SUMMARY WRAP */}
          <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-4 shadow-xl">
            <h3 className="text-sm font-bold text-slate-300 flex items-center gap-1.5 border-b border-slate-800 pb-2 mb-3">
              <Gauge className="h-4 w-4 text-rose-400" />
              おしくら宇宙 統計パラメーター
            </h3>
            
            <div className="grid grid-cols-2 gap-3.5 text-xs font-mono">
              
              <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-900">
                <span className="text-[10px] text-slate-500 block font-sans">総蓄積摩擦熱量</span>
                <span className="font-bold text-amber-200 text-md">
                  {stats.totalFrictionEnergy.toLocaleString()} <span className="text-[10px] text-slate-400">J</span>
                </span>
              </div>

              <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-900">
                <span className="text-[10px] text-slate-500 block font-sans">手動おしくら回数</span>
                <span className="font-bold text-rose-300 text-md">
                  {stats.totalShoves.toLocaleString()} <span className="text-[10px] text-slate-400">回</span>
                </span>
              </div>

              <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-900">
                <span className="text-[10px] text-slate-500 block font-sans">史上最高到達温度</span>
                <span className="font-bold text-orange-300 text-md">
                  {formatTemperature(stats.maxTemperature)} <span className="text-[10px] text-slate-400">°C</span>
                </span>
              </div>

              <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-900">
                <span className="text-[10px] text-slate-500 block font-sans">創造された恒星数</span>
                <span className="font-bold text-indigo-300 text-md text-glow">
                  {stats.activeStarsCreated} <span className="text-[10px] text-slate-400">個</span>
                </span>
              </div>

            </div>

            {/* TEMPERATURE RISE GRAPH */}
            <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-3.5 mt-3 shadow-inner">
              <div className="flex justify-between items-center mb-1.5">
                <div className="flex items-center gap-1.5">
                  <TrendingUp className="h-3.5 w-3.5 text-rose-400 animate-pulse" />
                  <span className="text-[11px] font-bold text-slate-300 tracking-wider">リアルタイム温度推移</span>
                </div>
                <span className="text-[10px] font-mono text-rose-400 font-bold bg-rose-950/40 border border-rose-900/40 px-2 py-0.5 rounded-md">
                  現在: {formatTemperature(gameStateRef.current?.temperature ?? temperature)}°C
                </span>
              </div>

              {/* Dynamic SVG Sparkline Graph */}
              <div className="w-full h-24 relative bg-slate-950/40 rounded-lg p-1 border border-slate-900 overflow-hidden flex items-center justify-center">
                {tempHistory.length > 1 ? (
                  <svg className="w-full h-full overflow-visible" viewBox="0 0 300 80" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="chartGlow" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.4" />
                        <stop offset="100%" stopColor="#f43f5e" stopOpacity="0.0" />
                      </linearGradient>
                      <linearGradient id="chartLine" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#fb7185" />
                        <stop offset="100%" stopColor="#f43f5e" />
                      </linearGradient>
                    </defs>

                    {/* Stage horizontal lines */}
                    {/* Cold to Warm stage boundary (1,500 °C) */}
                    {Math.max(...tempHistory) > 1500 && (
                      <line 
                        x1="0" 
                        y1={80 - ((1500 - Math.min(...tempHistory)) / (Math.max(...tempHistory, 100) - Math.min(...tempHistory))) * 70 - 5}
                        x2="300"
                        y2={80 - ((1500 - Math.min(...tempHistory)) / (Math.max(...tempHistory, 100) - Math.min(...tempHistory))) * 70 - 5}
                        stroke="rgba(56, 189, 248, 0.25)" 
                        strokeWidth="1" 
                        strokeDasharray="3 3"
                      />
                    )}
                    {/* Warm to Stratosphere boundary (100,000 °C) */}
                    {Math.max(...tempHistory) > 100000 && (
                      <line 
                        x1="0" 
                        y1={80 - ((100000 - Math.min(...tempHistory)) / (Math.max(...tempHistory, 100) - Math.min(...tempHistory))) * 70 - 5}
                        x2="300"
                        y2={80 - ((100000 - Math.min(...tempHistory)) / (Math.max(...tempHistory, 100) - Math.min(...tempHistory))) * 70 - 5}
                        stroke="rgba(251, 146, 60, 0.25)" 
                        strokeWidth="1" 
                        strokeDasharray="3 3"
                      />
                    )}

                    {(() => {
                      const maxVal = Math.max(...tempHistory, 100);
                      const minVal = Math.min(...tempHistory);
                      const range = maxVal - minVal || 1;
                      
                      // Convert coordinates
                      const points = tempHistory.map((val, idx) => {
                        const x = (idx / (tempHistory.length - 1)) * 300;
                        const y = 80 - ((val - minVal) / range) * 70 - 5;
                        return { x, y };
                      });

                      // Construct svg paths
                      const dLine = points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
                      const dArea = `${dLine} L 300 80 L 0 80 Z`;

                      return (
                        <>
                          {/* Filled Area */}
                          <path d={dArea} fill="url(#chartGlow)" />
                          {/* Outer Path Line */}
                          <path d={dLine} fill="none" stroke="url(#chartLine)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                          
                          {/* Glowing head dot on the latest point */}
                          {points.length > 0 && (
                            <circle 
                              cx={points[points.length - 1].x} 
                              cy={points[points.length - 1].y} 
                              r="4" 
                              fill="#f43f5e" 
                              className="animate-pulse"
                              style={{ filter: 'drop-shadow(0 0 4px #f43f5e)' }} 
                            />
                          )}
                        </>
                      );
                    })()}
                  </svg>
                ) : (
                  <div className="text-xs text-slate-500">データ読込中...</div>
                )}

                {/* Min / Max indicators overlay */}
                <span className="absolute bottom-1 left-2 text-[8px] font-mono font-bold text-slate-500 uppercase tracking-tight">
                  MIN: {formatTemperature(Math.min(...tempHistory))}°C
                </span>
                <span className="absolute top-1 left-2 text-[8px] font-mono font-bold text-slate-400 uppercase tracking-tight">
                  MAX: {formatTemperature(Math.max(...tempHistory, 100))}°C
                </span>
              </div>
              
              <div className="flex justify-between items-center text-[9px] text-slate-500 font-medium px-0.5 mt-1.5">
                <span>← 過去の推移</span>
                <span className="flex items-center gap-1">
                  <span className="inline-block w-1.5 h-1.5 bg-rose-500 rounded-full"></span>
                  摩擦熱伝導 (400ms更新)
                </span>
              </div>
            </div>
          </div>

          {/* SHOP / UPGRADES PANEL */}
          <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-4 shadow-xl flex-1 flex flex-col gap-3">
            
            <div className="flex border-b border-slate-800 pb-2 justify-between items-center mb-1">
              <h3 className="text-sm font-bold text-slate-300 flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-amber-400" />
                熱核増幅・おしくら強化屋
              </h3>
              <span className="text-[10px] font-bold text-slate-400 bg-slate-950 border border-slate-800 px-2 py-0.5 rounded-md">
                SHOP (手元資金: {Math.round(joules).toLocaleString()} J)
              </span>
            </div>

            <p className="text-[11px] text-slate-400 leading-normal mb-1">
              蓄えてきた「おしくら摩擦エネルギー量（J）」を使ってシステムを最適化し、さらに高温の核物理融合を目指しましょう。
            </p>

            {/* UPGRADES LIST CONTAINER */}
            <div className="flex-1 overflow-y-auto space-y-3.5 max-h-[500px] lg:max-h-[560px] pr-1">
              
              {upgrades.map((u) => {
                const canAfford = joules >= u.cost;
                
                // Decode Icons
                let RenderIcon = Flame;
                if (u.id === 'member') RenderIcon = Users;
                if (u.id === 'insulation') RenderIcon = Layers;
                if (u.id === 'shove_power') RenderIcon = Zap;
                if (u.id === 'radio') RenderIcon = TrendingUp;

                return (
                  <div 
                    key={u.id}
                    className={`p-3.5 rounded-xl border transition-all flex flex-col gap-2 relative overflow-hidden backdrop-blur-sm ${
                      canAfford 
                        ? 'bg-slate-900/80 border-slate-800 hover:border-slate-700/80 hover:shadow-lg shadow-black/20' 
                        : 'bg-slate-950/40 border-slate-950 opacity-65 grayscale hover:grayscale-0'
                    }`}
                  >
                    
                    {/* Header: Title / Level Indicator */}
                    <div className="flex justify-between items-start gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className={`p-2 rounded-xl ${
                          canAfford 
                            ? 'bg-slate-950 border border-slate-800/80 text-amber-400' 
                            : 'bg-slate-950 border border-slate-900 text-slate-600'
                        }`}>
                          <RenderIcon className="h-5 w-5" />
                        </div>
                        <div>
                          <h4 className="text-xs font-extrabold text-slate-200">
                            {u.japaneseName}
                          </h4>
                          <span className="text-[8px] uppercase tracking-wider text-slate-400 font-bold block pt-0.5">
                            {u.name}
                          </span>
                        </div>
                      </div>

                      {/* Level Chip */}
                      <span className="text-[10px] font-mono font-bold bg-slate-950 border border-slate-800 px-2.5 py-0.5 rounded-full text-indigo-400">
                        Lv.{u.level}
                      </span>
                    </div>

                    {/* Description text */}
                    <p className="text-[11px] text-slate-400 leading-relaxed font-medium">
                      {u.description}
                    </p>

                    {/* Footer price / action */}
                    <div className="flex justify-between items-center mt-1 pt-1 border-t border-slate-800/50">
                      
                      {/* Price Tag */}
                      <div className="flex items-center gap-1">
                        <span className="text-[9px] font-bold text-slate-500">
                          必要エネルギー:
                        </span>
                        <span className={`text-xs font-mono font-bold ${canAfford ? 'text-amber-300' : 'text-slate-500'}`}>
                          {u.cost.toLocaleString()} J
                        </span>
                      </div>

                      {/* Action trigger button */}
                      <button
                        disabled={!canAfford}
                        onClick={() => handleBuyUpgrade(u.id)}
                        className={`py-1.5 px-3 rounded-lg text-xs font-extrabold flex items-center gap-1 transition-all border ${
                          canAfford 
                            ? 'bg-gradient-to-tr from-amber-600 to-rose-600 border-amber-400/20 text-white shadow-md active:scale-95 cursor-pointer hover:shadow-rose-950/20' 
                            : 'bg-slate-950 border-slate-900 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <Plus className="h-3 w-3" />
                        <span>アップグレード</span>
                      </button>

                    </div>

                  </div>
                );
              })}

            </div>

          </div>

        </section>

      </main>

      {/* SCREEN OVERLAY: SUPERNOVA / PRESTIGE SUCCESS SCREEN */}
      <AnimatePresence>
        {showSupernovaScreen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/90 z-50 flex items-center justify-center p-4 backdrop-blur-xl"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="max-w-xl w-full bg-slate-900 border border-purple-500/30 rounded-3xl p-6 shadow-2xl relative overflow-hidden"
            >
              
              {/* Absoulte gradient visualizer in back representation of nebula */}
              <div className={`absolute -right-32 -top-32 w-80 h-80 bg-gradient-to-tr ${nebulaColor} rounded-full blur-3xl opacity-40 pointer-events-none`} />
              <div className="absolute -left-32 -bottom-32 w-80 h-80 bg-gradient-to-tr from-indigo-800 to-purple-900 rounded-full blur-3xl opacity-30 pointer-events-none" />

              <div className="relative z-10 flex flex-col items-center text-center gap-4">
                
                {/* Blast Ring Icon layout */}
                <div className="w-16 h-16 bg-gradient-to-tr from-purple-500 via-pink-500 to-indigo-500 rounded-full flex items-center justify-center shadow-lg shadow-purple-950/40 animate-float">
                  <Sun className="h-8 w-8 text-white animate-spin-slow" />
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] uppercase tracking-widest text-purple-400 font-extrabold block animate-pulse">
                    ★ Supernova Detonation Achieved ★
                  </span>
                  <h2 className="text-3xl font-black text-transparent bg-clip-text animate-rainbow pb-1">
                    極・超新星爆発に成功！
                  </h2>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed max-w-md">
                  おしくら集団の極限物理摩擦が臨界点を超え、見事なコズミック・デトネーションを誘発しました。
                  古い太陽は大輪の極超新星（超新星爆発）へと昇華し、宇宙空間に美しい<b>カラフルな宇宙星雲（ネビュラ）</b>を形成しました。
                </p>

                {/* Prestige Rewards Hud block */}
                <div className="w-full bg-slate-950/80 border border-slate-800 rounded-2xl p-4 text-left font-mono space-y-2 mt-2">
                  <h4 className="text-[10px] uppercase text-purple-400 font-bold text-center border-b border-slate-900 pb-1.5 font-sans">
                    爆発成果報告・スターダスト回収
                  </h4>
                  <div className="text-xs flex justify-between">
                    <span className="text-slate-400">放出エネルギーボーナス:</span>
                    <span className="font-bold text-amber-200">
                      +10,000 ~ ジュール
                    </span>
                  </div>
                  <div className="text-xs flex justify-between">
                    <span className="text-slate-400">散開質量コア:</span>
                    <span className="font-bold text-pink-300">
                      星間分子ガス星雲形成
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500 text-center pt-1 font-sans leading-relaxed">
                    ※ 回収された莫大な摩擦エネルギー(J)をもとに、更なる仲間をおびき寄せ、断熱・摩擦レベルを引き継いで極熱の太陽創造を目指しましょう！
                  </p>
                </div>

                {/* Reset confirmation trigger */}
                <button
                  onClick={() => setShowSupernovaScreen(false)}
                  className="w-full py-4 text-sm font-bold tracking-widest uppercase bg-gradient-to-r from-indigo-500 via-pink-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white rounded-xl shadow-lg border border-indigo-400/20 transition-all active:scale-98 cursor-pointer mt-2"
                >
                  次の太陽創造サイクルを開始する
                </button>

              </div>

            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
