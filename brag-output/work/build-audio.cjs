const fs = require('fs');
const path = require('path');

const SAMPLE_RATE = 48000;
const DURATION_SEC = 20.0;
const TOTAL_SAMPLES = Math.floor(SAMPLE_RATE * DURATION_SEC);
const BPM = 120;
const BEAT_SEC = 60 / BPM; // 0.50s exact

const left = new Float64Array(TOTAL_SAMPLES);
const right = new Float64Array(TOTAL_SAMPLES);

// Simple deterministic PRNG for hi-hat & air texture
let seed = 133742;
function rand() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return (seed / 0xffffffff) * 2 - 1;
}

function addSample(idx, lVal, rVal) {
  if (idx >= 0 && idx < TOTAL_SAMPLES) {
    left[idx] += lVal;
    right[idx] += rVal;
  }
}

function addKick(startSec, amp = 0.38) {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(0.24 * SAMPLE_RATE);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const freq = 46 + 92 * Math.exp(-t * 36);
    const env = Math.exp(-t * 14) * Math.min(1, t / 0.004);
    const s = Math.sin(2 * Math.PI * freq * t) * env * amp;
    addSample(start + i, s, s);
  }
}

function addHiHat(startSec, amp = 0.055, decay = 48) {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(0.09 * SAMPLE_RATE);
  let hpPrev = 0;
  let prevX = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const x = rand();
    const hp = 0.85 * (hpPrev + x - prevX);
    hpPrev = hp;
    prevX = x;
    const env = Math.exp(-t * decay) * Math.min(1, t / 0.002);
    const s = hp * env * amp;
    addSample(start + i, s * 0.92, s * 1.05);
  }
}

function addBassNote(startSec, durSec, freq, amp = 0.20) {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(durSec * SAMPLE_RATE);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const attack = Math.min(1, t / 0.012);
    const release = t > durSec - 0.05 ? Math.max(0, (durSec - t) / 0.05) : 1;
    const env = attack * release * Math.exp(-t * 2.1);
    const fundamental = Math.sin(2 * Math.PI * freq * t);
    const harm2 = Math.sin(2 * Math.PI * freq * 2 * t) * 0.25;
    const s = (fundamental + harm2) * env * amp;
    addSample(start + i, s, s);
  }
}

function addPluck(startSec, durSec, freq, amp = 0.11, pan = 0) {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(durSec * SAMPLE_RATE);
  const lGain = Math.cos(((pan + 1) * Math.PI) / 4);
  const rGain = Math.sin(((pan + 1) * Math.PI) / 4);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const attack = Math.min(1, t / 0.005);
    const env = attack * Math.exp(-t * 6.5);
    const tone =
      Math.sin(2 * Math.PI * freq * t) * 0.72 +
      Math.sin(2 * Math.PI * freq * 2 * t) * 0.20 * Math.exp(-t * 14) +
      Math.sin(2 * Math.PI * freq * 3 * t) * 0.08 * Math.exp(-t * 20);
    const s = tone * env * amp;
    addSample(start + i, s * lGain, s * rGain);
  }
}

function addPad(startSec, durSec, freqs, amp = 0.045) {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(durSec * SAMPLE_RATE);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const fadeIn = Math.min(1, t / 0.35);
    const fadeOut = t > durSec - 0.5 ? Math.max(0, (durSec - t) / 0.5) : 1;
    const env = fadeIn * fadeOut;
    let sum = 0;
    for (let k = 0; k < freqs.length; k++) {
      sum += Math.sin(2 * Math.PI * freqs[k] * t + k * 0.4);
    }
    const s = (sum / freqs.length) * env * amp;
    addSample(start + i, s * 0.96, s * 1.04);
  }
}

// Tuned soft UI chime / click in D minor (never spiky or harsh)
function addSoftCue(startSec, freqs, amp = 0.12, pan = 0) {
  freqs.forEach((f, idx) => {
    addPluck(startSec + idx * 0.045, 0.35, f, amp, pan);
  });
}

// Subtle low transition thump aligned cleanly to hard cuts
function addCutThump(startSec) {
  addKick(startSec, 0.42);
  addHiHat(startSec, 0.06, 32);
}

// MIDI note helper (A4 = 440)
const n = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

// D minor groove across 40 beats (20.0s @ 120 BPM)
// Root bass progression per 2 beats (4 steps per bar): Dm -> Bb -> F -> C
const bassProg = [
  n(38), n(38), n(34), n(34), // D2, D2, Bb1, Bb1 (Bar 1-2: Scene 1)
  n(41), n(41), n(36), n(36), // F2, F2, C2, C2  (Bar 2-3: Scene 2)
  n(38), n(38), n(34), n(34),
  n(41), n(41), n(36), n(36),
  n(38), n(38), n(34), n(34),
  n(41), n(41), n(36), n(36),
  n(38), n(38), n(34), n(34),
  n(41), n(41), n(36), n(36),
  n(38), n(38), n(38), n(38), // Resolve on D2 for Outro
];

// Schedule warm harmonic bed across scenes
addPad(0.0, 3.0, [n(50), n(57), n(60)], 0.032);       // Dm7 dark minimal bed
addPad(3.0, 3.5, [n(53), n(57), n(60), n(64)], 0.042); // Fmaj7 lift on hero reveal
addPad(6.5, 5.5, [n(50), n(57), n(62), n(65)], 0.045); // Dm9 tech pulse
addPad(12.0, 4.5, [n(53), n(57), n(60), n(67)], 0.045); // Fadd9 dashboard console
addPad(16.5, 3.5, [n(50), n(57), n(62)], 0.038);       // Clean resolved Dm chord

// Beat grid drums + bass + arpeggio (40 beats total, 0.0s .. 19.5s)
const arpNotes = [n(62), n(65), n(69), n(72), n(69), n(65)]; // D4 F4 A4 C5 A4 F4
for (let beat = 0; beat < 40; beat++) {
  const t = beat * BEAT_SEC;

  // Stop rhythmic drums slightly before final hold decay at beat 38 (19.0s)
  if (beat < 38) {
    // Sub kick on beats 0, 2, 4... (and muted during very first intro bar except cuts)
    if (beat >= 6 && beat % 2 === 0) {
      addKick(t, 0.34);
    } else if (beat === 0 || beat === 2 || beat === 4) {
      addKick(t, 0.24);
    }

    // Tight off-beat hi-hat ticks starting Scene 2 (3.0s)
    if (beat >= 6) {
      addHiHat(t + BEAT_SEC * 0.5, 0.055, 52);
    }
    if (beat >= 13 && beat < 34) {
      addHiHat(t + BEAT_SEC * 0.25, 0.024, 65);
    }

    // Bass pulse on 8th-note syncopation
    const bFreq = bassProg[Math.min(bassProg.length - 1, Math.floor(beat / 2))] || n(38);
    if (beat >= 6) {
      addBassNote(t, 0.36, bFreq, 0.19);
      addBassNote(t + 0.25, 0.20, bFreq, 0.11);
    } else {
      addBassNote(t, 0.42, n(38), 0.15);
    }

    // Clean plucks during Scene 3 & Scene 4 (beats 13..32)
    if (beat >= 13 && beat <= 32) {
      const p1 = arpNotes[beat % arpNotes.length];
      const p2 = arpNotes[(beat + 2) % arpNotes.length];
      addPluck(t, 0.30, p1, 0.065, -0.22);
      addPluck(t + 0.25, 0.25, p2, 0.050, 0.22);
    }
  }
}

// Hard-cut & action SFX synced strictly on exact visual frames / beats
addCutThump(3.0); // Scene 2 hard cut
addCutThump(6.5); // Scene 3 hard cut
addCutThump(12.0); // Scene 4 hard cut
addCutThump(16.5); // Scene 5 hard cut

// Product action cues in D minor key
addSoftCue(1.6, [n(50), n(49)], 0.08, 0.1);        // Scene 1 subtle low warning blip on 503
addSoftCue(8.3, [n(69), n(74)], 0.09, -0.15);      // Scene 3: 202 Accepted
addSoftCue(11.0, [n(69), n(72), n(74)], 0.10, 0.2); // Scene 3: 200 OK Delivered
addSoftCue(13.0, [n(74)], 0.09, 0.0);              // Scene 4: Trigger Quick Event click
addSoftCue(14.7, [n(69), n(74), n(81)], 0.10, 0.15); // Scene 4: DLQ Replay -> DELIVERED 200 OK

// Subtle shared room tail (simple stereo tap delay) so SFX blend cleanly into the track
const delay1 = Math.floor(0.115 * SAMPLE_RATE);
const delay2 = Math.floor(0.190 * SAMPLE_RATE);
const wetL = new Float64Array(TOTAL_SAMPLES);
const wetR = new Float64Array(TOTAL_SAMPLES);
for (let i = 0; i < TOTAL_SAMPLES; i++) {
  const tap1 = i >= delay1 ? left[i - delay1] * 0.12 + right[i - delay1] * 0.06 : 0;
  const tap2 = i >= delay2 ? right[i - delay2] * 0.10 + left[i - delay2] * 0.05 : 0;
  wetL[i] = left[i] + tap1;
  wetR[i] = right[i] + tap2;
}

// Gentle master fade-in (15ms), fade-out (350ms), and soft tanh ceiling
const fadeOutStart = Math.floor((DURATION_SEC - 0.40) * SAMPLE_RATE);
const pcm = Buffer.alloc(TOTAL_SAMPLES * 4);
for (let i = 0; i < TOTAL_SAMPLES; i++) {
  let gain = 0.85;
  if (i < 720) gain *= i / 720;
  if (i >= fadeOutStart) {
    gain *= Math.max(0, (TOTAL_SAMPLES - i) / (TOTAL_SAMPLES - fadeOutStart));
  }
  const sl = Math.tanh(wetL[i] * gain);
  const sr = Math.tanh(wetR[i] * gain);
  pcm.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(sl * 32767))), i * 4);
  pcm.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(sr * 32767))), i * 4 + 2);
}

// Write 44-byte RIFF WAV header + PCM
const header = Buffer.alloc(44);
header.write('RIFF', 0);
header.writeUInt32LE(36 + pcm.length, 4);
header.write('WAVE', 8);
header.write('fmt ', 12);
header.writeUInt32LE(16, 16);
header.writeUInt16LE(1, 20); // PCM
header.writeUInt16LE(2, 22); // Stereo
header.writeUInt32LE(SAMPLE_RATE, 24);
header.writeUInt32LE(SAMPLE_RATE * 4, 28);
header.writeUInt16LE(4, 32);
header.writeUInt16LE(16, 34);
header.write('data', 36);
header.writeUInt32LE(pcm.length, 40);

const outPath = path.join(__dirname, 'audio.wav');
fs.writeFileSync(outPath, Buffer.concat([header, pcm]));
console.log('Generated audio.wav:', outPath, 'bytes:', 44 + pcm.length);
