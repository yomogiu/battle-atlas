import { PI, clamp, floor, min, sin } from '../engine/math.js';
import { $ } from '../ui/dom.js';
import { icon } from '../ui/icons.js';

export function createAudio({ state, play, setStatus }) {
  let muted = true,
    audio;
  function chime(tone = 440) {
    if (muted || !window.AudioContext) return;
    audio ??= new window.AudioContext();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    let osc = audio.createOscillator(),
      g = audio.createGain(),
      now = audio.currentTime;
    osc.type = 'triangle';
    osc.frequency.value = tone;
    osc.connect(g);
    g.connect(audio.destination);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.095, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.23);
    osc.start();
    osc.stop(now + 0.24);
  }
  function stageSound(prev, now) {
    const { actors, prefs, speed } = state();
    if (muted || !prefs.effects || speed > 1.6) return;
    if (actors.blast && prev < 2.55 && now >= 2.55) rumble(0.47, 1.14);
    for (let [i, g] of (actors.guns || []).entries()) {
      if (!g.firing) continue;
      let delay = i * 1.18 + 0.13;
      if (floor((prev + delay) / 3.15) !== floor((now + delay) / 3.15))
        rumble(g.small ? 0.065 : 0.19, g.small ? 0.17 : 0.56);
    }
  }
  function rumble(level, seconds) {
    if (!audio || audio.state !== 'running') return;
    const N = floor(seconds * audio.sampleRate),
      buffer = audio.createBuffer(1, N, audio.sampleRate),
      samples = buffer.getChannelData(0);
    let low = 0;
    for (let i = 0; i < N; i++) {
      let k = i / N,
        n = Math.random() * 2 - 1;
      low = low * 0.956 + n * 0.044;
      samples[i] =
        level *
        (low * 3.8 + n * 0.14 * (1 - k) + 0.36 * sin(((2 * PI * i) / audio.sampleRate) * (83 - 39 * k))) *
        Math.exp(-k * 4.2) *
        min(1, k * 110);
    }
    let source = audio.createBufferSource();
    source.buffer = buffer;
    source.connect(audio.destination);
    source.start();
  }
  let voice,
    spoken = false,
    speaking = false;
  const synth = window.speechSynthesis;
  function findVoice() {
    voice = synth?.getVoices().find((v) => v.localService && /^en[-_]/i.test(v.lang));
    $('#narrate').hidden = !voice;
  }
  function cancelSpeech() {
    if (speaking && synth) synth.cancel();
    speaking = false;
  }
  function narrate() {
    const { marked, playing, speed } = state();
    cancelSpeech();
    if (!spoken || !voice || !marked || !playing) return;
    const utterance = new SpeechSynthesisUtterance(marked[1]);
    utterance.voice = voice;
    utterance.rate = clamp(speed * 1.12, 0.84, 1.8);
    speaking = true;
    synth.speak(utterance);
  }
  if (synth) {
    findVoice();
    synth.addEventListener?.('voiceschanged', findVoice);
  }
  $('#narrate').onclick = () => {
    spoken = !spoken;
    $('#narrate').setAttribute('aria-pressed', spoken);
    if (spoken && !state().playing) play();
    else narrate();
  };
  $('#sound').onclick = () => {
    muted = !muted;
    $('#sound').innerHTML = icon(muted ? 'mute' : 'sound');
    setStatus($('#sound'), muted ? 'Enable sound' : 'Mute sound');
    chime(590);
  };

  return { chime, narrate, cancelSpeech, stageSound };
}
