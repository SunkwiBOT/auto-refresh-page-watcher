import {
  use,
  useEffect,
  useState,
} from 'react';

import { EntriesContext, type EntryType } from './entries.context';
import useHandler from './useHandler';

type EntryStateType<Typed> = {
  end: () => void;
  type: (typed: Typed) => void;
  // ! `null` when nothing is being typed.
  typed: Typed | null;
};

// ! A field that leaves the page sends no `blur`: what was typed there still counts.
const useEntry = <Typed>(onEnd: (typed: Typed) => void): EntryStateType<Typed> => {
  const {
    entries,
    onType,
  } = use(EntriesContext);
  const [
    typed,
    setTyped,
  ] = useState<Typed | null>(null);

  const apply = useHandler(() => {
    if (typed !== null) {
      onEnd(typed);
    }
  });

  const end = useHandler(() => {
    setTyped(null);
    apply();
  });

  useEffect(() => {
    const entry: EntryType = {
      apply,
      end,
    };

    entries.add(entry);

    return () => {
      entries.delete(entry);
      end();
    };
  }, [
    apply,
    end,
    entries,
  ]);

  useEffect(() => {
    onType();
  }, [
    onType,
    typed,
  ]);

  return {
    end,
    type: setTyped,
    typed,
  };
};

export default useEntry;
