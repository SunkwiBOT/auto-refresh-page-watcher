import { CHIME_FILE } from '$lib/alerts/chime';
import { logError } from '$lib/log.utils';

const chime = new Audio(CHIME_FILE);

chime.addEventListener('ended', () => {
  close();
});
chime.play().catch((e: unknown) => {
  logError('Playing the sound of an alert', e);
  close();
});
