'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { copy, fill } from '@/lib/copy';
import { startOfDay } from '@/lib/format';
import { createLeads, firstName, matches, ME, ONLY, search, SORTS, VIEWS } from '@/lib/leads';
import type { Entry, Filter, Lead, LogEvent, Mode, Only, Owner, SortKey, Stage, View } from '@/lib/types';

/** Below this width the sidebar and details panel become drawers. */
const WIDE = 1280;
const isWide = () => window.innerWidth >= WIDE;

export type MenuItem = {
  label: string;
  icon?: React.ReactNode;
  checked?: boolean;
  hint?: string;
  /** Return true to leave focus where the action put it. */
  run?: () => boolean | void;
};
type MenuState = { anchor: HTMLElement; items: MenuItem[]; title?: string } | null;
type ToastState = { message: string; undo?: () => void } | null;

type State = {
  leads: Lead[];
  view: View;
  filter: Filter;
  leadId: string;
  sort: SortKey;
  only: Only[];
  query: string;
  searching: boolean;
  /** On phones the conversation covers the list. */
  reading: boolean;
  sidebar: boolean;
  details: boolean;
  mode: Mode;
  drafts: Record<string, string>;
  files: Record<string, string[]>;
};

const initialState = (): State => {
  const hash = window.location.hash.slice(1) as View;
  const leads = createLeads();
  return {
    leads,
    view: VIEWS.includes(hash) ? hash : 'people',
    filter: ['all'],
    leadId: leads[0].id,
    sort: 'recent',
    only: [],
    query: '',
    searching: false,
    reading: false,
    sidebar: isWide(),
    details: isWide(),
    mode: 'email',
    drafts: {},
    files: {},
  };
};

const visible = (s: State) =>
  s.leads.filter((l) => matches(l, s.filter) && s.only.every((o) => ONLY[o](l)) && search(l, s.query)).sort(SORTS[s.sort]);

const drawersClosed = () => (isWide() ? {} : { sidebar: false, details: false });

function useStore() {
  const [state, setState] = useState(initialState);
  const [menu, setMenu] = useState<MenuState>(null);
  const [toast, setToast] = useState<ToastState>(null);
  const [toastOpen, setToastOpen] = useState(false);
  const [dialog, setDialog] = useState<'search' | 'lead' | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const set = useCallback((patch: Partial<State> | ((s: State) => Partial<State>)) => {
    setState((s) => ({ ...s, ...(typeof patch === 'function' ? patch(s) : patch) }));
  }, []);

  const leads = useMemo(() => visible(state), [state]);
  const lead = state.leads.find((l) => l.id === state.leadId) ?? state.leads[0];

  useEffect(() => {
    window.history.replaceState(null, '', `#${state.view}`);
  }, [state.view]);

  useEffect(() => {
    const onHash = () => {
      const view = window.location.hash.slice(1) as View;
      if (VIEWS.includes(view)) set({ view, reading: false });
    };
    let wide = isWide();
    const onResize = () => {
      setMenu(null);
      if (wide !== isWide()) {
        wide = !wide;
        set({ sidebar: wide, details: wide });
      }
    };
    window.addEventListener('hashchange', onHash);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('resize', onResize);
    };
  }, [set]);

  const notify = (message: string, undo?: () => void) => {
    setToast({ message, undo });
    setToastOpen(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToastOpen(false), undo ? 6000 : 3200);
  };

  const patchLead = (id: string, patch: (l: Lead) => Partial<Lead>) =>
    set((s) => ({ leads: s.leads.map((l) => (l.id === id ? { ...l, ...patch(l) } : l)) }));

  const without = <T,>(list: T[], item: T) => list.filter((x) => x !== item);

  return {
    ...state,
    /** Leads that pass the current filters, sorted. */
    visible: leads,
    lead,
    set,
    menu,
    openMenu: (anchor: HTMLElement, items: MenuItem[], title?: string) =>
      setMenu((m) => (m?.anchor === anchor ? null : { anchor, items, title })),
    closeMenu: () => setMenu(null),
    toast,
    toastOpen,
    notify,
    undo: () => {
      toast?.undo?.();
      setToastOpen(false);
    },
    dialog,
    setDialog,

    go: (view: View) => set({ view, reading: false, ...drawersClosed() }),
    openLead: (id: string) =>
      set((s) => {
        const hidden = !visible(s).some((l) => l.id === id);
        return {
          leads: s.leads.map((l) => (l.id === id ? { ...l, unread: false } : l)),
          leadId: id,
          view: 'people',
          reading: true,
          ...(hidden && { filter: ['all'], only: [], query: '' }),
          ...drawersClosed(),
        };
      }),
    applyFilter: (filter: Filter) =>
      set((s) => {
        const next = visible({ ...s, filter, query: '' });
        const keep = !next.length || next.some((l) => l.id === s.leadId);
        return { filter, query: '', reading: false, leadId: keep ? s.leadId : next[0].id, ...(!isWide() && { sidebar: false }) };
      }),
    clearFilters: () => set({ filter: ['all'], only: [], query: '', searching: false }),
    toggleSidebar: () => set((s) => ({ sidebar: !s.sidebar, ...(!isWide() && { details: false }) })),
    toggleDetails: () => set((s) => ({ details: !s.details, ...(!isWide() && { sidebar: false }) })),
    closeDrawers: () => set(drawersClosed()),

    moveLead: (id: string, to: Stage) => {
      const l = state.leads.find((x) => x.id === id);
      if (!l || l.stage === to) return;
      const from = l.stage;
      const event: LogEvent = { kind: 'moved', by: ME, from, to, at: Date.now() };
      patchLead(id, (x) => ({ stage: to, events: [...x.events, event] }));
      notify(fill(copy.toasts.moved, { first: firstName(l.name), stage: copy.stages[to] }), () =>
        patchLead(id, (x) => ({ stage: from, events: without(x.events, event) })),
      );
    },
    assignLead: (to: Owner) => {
      if (lead.owner === to) return;
      const { id, owner } = lead;
      const event: LogEvent = { kind: 'assigned', by: ME, to, at: Date.now() };
      patchLead(id, (x) => ({ owner: to, events: [...x.events, event] }));
      notify(fill(copy.toasts.assigned, { name: copy.team[to] }), () =>
        patchLead(id, (x) => ({ owner, events: without(x.events, event) })),
      );
    },
    markUnread: () => {
      patchLead(lead.id, () => ({ unread: true }));
      notify(copy.toasts.unread);
    },
    removeLead: () => {
      const { leads: before, leadId } = state;
      if (before.length < 2) return;
      const rest = before.filter((l) => l.id !== lead.id);
      const next = leads.find((l) => l.id !== lead.id) ?? rest[0];
      set({ leads: rest, leadId: next.id, reading: false });
      notify(fill(copy.toasts.removed, { name: lead.name }), () => set((s) => ({ leads: [...s.leads, lead], leadId })));
    },
    addLead: (l: Lead) => {
      set((s) => ({
        leads: [...s.leads, l],
        leadId: l.id,
        view: 'people',
        reading: true,
        filter: ['all'],
        only: [],
        query: '',
        ...drawersClosed(),
      }));
      notify(fill(copy.toasts.added, { name: l.name }));
    },
    toggleTask: (leadId: string, taskId: string) => {
      const task = state.leads.find((l) => l.id === leadId)?.tasks.find((t) => t.id === taskId);
      if (!task) return;
      const mark = (done: boolean) =>
        patchLead(leadId, (l) => ({ tasks: l.tasks.map((t) => (t.id === taskId ? { ...t, done } : t)) }));
      mark(!task.done);
      if (!task.done) notify(fill(copy.toasts.done, { task: task.text }), () => mark(false));
    },
    addTask: (text: string) =>
      patchLead(lead.id, (l) => ({
        tasks: [...l.tasks, { id: `${l.id}-${Date.now()}`, text, due: startOfDay(1), done: false }],
      })),
    post: () => {
      const { id } = lead;
      const text = (state.drafts[id] ?? '').trim();
      const files = state.files[id] ?? [];
      if (!text && !files.length) return;
      const type = ({ email: 'email_out', note: 'note', call: 'call' } as const)[state.mode];
      const entry: Entry = { type, by: ME, at: Date.now(), text, files };
      const write = (draft: string, attached: string[]) =>
        set((s) => ({ drafts: { ...s.drafts, [id]: draft }, files: { ...s.files, [id]: attached } }));
      patchLead(id, (l) => ({ entries: [...l.entries, entry] }));
      write('', []);
      notify(copy.toasts[state.mode], () => {
        patchLead(id, (l) => ({ entries: without(l.entries, entry) }));
        write(text, files);
      });
    },
    copyText: (value: string) => {
      navigator.clipboard.writeText(value).then(
        () => notify(fill(copy.toasts.copied, { value })),
        () => notify(copy.toasts.copyBlocked),
      );
    },
  };
}

export type Store = ReturnType<typeof useStore>;
const Context = createContext<Store | null>(null);

export const CrmProvider = ({ children }: { children: React.ReactNode }) => (
  <Context.Provider value={useStore()}>{children}</Context.Provider>
);

export const useCrm = () => {
  const store = useContext(Context);
  if (!store) throw new Error('useCrm must be used inside CrmProvider');
  return store;
};
