const toggle = document.querySelector('#sound-toggle');
const menuButton = document.querySelector('#menu-button');
const sidebar = document.querySelector('#mode-sidebar');
const backdrop = document.querySelector('#sidebar-backdrop');
const closeButton = document.querySelector('#close-sidebar');
let audioContext;

let soundEnabled = true;
try {
  const saved = localStorage.getItem('solve-my-ego-sound');
  if (saved !== null) soundEnabled = saved === 'on';
} catch (error) {
  console.warn('Sound preference could not be loaded:', error);
}

function updateSoundControl() {
  toggle.setAttribute('aria-pressed', String(soundEnabled));
  toggle.setAttribute('aria-label', soundEnabled ? 'Turn sound off' : 'Turn sound on');
  toggle.title = soundEnabled ? 'Sound on' : 'Sound off';
}

function unlockAudio() {
  if (!soundEnabled) return Promise.resolve();
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return Promise.resolve();
    audioContext ||= new AudioContext();
    if (audioContext.state !== 'running') return audioContext.resume().catch(() => {});
    return Promise.resolve();
  } catch (error) {
    // Audio is optional; unsupported or blocked audio must not stop play.
    return Promise.resolve();
  }
}

function tone(frequency, start, duration, volume, type = 'sine') {
  const oscillator = audioContext.createOscillator();
  const envelope = audioContext.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(volume, start + 0.008);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(envelope);
  envelope.connect(audioContext.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.015);
}

function woodTap(start, volume = 0.045) {
  const length = Math.max(1, Math.floor(audioContext.sampleRate * 0.025));
  const buffer = audioContext.createBuffer(1, length, audioContext.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = audioContext.createBufferSource();
  const filter = audioContext.createBiquadFilter();
  const envelope = audioContext.createGain();
  source.buffer = buffer;
  filter.type = 'lowpass';
  filter.frequency.value = 1400;
  envelope.gain.setValueAtTime(volume, start);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + 0.025);
  source.connect(filter);
  filter.connect(envelope);
  envelope.connect(audioContext.destination);
  source.start(start);
}

window.playChessMoveSound = (move, inCheck, checkmate) => {
  if (!soundEnabled) return;
  unlockAudio().then(() => {
    if (!audioContext || audioContext.state !== 'running') return;
    const now = audioContext.currentTime + 0.01;
    woodTap(now, move.captured ? 0.06 : 0.04);
    tone(move.captured ? 185 : 285, now, 0.075, 0.035, 'triangle');

    if (checkmate) {
      [523, 659, 784, 1047].forEach((frequency, index) => {
        tone(frequency, now + 0.12 + index * 0.045, 0.26, 0.035);
      });
    } else if (inCheck) {
      tone(740, now + 0.1, 0.12, 0.035);
      tone(880, now + 0.24, 0.15, 0.03);
    } else if (move.captured) {
      woodTap(now + 0.045, 0.035);
      tone(150, now + 0.04, 0.09, 0.025, 'triangle');
    } else {
      tone(440, now + 0.025, 0.055, 0.012);
    }
  }).catch(() => {});
};

toggle.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  updateSoundControl();
  try {
    localStorage.setItem('solve-my-ego-sound', soundEnabled ? 'on' : 'off');
  } catch (error) {
    console.warn('Sound preference could not be saved:', error);
  }
  if (soundEnabled) unlockAudio();
});
document.querySelector('#board').addEventListener('pointerdown', unlockAudio);
document.querySelector('#start').addEventListener('click', unlockAudio);
updateSoundControl();

function setSidebarOpen(open) {
  sidebar.classList.toggle('is-open', open);
  backdrop.classList.toggle('is-open', open);
  sidebar.setAttribute('aria-hidden', String(!open));
  sidebar.inert = !open;
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Close game modes' : 'Open game modes');
  document.body.classList.toggle('sidebar-open', open);
  if (open) closeButton.focus();
}

menuButton.addEventListener('click', () => {
  setSidebarOpen(menuButton.getAttribute('aria-expanded') !== 'true');
});
closeButton.addEventListener('click', () => {
  setSidebarOpen(false);
  menuButton.focus();
});
backdrop.addEventListener('click', () => {
  setSidebarOpen(false);
  menuButton.focus();
});
document.querySelectorAll('.mode-button').forEach(button => {
  button.addEventListener('click', () => {
    setSidebarOpen(false);
    menuButton.focus();
  });
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
    setSidebarOpen(false);
    menuButton.focus();
  }
});
