import { X } from 'lucide-react';

import CutText from '$components/common/CutText';
import IconButton, { IconButtonTone } from '$components/common/IconButton';
import ScrollArea from '$components/common/ScrollArea';

type RemovableListPropsType = {
  emptyText: string;
  items: {
    id: string;
    label: string;
    warning: string | null;
  }[] | undefined;
  onRemove: (id: string, label: string) => void;
  removeLabel: string;
};

const RemovableList = ({
  emptyText,
  items,
  onRemove,
  removeLabel,
}: RemovableListPropsType) => (
  <>
    {items?.length === 0 && <p className="text-[13px] text-muted-foreground">{emptyText}</p>}
    {items && items.length > 0 && (
      <ScrollArea className="max-h-120 rounded-sm border" hasAutoScrollbar={true}>
        <ul>
          {items.map(({
            id,
            label,
            warning,
          }) => (
            <li className="flex items-center gap-2 border-b py-1 pr-1 pl-3 last:border-b-0 hover:bg-hover" key={id}>
              <div className="grid min-w-0 flex-1 text-[13px]">
                <CutText className="font-semibold">{label}</CutText>
                {warning !== null && <p className="wrap-anywhere text-warning-foreground">{warning}</p>}
              </div>
              <IconButton
                icon={X}
                label={removeLabel}
                onClick={() => {
                  onRemove(id, label);
                }}
                target={label}
                tone={IconButtonTone.DANGER}
              />
            </li>
          ))}
        </ul>
      </ScrollArea>
    )}
  </>
);

export default RemovableList;
