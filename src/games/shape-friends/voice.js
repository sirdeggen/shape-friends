// A thin queue around createVoice: one line at a time, never over another, cancelled on every scene change.
// The game never waits for speech to accept a tap; text is always shown too.
import { createVoice } from '../../sound.js';
import { VOICE_OF } from './story.js';

export function createLines(audio, settings) {
  const voice = createVoice({ audio, game: 'shape-friends' });
  let token = 0;

  /** how long a line stays up, at least, when it is not being spoken: a child reads slowly */
  const readTime = (text) => Math.max(2200, 900 + text.length * 62);
  /** a line is never gone sooner than this, even when speech ends at once or cannot start */
  const minShow = (text) => Math.max(1800, 700 + text.length * 48);

  /** speak one line; resolves when it is done and has been up long enough to read */
  function one(line) {
    if (!line || !line.text) return Promise.resolve();
    const held = new Promise((r) => setTimeout(r, minShow(line.text)));
    if (settings.voice === false) return new Promise((r) => setTimeout(r, readTime(line.text)));
    const spoken = voice.speak(line.text, { who: VOICE_OF[line.who] || 'narrator' }).then(() => {}, () => {});
    const capped = Promise.race([spoken, new Promise((r) => setTimeout(r, readTime(line.text) + 5000))]);
    return Promise.all([capped, held]).then(() => {});
  }

  return {
    /**
     * Say lines in order. onLine(line, i) is called as each begins (to show its text).
     * A new say() or cancel() ends the old one. Returns a promise that resolves when all are done.
     */
    async say(lines, onLine = () => {}) {
      const mine = ++token;
      voice.cancel();
      for (let i = 0; i < lines.length; i += 1) {
        if (mine !== token) return false;
        onLine(lines[i], i);
        await one(lines[i]);
        if (mine !== token) return false;
        await new Promise((r) => setTimeout(r, 350));
      }
      return mine === token;
    },
    /** speak a single line again (tap on the text or the speaker); resolves when done */
    repeat(line) {
      const mine = ++token;
      voice.cancel();
      return one(line).then(() => mine === token);
    },
    cancel() {
      token += 1;
      voice.cancel();
    },
    prepare(lines) {
      const items = lines.filter((l) => l && l.text).map((l) => ({ text: l.text, who: VOICE_OF[l.who] || 'narrator' }));
      if (items.length) voice.prepare(items);
    },
    destroy() {
      token += 1;
      voice.cancel();
      voice.destroy();
    },
  };
}
