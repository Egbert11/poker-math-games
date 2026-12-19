type PhraseNote = [beat: number, pitch: number, length: number];

const beatSeconds = 60 / 108;
const chords = [
  [45, 57, 60, 64, 67],
  [41, 53, 57, 60, 64],
  [48, 55, 60, 64, 67],
  [43, 55, 59, 62, 65],
  [45, 57, 60, 64, 69],
  [38, 53, 57, 60, 65],
  [41, 53, 57, 60, 64],
  [40, 56, 59, 62, 65],
];
const melody: PhraseNote[] = [
  [0.5, 76, 0.35], [1, 72, 0.6], [2, 69, 0.8], [3.5, 72, 0.35],
  [4, 74, 0.75], [5, 72, 0.35], [5.5, 69, 0.45], [6.5, 67, 1.1],
  [8.5, 67, 0.35], [9, 72, 0.6], [10, 76, 0.7], [11.5, 79, 0.35],
  [12, 77, 0.55], [13, 74, 0.55], [14, 71, 1.3],
  [16.5, 76, 0.35], [17, 81, 0.7], [18, 79, 0.75], [19.5, 76, 0.35],
  [20, 77, 0.55], [21, 74, 0.6], [22, 72, 1.35],
  [24.5, 69, 0.4], [25, 72, 0.45], [25.75, 76, 0.6], [27, 77, 0.65],
  [28, 76, 0.65], [29, 71, 0.65], [30, 68, 1.35],
];

const noteFrequency = (pitch: number) => 440 * 2 ** ((pitch - 69) / 12);

export function renderBackgroundMusic(): Promise<AudioBuffer> {
  const sampleRate = 22050;
  const ctx = new OfflineAudioContext(1, Math.round(chords.length * 4 * beatSeconds * sampleRate), sampleRate);
  const brass = ctx.createBiquadFilter();
  brass.type = 'lowpass';
  brass.frequency.value = 1500;
  brass.connect(ctx.destination);

  function tone(
    beat: number,
    pitch: number,
    length: number,
    volume: number,
    type: OscillatorType,
    output: AudioNode = ctx.destination,
  ) {
    const start = beat * beatSeconds;
    const end = (beat + length) * beatSeconds;
    const oscillator = ctx.createOscillator();
    const envelope = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.value = noteFrequency(pitch);
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(volume, start + 0.025);
    envelope.gain.exponentialRampToValueAtTime(0.0001, end - 0.008);
    envelope.gain.linearRampToValueAtTime(0, end);
    oscillator.connect(envelope).connect(output);
    oscillator.start(start);
    oscillator.stop(end);
  }

  function drum(beat: number) {
    const start = beat * beatSeconds;
    const kick = ctx.createOscillator();
    const envelope = ctx.createGain();
    kick.frequency.setValueAtTime(108, start);
    kick.frequency.exponentialRampToValueAtTime(44, start + 0.12);
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(0.14, start + 0.008);
    envelope.gain.linearRampToValueAtTime(0, start + 0.16);
    kick.connect(envelope).connect(ctx.destination);
    kick.start(start);
    kick.stop(start + 0.16);
  }

  for (const [bar, [bass, ...chord]] of chords.entries()) {
    const beat = bar * 4;
    drum(beat);
    drum(beat + 2.5);
    tone(beat, bass, 0.9, 0.19, 'triangle');
    tone(beat + 1.5, bass + 12, 0.43, 0.12, 'triangle');
    tone(beat + 2.5, bass + 7, 0.95, 0.15, 'triangle');
    for (const pitch of chord) {
      tone(beat + 0.75, pitch, 0.55, 0.05, 'triangle');
      tone(beat + 2, pitch, 0.3, 0.04, 'triangle');
      tone(beat + 3.25, pitch, 0.45, 0.037, 'triangle');
    }
  }
  for (const [beat, pitch, length] of melody) {
    tone(beat, pitch, length, 0.17, 'sawtooth', brass);
    tone(beat + 0.25, pitch - 12, length, 0.032, 'triangle');
  }
  return ctx.startRendering();
}
