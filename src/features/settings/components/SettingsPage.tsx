import { useEffect, useState } from 'react';
import { browser } from 'wxt/browser';

import BottomBar from '$components/common/BottomBar';
import Button, { ButtonVariant } from '$components/common/Button';
import Field from '$components/common/Field';
import OptionCard from '$components/common/OptionCard';
import ScrollArea from '$components/common/ScrollArea';
import SelectField from '$components/common/SelectField';
import { useApp } from '$features/app/app.context';
import usePermissionEvents from '$features/app/hooks/usePermissionEvents';
import useReport from '$hooks/useReport';
import { useTranslator } from '$i18n/translator';
import {
  CountdownSetting,
  settingsItem,
  type SettingsType,
  ThemeSetting,
} from '$lib/settings/settings';

import AccessCard from './AccessCard';
import AutoStartCard from './AutoStartCard';
import LanguageField from './LanguageField';
import SavedPagesCard from './SavedPagesCard';
import SettingsCard from './SettingsCard';
import ShortcutCard from './ShortcutCard';

const COUNTDOWNS = [
  CountdownSetting.PILL,
  CountdownSetting.BAR,
  CountdownSetting.NONE,
];
const THEMES = [
  ThemeSetting.SYSTEM,
  ThemeSetting.LIGHT,
  ThemeSetting.DARK,
];

const SettingsPage = () => {
  const {
    settings,
  } = useApp();
  const {
    rich,
    text,
  } = useTranslator();
  const {
    done,
    run,
  } = useReport();
  // ! Only the fields the user changed: the others follow what is saved.
  const [
    changes,
    setChanges,
  ] = useState<Partial<SettingsType>>({});
  const draft = {
    ...settings,
    ...changes,
  };
  const isDirty = draft.countdown !== settings.countdown || draft.language !== settings.language ||
    draft.theme !== settings.theme;
  const title = text('settings.title');

  const change = (next: Partial<SettingsType>): void => {
    setChanges((current) => ({
      ...current,
      ...next,
    }));
  };

  usePermissionEvents();

  useEffect(() => {
    document.title = `${title} · ${browser.runtime.getManifest().name}`;
  }, [
    title,
  ]);

  const save = async (): Promise<void> => {
    if (await run('Saving the settings', () => settingsItem.setValue(draft))) {
      setChanges({});
      done('toast.settingsSaved.title', text('toast.settingsSaved.text'));
    }
  };

  return (
    <div className="flex h-full flex-col bg-background">
      <ScrollArea className="flex-1">
        <main className="mx-auto grid w-full max-w-260 content-start gap-5 px-5 py-8">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h1 className="text-2xl font-semibold" tabIndex={-1}>{title}</h1>
            <p className="text-[13px] text-muted-foreground">
              {rich('settings.version', {
                version: browser.runtime.getManifest().version,
              })}
            </p>
          </div>
          <div className="grid items-start gap-5 lg:grid-cols-2">
            <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
              <SettingsCard text={text('settings.countdown.text')} title={text('settings.countdown')}>
                <div aria-label={text('settings.countdown')} className="grid gap-2" role="radiogroup">
                  {COUNTDOWNS.map((countdown) => (
                    <OptionCard
                      isChecked={draft.countdown === countdown}
                      key={countdown}
                      name="countdown"
                      onSelect={() => {
                        change({
                          countdown,
                        });
                      }}
                      text={text(`settings.countdown.${countdown}.text`)}
                      title={text(`settings.countdown.${countdown}`)}
                    />
                  ))}
                </div>
              </SettingsCard>
              <SettingsCard title={text('settings.display')}>
                <Field id="theme" label={text('settings.theme')}>
                  <SelectField
                    id="theme"
                    onChange={(theme) => {
                      change({
                        theme,
                      });
                    }}
                    options={THEMES.map((theme) => ({
                      label: text(`settings.theme.${theme}`),
                      value: theme,
                    }))}
                    value={draft.theme}
                  />
                </Field>
                <Field id="language" label={text('settings.language')}>
                  <LanguageField
                    id="language"
                    language={draft.language}
                    onChange={(language) => {
                      change({
                        language,
                      });
                    }}
                  />
                </Field>
              </SettingsCard>
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
              <ShortcutCard />
              <AutoStartCard />
              <SavedPagesCard />
              <AccessCard />
            </div>
          </div>
        </main>
      </ScrollArea>
      {isDirty && (
        <BottomBar aria-label={text('settings.unsaved')} className="block border-primary-emphasis bg-warning p-0 text-warning-foreground">
          <div className="mx-auto flex max-w-260 flex-wrap items-center justify-end gap-2 px-5 py-3">
            <p className="mr-auto font-semibold">{text('settings.unsaved')}</p>
            <Button
              className="text-foreground"
              onClick={() => {
                setChanges({});
              }}
              variant={ButtonVariant.OUTLINE}
            >
              {text('action.cancel')}
            </Button>
            <Button
              onClick={() => {
                void save();
              }}
              variant={ButtonVariant.PRIMARY}
            >
              {text('action.save')}
            </Button>
          </div>
        </BottomBar>
      )}
    </div>
  );
};

export default SettingsPage;
