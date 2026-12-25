import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { useApp } from '$features/app/app.context';
import { EntriesContext, type EntryType } from '$hooks/entries.context';
import useHandler from '$hooks/useHandler';
import useReport from '$hooks/useReport';
import { logError } from '$lib/log.utils';
import { draftPlanItem } from '$lib/plans/draft-plan';
import type { PlanType } from '$lib/plans/plan.types';
import { findPlan } from '$lib/plans/plan-store';

import { PlanContext, type PlanContextType } from '../plan.context';

type PlanProviderPropsType = {
  // ! The one these settings were read for: the tab may be elsewhere when they are saved.
  address: string | null;
  children: ReactNode;
  initialPlan: PlanType;
  isPrivate: boolean;
  isRunning: boolean;
  tabId: number;
};

const PlanProvider = ({
  address,
  children,
  initialPlan,
  isPrivate,
  isRunning,
  tabId,
}: PlanProviderPropsType) => {
  const {
    engine,
  } = useApp();
  const {
    run,
  } = useReport();
  const [
    plan,
    setPlan,
  ] = useState(initialPlan);
  const [
    entries,
  ] = useState(() => new Set<EntryType>());
  const latest = useRef(initialPlan);
  // ! Receives the changes instead of the plan, to know what the entries under way would make of it.
  const preview = useRef<PlanType | null>(null);
  const hasDraft = useRef(false);
  const wasRunning = useRef(isRunning);
  const saving = useRef<Promise<unknown>>(Promise.resolve());

  const show = (next: PlanType): void => {
    latest.current = next;
    setPlan(next);
  };

  const save = async (next: PlanType): Promise<void> => {
    if (!await run('Saving the settings of the page', () => engine.savePlan(tabId, next, address))) {
      await run('Reading the settings of the page', async () => {
        show(await engine.readPlan(tabId));
      });
    }
  };

  const change = useHandler((update: (current: PlanType) => PlanType) => {
    if (preview.current) {
      preview.current = update(preview.current);

      return;
    }

    show(update(latest.current));
    saving.current = save(latest.current);
  });

  // ! The timer may end on another page than its own, which has its own settings: these are saved there from now on.
  // Without any there, the ones shown stay: the background is about to give them to that page.
  const readAgain = useHandler(async () => {
    const shown = latest.current;

    try {
      const own = await findPlan({
        address,
        isPrivate,
        tabId,
      });

      if (own && latest.current === shown) {
        show(own);
      }
    } catch (e: unknown) {
      logError('Reading the settings where the timer ended', e);
    }
  });

  const keepDraft = useHandler((draft: PlanType | null) => {
    if (draft === null && !hasDraft.current) {
      return;
    }

    hasDraft.current = draft !== null;
    draftPlanItem.setValue(draft && {
      address,
      plan: draft,
      tabId,
    }).catch((e: unknown) => {
      logError('Keeping the entry under way', e);
    });
  });

  const readDraft = useHandler(() => {
    preview.current = latest.current;

    for (const {
      apply,
    } of entries) {
      apply();
    }

    const next = preview.current;

    preview.current = null;
    keepDraft(next === latest.current ? null : next);
  });

  useEffect(() => {
    readDraft();
  }, [
    plan,
    readDraft,
  ]);

  useEffect(() => {
    if (wasRunning.current && !isRunning) {
      readAgain();
    }

    wasRunning.current = isRunning;
  }, [
    isRunning,
    readAgain,
  ]);

  useEffect(() => () => {
    keepDraft(null);
  }, [
    keepDraft,
  ]);

  const finish = useCallback(async () => {
    for (const {
      end,
    } of entries) {
      end();
    }

    change((shown) => shown);
    await saving.current;

    return latest.current;
  }, [
    change,
    entries,
  ]);

  const context = useMemo<PlanContextType>(() => ({
    change,
    finish,
    plan,
  }), [
    change,
    finish,
    plan,
  ]);
  const entriesContext = useMemo(() => ({
    entries,
    onType: readDraft,
  }), [
    entries,
    readDraft,
  ]);

  return (
    <EntriesContext value={entriesContext}>
      <PlanContext value={context}>{children}</PlanContext>
    </EntriesContext>
  );
};

export default PlanProvider;
