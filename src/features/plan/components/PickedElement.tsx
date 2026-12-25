import { Crosshair, X } from 'lucide-react';

import Button, { ButtonVariant } from '$components/common/Button';
import CutText from '$components/common/CutText';
import IconButton, { IconButtonTone } from '$components/common/IconButton';
import { useApp } from '$features/app/app.context';
import { usePopup } from '$features/popup/popup.context';
import { returnViewItem } from '$features/popup/popup-state';
import type { PopupView } from '$features/popup/popup-view.constants';
import useReport from '$hooks/useReport';
import { useTranslator } from '$i18n/translator';
import type { PickedElementType, PickPurpose } from '$lib/plans/plan.types';

import { usePlan } from '../plan.context';

type PickedElementPropsType = {
  action: string;
  element: PickedElementType | null;
  emptyText: string;
  onRemove: () => void;
  purpose: PickPurpose;
  view: PopupView;
};

const PickedElement = ({
  action,
  element,
  emptyText,
  onRemove,
  purpose,
  view,
}: PickedElementPropsType) => {
  const {
    engine,
  } = useApp();
  const {
    tab: {
      tabId,
    },
  } = usePopup();
  const {
    finish,
  } = usePlan();
  const {
    text,
  } = useTranslator();
  const {
    run,
  } = useReport();

  const pick = async (): Promise<void> => {
    await finish();
    await returnViewItem.setValue({
      tabId,
      view,
    });

    if (await run('Choosing an element of the page', () => engine.pickElement(tabId, purpose))) {
      window.close();
    } else {
      await returnViewItem.removeValue();
    }
  };

  return (
    <div className="flex items-center gap-2.5 rounded-sm border border-border-strong py-1.75 pr-1.75 pl-2.5 text-[13px]">
      {element
        ? <CutText className="flex-1 font-semibold">{element.label}</CutText>
        : <span className="min-w-0 flex-1">{emptyText}</span>}
      <Button
        icon={Crosshair}
        onClick={() => {
          void pick();
        }}
        variant={ButtonVariant.OUTLINE}
      >
        {action}
      </Button>
      {element && (
        <IconButton
          icon={X}
          label={text('pick.remove')}
          onClick={onRemove}
          target={element.label}
          tone={IconButtonTone.NEUTRAL}
        />
      )}
    </div>
  );
};

export default PickedElement;
