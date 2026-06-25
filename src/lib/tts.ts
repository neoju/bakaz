let currentAudio: HTMLAudioElement | null = null;

const turtleData = new Map<string, { lastClick: number; rapidMode: boolean; timer: ReturnType<typeof setTimeout> | null }>();

export const RAPID_GAP_MS = 1000;
export const RESET_DELAY_MS = 2000;
const RAPID_SPEED = 0.5;
const NORMAL_TURTLE_SPEED = 0.75;

function cancelAllSpeech() {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
}

function recordTurtleClick(word: string): number {
  const now = Date.now();
  const data = turtleData.get(word) ?? { lastClick: 0, rapidMode: false, timer: null };
  const gap = now - data.lastClick;

  if (data.lastClick > 0 && gap < RAPID_GAP_MS) {
    data.rapidMode = true;
  }

  data.lastClick = now;

  if (data.timer) {
    clearTimeout(data.timer);
  }
  data.timer = setTimeout(() => {
    const current = turtleData.get(word);
    if (current) {
      current.rapidMode = false;
      current.lastClick = 0;
    }
  }, RESET_DELAY_MS);

  turtleData.set(word, data);

  return data.rapidMode ? RAPID_SPEED : NORMAL_TURTLE_SPEED;
}

/** Speak a word using local audio file */
export function speakWord(word: string, audio?: string, lang = "en", speed = 1, isTurtle = false): number {
  cancelAllSpeech();

  const effectiveSpeed = isTurtle ? recordTurtleClick(word) : speed;

  const url = audio || `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(word)}&tl=${lang}&client=tw-ob`;
  const audioEl = new Audio(url);
  audioEl.playbackRate = effectiveSpeed;
  currentAudio = audioEl;

  audioEl.play().catch((e) => {
    console.error("Audio playback failed:", e);
  });

  return effectiveSpeed;
}
