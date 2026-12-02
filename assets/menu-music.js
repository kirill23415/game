'use strict';

const musicButton = document.querySelector('#menu-music');
const audioContextClass = window.AudioContext || window.webkitAudioContext;
const chords = [
  [48, 55, 59, 64], [45, 52, 55, 60],
  [41, 48, 52, 57], [43, 50, 55, 62]
];
const melody = [64, 67, 71, 67, 60, 64, 67, 64, 57, 60, 65, 64, 62, 67, 69, 67];
const beatLength = .5;
let audio;
let master;
let timer;
let nextBeat;
let beat;
let playing = false;

function note(midi, at, duration, volume, wave) {
  const oscillator = audio.createOscillator();
  const envelope = audio.createGain();
  oscillator.type = wave;
  oscillator.frequency.value = 440 * 2 ** ((midi - 69) / 12);
  envelope.gain.setValueAtTime(.0001, at);
  envelope.gain.exponentialRampToValueAtTime(volume, at + .055);
  envelope.gain.exponentialRampToValueAtTime(.0001, at + duration);
  oscillator.connect(envelope);
  envelope.connect(master);
  oscillator.start(at);
  oscillator.stop(at + duration);
}

function schedule() {
  if (nextBeat < audio.currentTime) nextBeat = audio.currentTime + .025;
  while (nextBeat < audio.currentTime + .16) {
    if (beat % 4 === 0) {
      for (const pitch of chords[Math.floor(beat / 4)]) {
        note(pitch, nextBeat, 1.9, .06, 'sine');
      }
    }
    note(melody[beat], nextBeat, .48, .075, 'triangle');
    beat = (beat + 1) % melody.length;
    nextBeat += beatLength;
  }
}

function stopMusic() {
  if (!playing) return;
  playing = false;
  clearInterval(timer);
  master.gain.setTargetAtTime(0, audio.currentTime, .02);
  musicButton.setAttribute('aria-pressed', 'false');
}

if (!audioContextClass) musicButton.disabled = true;
musicButton.addEventListener('click', async () => {
  if (playing) {
    stopMusic();
    return;
  }
  musicButton.disabled = true;
  try {
    audio ??= new audioContextClass();
    await audio.resume();
    master?.disconnect();
    master = audio.createGain();
    master.gain.value = .36;
    master.connect(audio.destination);
    beat = 0;
    nextBeat = audio.currentTime + .06;
    playing = true;
    schedule();
    timer = setInterval(schedule, 75);
    musicButton.setAttribute('aria-pressed', 'true');
    musicButton.textContent = 'Фоновая музыка';
  } catch {
    stopMusic();
    musicButton.textContent = 'Музыка недоступна';
  } finally {
    musicButton.disabled = false;
  }
});
window.addEventListener('pagehide', stopMusic);
