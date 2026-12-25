import { useQuery } from '@tanstack/react-query';

import Button, { ButtonVariant } from '$components/common/Button';
import { useApp } from '$features/app/app.context';
import { QueryKey } from '$features/app/query-keys.constants';
import useReport from '$hooks/useReport';
import { useTranslator } from '$i18n/translator';

import SettingsCard from './SettingsCard';

const ShortcutCard = () => {
  const {
    engine,
  } = useApp();
  const {
    text,
  } = useTranslator();
  const {
    run,
  } = useReport();
  // ! Read again when the user comes back from the browser's own page.
  const {
    data: shortcut,
  } = useQuery({
    queryFn: () => engine.readShortcut(),
    queryKey: [
      QueryKey.SHORTCUT,
    ],
  });

  return (
    <SettingsCard text={text('settings.shortcut.text')} title={text('settings.shortcut')}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {shortcut === null && <p className="text-[13px] text-muted-foreground">{text('settings.shortcut.none')}</p>}
        {typeof shortcut === 'string' && (
          <span className="flex flex-wrap gap-1">
            {shortcut.split('+').map((key) => (
              <kbd className="rounded-sm border border-border-strong bg-muted px-1.5 py-0.5 font-sans text-xs font-semibold" key={key}>{key}</kbd>
            ))}
          </span>
        )}
        <Button
          onClick={() => {
            void run('Opening the shortcuts of the browser', () => engine.openShortcutSettings());
          }}
          variant={ButtonVariant.OUTLINE}
        >
          {text('settings.shortcut.change')}
        </Button>
      </div>
    </SettingsCard>
  );
};

export default ShortcutCard;
