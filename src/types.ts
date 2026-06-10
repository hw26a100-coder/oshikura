export type EmotionType = 'cold' | 'neutral' | 'striving' | 'sweating' | 'ecstatic' | 'fused';

export interface Manju {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  mass: number;
  color: string;
  clothingColor: string;
  characterType: number; // Index for rendering different hair styles, hats, decorations
  name: string; // Funny name (e.g., "つぶあん", "こしあん", "みたらし")
  isDragged: boolean;
  shiverTime: number;
  squishX: number;
  squishY: number;
  emotion: EmotionType;
  temperature: number; // individual temperature
  angle: number; // rotation angle
  angularVelocity: number;
}

export interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number; // 0 to 1
  decay: number;
  color: string;
  size: number;
  type: 'spark' | 'bubble' | 'plasma' | 'text' | 'ring-wave';
  text?: string;
  fontSize?: number;
  angle?: number;
  spin?: number;
}

export interface Upgrade {
  id: string;
  name: string;
  japaneseName: string;
  description: string;
  cost: number;
  level: number;
  multiplier: number;
  icon: string;
}

export type GameStage = 'cold' | 'warm' | 'plasma' | 'fusion' | 'supernova';

export interface GameStats {
  totalFrictionEnergy: number;
  totalShoves: number;
  maxTemperature: number;
  timeToFusion: number; // in seconds
  activeStarsCreated: number;
}
