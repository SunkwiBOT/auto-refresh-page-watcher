import { Trash } from 'lucide-react';

import Button, { ButtonVariant } from '$components/common/Button';
import { useApp } from '$features/app/app.context';
import useReport from '$hooks/useReport';
import useStorageItem from '$hooks/useStorageItem';
import { useTranslator } from '$i18n/translator';
import { plansItem } from '$lib/plans/plans';

import SettingsCard from './SettingsCard';

const SavedPagesCard = () => {
  const {
    confirm,
    engine,
  } = useApp();
  const {
    rich,
    text,
  } = useTranslator();
  const {
    run,
  } = useReport();
  const plans = useStorageItem(plansItem);
  const count = Object.values(plans ?? {}).filter((saved) => saved?.isAutoStarted === false).length;

  return (
    <SettingsCard text={text('settings.pages.text')} title={text('settings.pages')}>
      <div className="flex flex-wrap items-center justify-between gap-3 text-[13px]">
        <p className="text-muted-foreground">
          {rich('settings.pages.count', {
            count,
          })}
        </p>
        <Button
          disabled={count === 0}
          icon={Trash}
          onClick={() => {
            confirm({
              description: text('settings.pages.forget.text'),
              icon: Trash,
              label: text('settings.pages.forget.confirm'),
              pendingLabel: text('settings.pages.forget.pending'),
              run: () => run('Forgetting the saved pages', () => engine.forgetPages()),
              title: text('settings.pages.forget.title'),
            });
          }}
          variant={ButtonVariant.DANGER}
        >
          {text('settings.pages.forget')}
        </Button>
      </div>
    </SettingsCard>
  );
};

export default SavedPagesCard;
