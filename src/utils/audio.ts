let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let isMutedGlobal = false;

export function initAudio() {
  if (audioCtx) return;
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    audioCtx = new AudioContextClass();
    masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(0.3, audioCtx.currentTime); // default comfortable volume
    masterGain.connect(audioCtx.destination);
  } catch (e) {
    console.error('Web Audio API not supported in this browser', e);
  }
}

export function setMute(muted: boolean) {
  isMutedGlobal = muted;
  if (masterGain && audioCtx) {
    masterGain.gain.setValueAtTime(muted ? 0 : 0.25, audioCtx.currentTime);
  }
}

function getAudioContext(): AudioContext | null {
  if (!audioCtx) initAudio();
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

// Play a juicy bounce/squelch sound
export function playSquelchSound(pitchFactor: number = 1.0) {
  const ctx = getAudioContext();
  if (!ctx || !masterGain || isMutedGlobal) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  const startFreq = 180 + Math.random() * 50;
  const endFreq = 260 * pitchFactor + Math.random() * 30;

  osc.frequency.setValueAtTime(startFreq, now);
  osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.12);

  gain.gain.setValueAtTime(0.15, now);
  gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);

  osc.connect(gain);
  gain.connect(masterGain);

  osc.start(now);
  osc.stop(now + 0.16);
}

// Play a sharp, warm friction spark sound
export function playFrictionSparkSound(intensity: number = 1.0) {
  const ctx = getAudioContext();
  if (!ctx || !masterGain || isMutedGlobal) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  // Bandpass noise effect or short high pitch chime
  osc.type = 'sine';
  osc.frequency.setValueAtTime(1000 + Math.random() * 800, now);
  osc.frequency.exponentialRampToValueAtTime(500, now + 0.08);

  const vol = Math.min(0.08 * intensity, 0.15);
  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

  osc.connect(gain);
  gain.connect(masterGain);

  osc.start(now);
  osc.stop(now + 0.09);
}

// Play a heavy, energetic slam or shove sound
export function playShoveBlastSound() {
  const ctx = getAudioContext();
  if (!ctx || !masterGain || isMutedGlobal) return;

  const now = ctx.currentTime;
  
  // Low bass thud sweep
  const oscBass = ctx.createOscillator();
  const gainBass = ctx.createGain();
  oscBass.type = 'sine';
  oscBass.frequency.setValueAtTime(120, now);
  oscBass.frequency.linearRampToValueAtTime(45, now + 0.25);
  
  gainBass.gain.setValueAtTime(0.3, now);
  gainBass.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
  
  oscBass.connect(gainBass);
  gainBass.connect(masterGain);
  
  oscBass.start(now);
  oscBass.stop(now + 0.32);

  // Mid high whoosh/slap
  const oscSlap = ctx.createOscillator();
  const gainSlap = ctx.createGain();
  oscSlap.type = 'triangle';
  oscSlap.frequency.setValueAtTime(400, now);
  oscSlap.frequency.exponentialRampToValueAtTime(80, now + 0.15);
  
  gainSlap.gain.setValueAtTime(0.15, now);
  gainSlap.gain.exponentialRampToValueAtTime(0.01, now + 0.18);
  
  oscSlap.connect(gainSlap);
  gainSlap.connect(masterGain);
  
  oscSlap.start(now);
  oscSlap.stop(now + 0.2);
}

// Play cute vocal synthesizer sounds for "Oshi!", "Kura!", "Manju!", "Wasshoi!"
export function playVocalChantSynth(type: 'oshi' | 'kura' | 'manju' | 'wasshoi') {
  const ctx = getAudioContext();
  if (!ctx || !masterGain || isMutedGlobal) return;

  const now = ctx.currentTime;
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const gain = ctx.createGain();
  
  const bpFilter = ctx.createBiquadFilter();
  bpFilter.type = 'bandpass';

  // Cute formant-like filter setting
  if (type === 'oshi') { // Oh-Sheee!
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(260 + Math.random() * 20, now);
    osc1.frequency.exponentialRampToValueAtTime(380, now + 0.15);
    
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(520, now);
    osc2.frequency.exponentialRampToValueAtTime(760, now + 0.15);

    bpFilter.frequency.setValueAtTime(800, now);
    bpFilter.Q.setValueAtTime(2.0, now);
    bpFilter.frequency.exponentialRampToValueAtTime(1800, now + 0.15);
  } else if (type === 'kura') { // Koo-Rah!
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(220, now);
    osc1.frequency.exponentialRampToValueAtTime(180, now + 0.12);

    osc2.type = 'sawtooth'; // adding bit of raspiness
    osc2.frequency.setValueAtTime(440, now);
    osc2.frequency.exponentialRampToValueAtTime(360, now + 0.12);

    bpFilter.frequency.setValueAtTime(1000, now);
    bpFilter.Q.setValueAtTime(3.0, now);
    bpFilter.frequency.exponentialRampToValueAtTime(600, now + 0.12);
  } else if (type === 'manju') { // Mahn-Joo!
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(240, now);
    osc1.frequency.exponentialRampToValueAtTime(260, now + 0.2);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(480, now);
    osc2.frequency.exponentialRampToValueAtTime(520, now + 0.2);

    bpFilter.frequency.setValueAtTime(1400, now);
    bpFilter.Q.setValueAtTime(4.5, now);
    bpFilter.frequency.exponentialRampToValueAtTime(900, now + 0.2);
  } else { // wasshoi! (Epic energy push)
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(200, now);
    osc1.frequency.linearRampToValueAtTime(300, now + 0.08);
    osc1.frequency.exponentialRampToValueAtTime(150, now + 0.25);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(400, now);
    osc2.frequency.exponentialRampToValueAtTime(300, now + 0.25);

    bpFilter.frequency.setValueAtTime(1200, now);
    bpFilter.Q.setValueAtTime(1.5, now);
    bpFilter.frequency.exponentialRampToValueAtTime(500, now + 0.25);
  }

  gain.gain.setValueAtTime(0.12, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + (type === 'manju' ? 0.3 : 0.25));

  osc1.connect(bpFilter);
  osc2.connect(bpFilter);
  bpFilter.connect(gain);
  gain.connect(masterGain);

  osc1.start(now);
  osc2.start(now);
  
  const endOffset = type === 'manju' ? 0.35 : 0.28;
  osc1.stop(now + endOffset);
  osc2.stop(now + endOffset);
}

// Play an EPIC cosmic fusion ignition sound!
export function playFusionIgnitionSound() {
  const ctx = getAudioContext();
  if (!ctx || !masterGain || isMutedGlobal) return;

  const now = ctx.currentTime;

  // 1. Earth-shaking bass drop
  const subOsc = ctx.createOscillator();
  const subGain = ctx.createGain();
  subOsc.type = 'sine';
  subOsc.frequency.setValueAtTime(90, now);
  subOsc.frequency.exponentialRampToValueAtTime(25, now + 1.2);
  
  subGain.gain.setValueAtTime(0.5, now);
  subGain.gain.linearRampToValueAtTime(0.4, now + 0.3);
  subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.8);

  subOsc.connect(subGain);
  subGain.connect(masterGain);
  subOsc.start(now);
  subOsc.stop(now + 1.9);

  // 2. Cosmic siren chord
  const frequencies = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99]; // Beautiful C Major chord in cosmic scale
  frequencies.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    // pitch rises to stars
    osc.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 1.0);
    
    // Stagger envelope
    gain.gain.setValueAtTime(0.0, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.1 + idx * 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
    
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 2.0);
  });

  // 3. Noise rush (White Noise representation with quick intervals for wind/steam)
  try {
    const bufferSize = ctx.sampleRate * 1.5; // 1.5 seconds of noise
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    
    const noiseNode = ctx.createBufferSource();
    noiseNode.buffer = buffer;
    
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(100, now);
    filter.frequency.exponentialRampToValueAtTime(2500, now + 0.4);
    filter.frequency.exponentialRampToValueAtTime(200, now + 1.5);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.18, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);

    noiseNode.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(masterGain);
    
    noiseNode.start(now);
    noiseNode.stop(now + 1.6);
  } catch (err) {
    // Fallback if buffer generation fails
    console.warn("Could not synth noise", err);
  }
}

// Play Supernova blast sound!
export function playSupernovaBlastSound() {
  const ctx = getAudioContext();
  if (!ctx || !masterGain || isMutedGlobal) return;

  const now = ctx.currentTime;
  
  // High intensity cluster noise
  const subOsc = ctx.createOscillator();
  const subGain = ctx.createGain();
  subOsc.type = 'sawtooth';
  subOsc.frequency.setValueAtTime(100, now);
  subOsc.frequency.linearRampToValueAtTime(20, now + 2.5);
  
  subGain.gain.setValueAtTime(0.6, now);
  subGain.gain.exponentialRampToValueAtTime(0.001, now + 3.0);
  
  subOsc.connect(subGain);
  subGain.connect(masterGain);
  subOsc.start(now);
  subOsc.stop(now + 3.1);

  // Play a metallic resonant sound
  const ringOsc = ctx.createOscillator();
  const ringGain = ctx.createGain();
  ringOsc.type = 'square';
  ringOsc.frequency.setValueAtTime(1200, now);
  ringOsc.frequency.exponentialRampToValueAtTime(60, now + 1.8);
  
  ringGain.gain.setValueAtTime(0.08, now);
  ringGain.gain.exponentialRampToValueAtTime(0.001, now + 2.0);
  
  ringOsc.connect(ringGain);
  ringGain.connect(masterGain);
  ringOsc.start(now);
  ringOsc.stop(now + 2.1);
}
