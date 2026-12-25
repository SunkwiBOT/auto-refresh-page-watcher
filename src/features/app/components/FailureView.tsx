import Button, { ButtonVariant } from '$components/common/Button';
import ErrorText from '$components/common/ErrorText';
import { type MessageKeyType, useTranslator } from '$i18n/translator';

type FailureViewPropsType = {
  failure: MessageKeyType;
  onRetry: () => void;
};

const FailureView = ({
  failure,
  onRetry,
}: FailureViewPropsType) => {
  const {
    text,
  } = useTranslator();

  return (
    <main className="grid justify-items-start gap-3.5 p-3.5">
      <ErrorText>{text(failure)}</ErrorText>
      <Button onClick={onRetry} variant={ButtonVariant.OUTLINE}>{text('action.retry')}</Button>
    </main>
  );
};

export default FailureView;
