/* ================= Små lydeffekter laget i koden (ZzFX) ================= */
/*
  Lydgeneratoren er buildSamples fra ZzFX v1.4.0 av Frank Force (https://github.com/KilledByAPixel/ZzFX),
  skrevet om til en vanlig funksjon med samplingsraten som første argument. Resten av ZzFX (egen AudioContext og
  avspilling) er ikke med: lydene lages én gang i initAudio og spilles med playBuf gjennom spillets egen lydkjede
  (lydbryteren, volumet for effekter og kompressoren).

  ZzFX MIT License

  Copyright (c) 2019 - Frank Force

  Permission is hereby granted, free of charge, to any person obtaining a copy
  of this software and associated documentation files (the "Software"), to deal
  in the Software without restriction, including without limitation the rights
  to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
  copies of the Software, and to permit persons to whom the Software is
  furnished to do so, subject to the following conditions:

  The above copyright notice and this permission notice shall be included in all
  copies or substantial portions of the Software.

  THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
  IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
  FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
  AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
  LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
  OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
  SOFTWARE.
*/
// Parameterne i samme rekkefølge som i ZzFX, så lyder fra ZzFX-verktøyet kan limes rett inn (uten sampleRate først):
// volum, tilfeldighet, frekvens, attack, sustain, release, form (0 sinus, 1 trekant, 2 sag, 3 tan, 4 støy, 5 firkant),
// formkurve, glid, glid i glidet, tonehopp, tid før hoppet, gjentak, støy, modulasjon, bitknusing, ekko, sustainvolum,
// decay, tremolo, filter (over 0 høypass, under 0 lavpass, i Hz)
function zzfxBuild(sampleRate, volume = 1, randomness = .05, frequency = 220, attack = 0, sustain = 0, release = .1, shape = 0, shapeCurve = 1,
  slide = 0, deltaSlide = 0, pitchJump = 0, pitchJumpTime = 0, repeatTime = 0, noise = 0, modulation = 0, bitCrush = 0, delay = 0,
  sustainVolume = 1, decay = 0, tremolo = 0, filter = 0) {
  const PI2 = Math.PI * 2, abs = Math.abs, sign = v => v < 0 ? -1 : 1;
  let startSlide = slide *= 500 * PI2 / sampleRate / sampleRate,
    startFrequency = frequency *= (1 + randomness * 2 * Math.random() - randomness) * PI2 / sampleRate,
    modOffset = 0, repeat = 0, crush = 0, jump = 1, length, b, t = 0, i = 0, s = 0, f;
  // Biquad-filter (lavpass eller høypass)
  const quality = 2, w = PI2 * abs(filter) * 2 / sampleRate, cos = Math.cos(w), alpha = Math.sin(w) / 2 / quality,
    a0 = 1 + alpha, a1 = -2 * cos / a0, a2 = (1 - alpha) / a0, b0 = (1 + sign(filter) * cos) / 2 / a0, b1 = -(sign(filter) + cos) / a0, b2 = b0;
  let x2 = 0, x1 = 0, y2 = 0, y1 = 0;
  // Tidene i sekunder blir antall samples. Attack er aldri helt 0, så lyden ikke starter med et smell.
  attack = attack * sampleRate || 9; decay *= sampleRate; sustain *= sampleRate; release *= sampleRate; delay *= sampleRate;
  deltaSlide *= 500 * PI2 / sampleRate ** 3; modulation *= PI2 / sampleRate; pitchJump *= PI2 / sampleRate; pitchJumpTime *= sampleRate;
  repeatTime = repeatTime * sampleRate | 0;
  length = attack + decay + sustain + release + delay | 0;
  b = new Float32Array(length > 0 ? length : 0);
  for (; i < length; b[i++] = s * volume) {
    if (!(++crush % (bitCrush * 100 | 0))) {
      // Bølgeformen
      s = shape ? shape > 1 ? shape > 2 ? shape > 3 ? shape > 4 ? (t / PI2 % 1 < shapeCurve / 2 ? 1 : -1) : Math.sin(t ** 3)
        : Math.max(Math.min(Math.tan(t), 1), -1) : 1 - (2 * t / PI2 % 2 + 2) % 2 : 1 - 4 * abs(Math.round(t / PI2) - t / PI2) : Math.sin(t);
      // Tremolo, formkurven og omhylningskurven (attack, decay, sustain, release)
      s = (repeatTime ? 1 - tremolo + tremolo * Math.sin(PI2 * i / repeatTime) : 1) * (shape > 4 ? s : sign(s) * abs(s) ** shapeCurve) *
        (i < attack ? i / attack : i < attack + decay ? 1 - ((i - attack) / decay) * (1 - sustainVolume) : i < attack + decay + sustain ? sustainVolume
          : i < length - delay ? (length - i - delay) / release * sustainVolume : 0);
      // Ekkoet
      s = delay ? s / 2 + (delay > i ? 0 : (i < length - delay ? 1 : (length - i) / delay) * b[i - delay | 0] / 2 / volume) : s;
      if (filter) s = y1 = b2 * x2 + b1 * (x2 = x1) + b0 * (x1 = s) - a2 * y2 - a1 * (y2 = y1);
    }
    f = (frequency += slide += deltaSlide) * Math.cos(modulation * modOffset++);
    t += f + f * noise * (i * i * PI2 % 2 - 1);
    if (jump && ++jump > pitchJumpTime) { frequency += pitchJump; startFrequency += pitchJump; jump = 0; }
    if (repeatTime && !(++repeat % repeatTime)) { frequency = startFrequency; slide = startSlide; jump ||= 1; }
  }
  return b;
}
// Lydene. Tilfeldigheten (andre tall) er 0 her: lydene lages én gang, og avspillingen varierer tonehøyden litt i stedet.
const ZZ_SOUNDS = {
  // Heisstolen tar deg i knehasene: et dumpt dunk som synker
  liftOn: [1, 0, 85, 0, .03, .2, 0, 1, -.5, 0, 0, 0, 0, .4, 0, 0, 0, 1, 0, 0, -900],
  // Bøylen i metall som slår ned (og opp igjen på toppen)
  liftBar: [1, 0, 1400, 0, .01, .12, 1, 1, 0, 0, 0, 0, 0, 0, 23, 0, .03, 1, 0, 0, 0],
  // Suset når du glir av stolen
  liftOff: [.7, 0, 300, .06, .05, .3, 4, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, -2000],
  // Utstyret byttes: to raske klikk, som en binding som smekker igjen
  gear: [1, 0, 2000, 0, 0, .025, 1, 1, 0, 0, 0, 0, 0, .3, 0, 0, .05, 1, 0, 0, 0],
};
const ZZB = {};
function zzBuild(ac) {
  for (const [k, p] of Object.entries(ZZ_SOUNDS)) {
    const d = zzfxBuild(ac.sampleRate, ...p), buf = ac.createBuffer(1, d.length, ac.sampleRate);
    buf.getChannelData(0).set(d); ZZB[k] = buf;
  }
}
