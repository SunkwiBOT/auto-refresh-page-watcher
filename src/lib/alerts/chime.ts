import { browser } from 'wxt/browser';

// ! Firefox takes the type of a file from the system, and refuses the one some give to `.wav`.
export const CHIME_FILE = '/chime.ogg';

let starting: Promise<void> | null = null;

// ! Chrome's background has no sound: a page of the extension that nobody sees plays it, and closes itself.
const playInOwnPage = async (): Promise<void> => {
  if (!await browser.offscreen.hasDocument()) {
    await browser.offscreen.createDocument({
      justification: 'Plays the sound of an alert.',
      reasons: [
        'AUDIO_PLAYBACK',
      ],
      url: '/offscreen.html',
    });
  }
};

const playHere = async (): Promise<void> => {
  await new Audio(CHIME_FILE).play();
};

export const playChime = async (): Promise<void> => {
  starting ??= (import.meta.env.FIREFOX ? playHere() : playInOwnPage()).finally(() => {
    starting = null;
  });

  await starting;
};
