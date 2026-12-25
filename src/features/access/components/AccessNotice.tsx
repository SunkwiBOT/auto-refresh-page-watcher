import Button, { ButtonVariant } from '$components/common/Button';
import Notice from '$components/common/Notice';
import { usePopup } from '$features/popup/popup.context';
import { type MessageKeyType, useTranslator } from '$i18n/translator';

type AccessNoticePropsType = {
  // ! What the access is missing for, on a site that can be allowed.
  missing: MessageKeyType;
};

const AccessNotice = ({
  missing,
}: AccessNoticePropsType) => {
  const {
    askAccess,
    canAskAccess,
  } = usePopup();
  const {
    text,
  } = useTranslator();

  return canAskAccess
    ? (
        <Notice
          action={(
            <Button
              className="text-foreground"
              onClick={() => {
                askAccess(null);
              }}
              variant={ButtonVariant.OUTLINE}
            >
              {text('access.allow')}
            </Button>
          )}
        >
          {text(missing)}
        </Notice>
      )
    : <Notice>{text('access.impossible')}</Notice>;
};

export default AccessNotice;
