import type { LucideIcon } from 'lucide-react';
import { AlertDialog } from 'radix-ui';
import { type ReactNode, useState } from 'react';

import { useTranslator } from '$i18n/translator';

import Button, { ButtonVariant } from './Button';
import ScrollArea from './ScrollArea';

export type ConfirmationType = {
  description: ReactNode;
  icon: LucideIcon;
  label: string;
  pendingLabel: string;
  run: () => Promise<boolean>;
  title: string;
};

type ConfirmDialogPropsType = {
  confirmation: ConfirmationType | null;
  // ! The one closed: another may have been asked meanwhile.
  onClose: (closed: ConfirmationType) => void;
};

const ConfirmDialog = ({
  confirmation,
  onClose,
}: ConfirmDialogPropsType) => {
  const {
    text,
  } = useTranslator();
  const [
    isPending,
    setIsPending,
  ] = useState(false);

  const confirm = async (asked: ConfirmationType): Promise<void> => {
    setIsPending(true);

    try {
      if (await asked.run()) {
        onClose(asked);
      }
    } finally {
      setIsPending(false);
    }
  };

  return (
    <AlertDialog.Root
      key={confirmation?.title}
      onOpenChange={(isOpen) => {
        if (!isOpen && !isPending && confirmation) {
          onClose(confirmation);
        }
      }}
      open={confirmation !== null}
    >
      <AlertDialog.Portal>
        <AlertDialog.Overlay
          className="fixed inset-0 z-40 animate-in bg-overlay duration-120 fade-in-0"
          onClick={() => {
            if (!isPending && confirmation) {
              onClose(confirmation);
            }
          }}
        />
        {confirmation && (
          <AlertDialog.Content
            className="fixed top-1/2 left-1/2 z-40 flex max-h-[calc(100%-2rem)] w-[calc(100%-2rem)] max-w-90 -translate-1/2 animate-in flex-col gap-2.5 rounded-sm border border-border-strong bg-popover p-4.5 shadow-floating duration-150 fade-in-0 zoom-in-95"
          >
            <AlertDialog.Title className="text-base font-semibold">{confirmation.title}</AlertDialog.Title>
            <AlertDialog.Description asChild={true}>
              <div className="flex min-h-0 flex-col">
                <ScrollArea contentClassName="wrap-anywhere text-muted-foreground" hasAutoScrollbar={true}>
                  {confirmation.description}
                </ScrollArea>
              </div>
            </AlertDialog.Description>
            <div className="mt-1.5 flex flex-wrap justify-end gap-2">
              <AlertDialog.Cancel asChild={true}>
                <Button disabled={isPending} variant={ButtonVariant.OUTLINE}>{text('action.cancel')}</Button>
              </AlertDialog.Cancel>
              <Button
                icon={confirmation.icon}
                isPending={isPending}
                onClick={() => {
                  void confirm(confirmation);
                }}
                variant={ButtonVariant.DANGER_SOLID}
              >
                {isPending ? confirmation.pendingLabel : confirmation.label}
              </Button>
            </div>
          </AlertDialog.Content>
        )}
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
};

export default ConfirmDialog;
