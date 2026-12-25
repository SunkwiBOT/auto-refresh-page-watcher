import { KeyRound } from 'lucide-react';
import { useLayoutEffect, useRef } from 'react';

import Button, { ButtonVariant } from '$components/common/Button';
import EmptyState from '$components/common/EmptyState';
import { useApp } from '$features/app/app.context';
import { useTranslator } from '$i18n/translator';
import { ALL_SITES_PATTERN } from '$lib/access/access.constants';
import type { PendingRequestType } from '$lib/runs/pending-request.types';
import { readSite, toOriginPatterns } from '$lib/site/site.utils';

import { askBrowser } from '../ask-browser.utils';

const BUTTON_CLASS_NAME = 'w-full';

type AccessRequestPropsType = {
  // ! `null` when the browser hides it: only all sites can be asked for.
  address: string | null;
  isPrivate: boolean;
  // ! To start without the access. `null` when nothing is to be started.
  onPlain: (() => void) | null;
  request: PendingRequestType | null;
};

const AccessRequest = ({
  address,
  isPrivate,
  onPlain,
  request,
}: AccessRequestPropsType) => {
  const {
    engine,
    surface,
  } = useApp();
  const {
    rich,
    text,
  } = useTranslator();
  const site = readSite(address);
  const heading = useRef<HTMLHeadingElement>(null);

  // ! It takes the place of the button that was pressed.
  useLayoutEffect(() => {
    heading.current?.focus();
  }, []);

  const ask = (origins: string[]): void => {
    askBrowser({
      engine,
      origins,
      request,
      surface,
    });
  };

  return (
    <EmptyState
      icon={KeyRound}
      text={site === null
        ? text('access.hidden.text')
        : rich('access.text', {
            site: site.host,
          })}
      title={text(site === null ? 'access.hidden.title' : 'access.title')}
      titleRef={heading}
    >
      {isPrivate && <p className="text-pretty">{text('access.private')}</p>}
      <div className="grid w-full max-w-70 gap-2">
        {site !== null && (
          <Button
            className={BUTTON_CLASS_NAME}
            onClick={() => {
              ask(toOriginPatterns(site));
            }}
            variant={ButtonVariant.PRIMARY}
          >
            {text('access.site')}
          </Button>
        )}
        <Button
          className={BUTTON_CLASS_NAME}
          onClick={() => {
            ask([
              ALL_SITES_PATTERN,
            ]);
          }}
          variant={site === null ? ButtonVariant.PRIMARY : ButtonVariant.OUTLINE}
        >
          {text('access.all')}
        </Button>
        {onPlain && (
          <Button className={BUTTON_CLASS_NAME} onClick={onPlain} variant={ButtonVariant.OUTLINE}>{text('access.none')}</Button>
        )}
      </div>
    </EmptyState>
  );
};

export default AccessRequest;
