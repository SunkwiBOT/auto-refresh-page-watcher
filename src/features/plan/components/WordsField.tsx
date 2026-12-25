import { Plus, X } from 'lucide-react';
import { useRef } from 'react';

import Button, { ButtonVariant } from '$components/common/Button';
import CutText from '$components/common/CutText';
import Field, { INPUT_CLASS_NAME } from '$components/common/Field';
import IconButton, { IconButtonTone } from '$components/common/IconButton';
import Notice from '$components/common/Notice';
import useEntry from '$hooks/useEntry';
import { useTranslator } from '$i18n/translator';
import { foldCase, normalizeText } from '$lib/watch/text.utils';

const FIELD_ID = 'word';
const MAXIMUM_LENGTH = 200;

type WordsFieldPropsType = {
  onChange: (update: (words: string[]) => string[]) => void;
  words: string[];
};

const WordsField = ({
  onChange,
  words,
}: WordsFieldPropsType) => {
  const {
    text,
  } = useTranslator();
  const field = useRef<HTMLInputElement>(null);

  const {
    end: add,
    type,
    typed,
  } = useEntry<string>((entry) => {
    const word = normalizeText(entry);

    if (word !== '') {
      onChange((current) => current.some((other) => foldCase(other) === foldCase(word))
        ? current
        : [
            ...current,
            word,
          ]);
    }
  });

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-2">
      <Field id={FIELD_ID} label={text('watch.words')}>
        <div className="flex gap-2">
          <input
            autoComplete="off"
            className={INPUT_CLASS_NAME}
            id={FIELD_ID}
            maxLength={MAXIMUM_LENGTH}
            onChange={(event) => {
              type(event.target.value);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                add();
              }
            }}
            placeholder={text('watch.words.placeholder')}
            ref={field}
            spellCheck={false}
            type="text"
            value={typed ?? ''}
          />
          <Button
            className="shrink-0"
            icon={Plus}
            onClick={() => {
              add();
              field.current?.focus();
            }}
            variant={ButtonVariant.OUTLINE}
          >
            {text('action.add')}
          </Button>
        </div>
      </Field>
      {words.length === 0
        ? <Notice>{text('watch.words.none')}</Notice>
        : (
            <ul className="flex flex-wrap gap-1.5">
              {words.map((word) => (
                <li className="flex max-w-full items-center rounded-sm border border-border-strong pl-2.5 text-[13px] font-semibold" key={word}>
                  <CutText>{word}</CutText>
                  <IconButton
                    className="size-7"
                    icon={X}
                    label={text('watch.words.remove')}
                    onClick={() => {
                      onChange((current) => current.filter((other) => other !== word));
                      field.current?.focus();
                    }}
                    target={word}
                    tone={IconButtonTone.NEUTRAL}
                  />
                </li>
              ))}
            </ul>
          )}
    </div>
  );
};

export default WordsField;
