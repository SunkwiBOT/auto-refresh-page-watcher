import Button, { ButtonVariant } from '$components/common/Button';
import Notice from '$components/common/Notice';
import { useApp } from '$features/app/app.context';
import { useCanNotify } from '$features/app/hooks/useTabQueries';
import { useTranslator } from '$i18n/translator';

import { askBrowser } from '../ask-browser.utils';

const NotificationNotice = () => {
  const {
    engine,
    surface,
  } = useApp();
  const {
    text,
  } = useTranslator();

  return useCanNotify() === false
    ? (
        <Notice
          action={(
            <Button
              className="text-foreground"
              onClick={() => {
                askBrowser({
                  engine,
                  origins: [],
                  request: null,
                  surface,
                });
              }}
              variant={ButtonVariant.OUTLINE}
            >
              {text('watch.notifications.allow')}
            </Button>
          )}
        >
          {text('watch.notifications.none')}
        </Notice>
      )
    : null;
};

export default NotificationNotice;
