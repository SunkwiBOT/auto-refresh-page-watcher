import { createContext } from 'react';

export type EntryType = {
  // ! Gives what is typed, which stays under way.
  apply: () => void;
  end: () => void;
};

type EntriesContextType = {
  entries: Set<EntryType>;
  onType: () => void;
};

// ! The entries under way: an action that needs their value ends them first.
export const EntriesContext = createContext<EntriesContextType>({
  entries: new Set(),
  onType: () => undefined,
});
