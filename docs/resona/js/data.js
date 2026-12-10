// Content for every selectable sound. Language deliberately avoids medical claims.

export const SOLFEGGIO = [
  { hz: 174, name: 'Foundation', tag: 'Grounding', desc: 'The lowest Solfeggio tone, traditionally associated with grounding and easing physical tension.' },
  { hz: 285, name: 'Renewal', tag: 'Restoring', desc: 'Traditionally associated with restoration and a sense of renewal in body and mind.' },
  { hz: 396, name: 'Release', tag: 'Letting go', desc: 'Traditionally associated with releasing fear and guilt — a tone for letting things go.' },
  { hz: 417, name: 'Change', tag: 'Clearing', desc: 'Traditionally associated with clearing the past and making room for change.' },
  { hz: 432, name: 'Harmony', tag: 'Natural tuning', desc: 'Often called "natural tuning" (Verdi\'s A). Many listeners find it warm and calming.' },
  { hz: 528, name: 'Love', tag: 'Transformation', desc: 'Known as the "miracle tone", traditionally associated with love and transformation.' },
  { hz: 639, name: 'Connection', tag: 'Relationships', desc: 'Traditionally associated with connection, empathy and harmonious relationships.' },
  { hz: 741, name: 'Expression', tag: 'Clarity', desc: 'Traditionally associated with self-expression, clarity and problem-solving.' },
  { hz: 852, name: 'Intuition', tag: 'Inner sight', desc: 'Traditionally associated with intuition and returning to inner order.' },
  { hz: 963, name: 'Oneness', tag: 'Awakening', desc: 'The highest Solfeggio tone, traditionally associated with unity and awakening.' },
];

export const BINAURAL_STATES = [
  { id: 'delta', beat: 2, name: 'Delta', tag: '2 Hz · Deep sleep', desc: 'A 2 Hz difference between your ears. Delta rhythms are linked with deep, dreamless sleep.' },
  { id: 'theta', beat: 6, name: 'Theta', tag: '6 Hz · Deep meditation', desc: 'A 6 Hz difference. Theta rhythms are linked with deep meditation and the edge of sleep.' },
  { id: 'alpha', beat: 10, name: 'Alpha', tag: '10 Hz · Relaxed focus', desc: 'A 10 Hz difference. Alpha rhythms are linked with calm, relaxed alertness.' },
  { id: 'beta', beat: 16, name: 'Beta', tag: '16 Hz · Active focus', desc: 'A 16 Hz difference. Beta rhythms are linked with active thinking and concentration.' },
  { id: 'gamma', beat: 40, name: 'Gamma', tag: '40 Hz · Insight', desc: 'A 40 Hz difference. Gamma rhythms are linked with heightened focus and insight.' },
];

export const CARRIERS = [
  { hz: 136.1, label: 'Om 136.1' },
  { hz: 200, label: '200 Hz' },
  { hz: 432, label: '432 Hz' },
];

export const CHAKRAS = [
  { id: 'root', hz: 261.63, note: 'C', name: 'Root', sk: 'Muladhara', color: '#e2483d', desc: 'Base of the spine. Traditionally associated with stability, safety and grounding.' },
  { id: 'sacral', hz: 293.66, note: 'D', name: 'Sacral', sk: 'Svadhisthana', color: '#f08a2c', desc: 'Lower abdomen. Traditionally associated with creativity and emotional flow.' },
  { id: 'solar', hz: 329.63, note: 'E', name: 'Solar Plexus', sk: 'Manipura', color: '#f2c94c', desc: 'Upper abdomen. Traditionally associated with confidence and personal power.' },
  { id: 'heart', hz: 349.23, note: 'F', name: 'Heart', sk: 'Anahata', color: '#4fbf7a', desc: 'Centre of the chest. Traditionally associated with love, compassion and balance.' },
  { id: 'throat', hz: 392.0, note: 'G', name: 'Throat', sk: 'Vishuddha', color: '#3ea7e0', desc: 'Throat. Traditionally associated with communication and truth.' },
  { id: 'third', hz: 440.0, note: 'A', name: 'Third Eye', sk: 'Ajna', color: '#5b63d6', desc: 'Between the brows. Traditionally associated with intuition and insight.' },
  { id: 'crown', hz: 493.88, note: 'B', name: 'Crown', sk: 'Sahasrara', color: '#a26be0', desc: 'Top of the head. Traditionally associated with awareness and connection.' },
];

export const VISUALS = [
  { id: 'brain', name: 'Brainwave', hint: 'A neural web pulsing in the rhythm of the tone' },
  { id: 'water', name: 'Water', hint: 'Open sea: the swell follows the pitch' },
  { id: 'mandala', name: 'Mandala', hint: 'A particle mandala that blooms with pitch' },
  { id: 'sand', name: 'Sand', hint: 'Wind-rippled sand, finer as the pitch rises' },
  { id: 'ferro', name: 'Ferrofluid', hint: 'Liquid metal rising into spikes' },
  { id: 'light', name: 'Light', hint: 'Sunlight dancing through shallow water' },
];

export const TIMERS = [5, 10, 20, 30, 0]; // 0 = open-ended

export const MIN_HZ = 20;
export const MAX_HZ = 1000;

// 0 → 1 "complexity" of a frequency. Meditation tones live mostly in 100–1000 Hz,
// so that band gets 90% of the range; 20–100 Hz (custom only) gets the first 10%.
export function complexity(hz) {
  const c = hz < 100
    ? 0.1 * Math.log(Math.max(hz, MIN_HZ) / MIN_HZ) / Math.log(100 / MIN_HZ)
    : 0.1 + 0.9 * Math.log(hz / 100) / Math.log(MAX_HZ / 100);
  return Math.min(1, Math.max(0, c));
}

// Low pitch → warm red, high pitch → violet (mirrors the chakra spectrum).
export function hueFor(hz) {
  return 8 + complexity(hz) * 270;
}
