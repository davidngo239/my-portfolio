// Original ambient loop: synthesized locally, no third-party recordings.
import { writeFileSync } from 'node:fs';
const rate = 22050, seconds = 24, count = rate * seconds;
const pcm = Buffer.alloc(count * 4);
const chords = [[130.813,164.814,195.998,246.942],[110,130.813,164.814,195.998],[87.307,110,130.813,164.814],[97.999,123.471,146.832,195.998]];
for (let i = 0; i < count; i++) {
  const t = i / rate, chordIndex = Math.floor(t / 6), phase = t % 6;
  const envelope = Math.sin(Math.PI * phase / 6) ** 2;
  const fade = Math.min(1, t / 2, (seconds - t) / 2);
  for (let channel = 0; channel < 2; channel++) {
    let sample = 0;
    for (let n = 0; n < 4; n++) {
      const f = chords[chordIndex][n] * (channel ? 1.001 : .999);
      sample += Math.sin(2 * Math.PI * f * t) * .032 * envelope;
      sample += Math.sin(2 * Math.PI * f * .5 * t) * .016 * envelope;
    }
    const beat = t % .75, note = chords[chordIndex][Math.floor(t / .75) % 4] * 4;
    sample += Math.sin(2 * Math.PI * note * beat) * Math.exp(-beat * 9) * .026 * envelope;
    const value = sample * fade;
    if (!Number.isFinite(value) || Math.abs(value) > 1) throw Error('Invalid audio sample');
    pcm.writeInt16LE(Math.round(value * 32767), i * 4 + channel * 2);
  }
}
const header = Buffer.alloc(44);
header.write('RIFF'); header.writeUInt32LE(36 + pcm.length, 4); header.write('WAVEfmt ', 8);
header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20); header.writeUInt16LE(2, 22);
header.writeUInt32LE(rate, 24); header.writeUInt32LE(rate * 4, 28); header.writeUInt16LE(4, 32);
header.writeUInt16LE(16, 34); header.write('data', 36); header.writeUInt32LE(pcm.length, 40);
writeFileSync(new URL('../public/audio/midnight-signals.wav', import.meta.url), Buffer.concat([header, pcm]));
console.log('Original 24-second stereo loop written; all samples finite and unclipped.');
