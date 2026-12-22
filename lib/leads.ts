import raw from '@/content/leads.json';
import { copy } from './copy';
import { dayOffset, startOfDay } from './format';
import type { Face } from './portrait';
import type { EntryType, Filter, Lead, Only, Owner, SortKey, Source, Stage, View } from './types';

export const ME: Owner = 'ines';
export const STAGES = Object.keys(copy.stages) as Stage[];
export const TRACK: Stage[] = STAGES.filter((s) => s !== 'lost');
export const SOURCES = Object.keys(copy.sources) as Source[];
export const OWNERS = Object.keys(copy.team) as Owner[];
export const VIEWS = Object.keys(copy.views) as View[];

export const TEAM_FACES: Record<Owner, Face> = {
  ines: { c: '#5b9cf5', s: '#1d2b4f', h: 'bun' },
  theo: { c: '#f7c948', s: '#e2574c', h: 'cap', a: '#2f7d5b' },
  priya: { c: '#ff9d8a', s: '#fff', h: 'long' },
  sol: { c: '#9bd3ae', s: '#f2761d', h: 'curl', g: 1 },
};

const FACES: Record<string, Face> = {
  mara: { c: '#dba3a1', s: '#fbbf24', h: 'curl', g: 1, m: 1, t: 3 },
  jonah: { c: '#4d90f0', s: '#ff6a4d', h: 'bald', b: 1, t: -3 },
  lucia: { c: '#f7b4b0', s: '#f6b73c', h: 'bob', t: -4 },
  gray: { c: '#f3bd62', s: '#e03b36', h: 'bald', b: 2, g: 1, t: 3 },
  hana: { c: '#cdbcf6', s: '#1f1f1f', h: 'long', m: 1 },
  lazar: { c: '#ff5f1f', s: '#f4c27a', h: 'side', t: -3 },
  tudor: { c: '#1782f5', s: '#a9cf86', h: 'short', g: 1, t: 2 },
  pia: { c: '#ee4b57', s: '#f7c679', h: 'scarf', a: '#2c4a7c' },
  alec: { c: '#f5b84f', s: '#1d1d1d', h: 'side', b: 1, g: 1, a: '#6b6b6b', t: 4 },
  carl: { c: '#a3cf83', s: '#161616', h: 'cap', a: '#e9e4da', t: -3 },
  nico: { c: '#d9c6fb', s: '#1b1b1b', h: 'short', b: 1 },
  wren: { c: '#7fd0c6', s: '#ffd45e', h: 'bun', m: 1, t: 4 },
  oskar: { c: '#b9c4cf', s: '#4b7bec', h: 'short', a: '#c98b2b', b: 1 },
  dee: { c: '#f6d04d', s: '#6a5cf0', h: 'bob', a: '#b5432e', g: 1, t: -3 },
};

const pick = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];

const randomFace = (): Face => ({
  c: pick(['#7fd0c6', '#f6d04d', '#f7b4b0', '#cdbcf6', '#4d90f0']),
  s: pick(['#1b1b1b', '#ff6a4d', '#fbbf24', '#a9cf86']),
  h: pick(['short', 'side', 'curl', 'bun', 'bob', 'long'] as const),
  g: pick([0, 1] as const),
});

type RawLead = {
  id: string;
  name: string;
  company: string;
  role: string;
  stage: string;
  value: number;
  source: string;
  owner: string;
  unread: boolean;
  deal: string;
  closesInDays: number | null;
  messages: { type: string; when: string | number; text: string }[];
  tasks: { text: string; dueInDays: number; done: boolean }[];
};

/** Sample data stores times as "days ago HH:MM" or minutes ago, so the workspace always looks current. */
const toTime = (when: string | number) => {
  if (typeof when === 'number') return Date.now() - when * 60_000;
  const [days, hours, minutes] = when.split(/[ :]/).map(Number);
  return startOfDay(-days) + (hours * 60 + minutes) * 60_000;
};

export const createLeads = (): Lead[] =>
  (raw as RawLead[]).map((r, i) => {
    const entries = r.messages.map((m) => ({ type: m.type as EntryType, at: toTime(m.when), text: m.text }));
    const first = entries[0].at;
    const owner = r.owner as Owner;
    const stage = r.stage as Stage;
    const domain = r.company
      .toLowerCase()
      .normalize('NFD')
      .replace(/[^a-z]/g, '');
    return {
      id: r.id,
      name: r.name,
      company: r.company,
      role: r.role,
      stage,
      value: r.value,
      source: r.source as Source,
      owner,
      unread: r.unread,
      deal: r.deal,
      closes: r.closesInDays == null ? null : startOfDay(r.closesInDays),
      phone: `(503) 555-01${String(12 + i * 6).padStart(2, '0')}`,
      email: `${r.id}@${domain}.example`,
      face: FACES[r.id],
      events: [
        { kind: 'created', at: first - 9 * 60_000 },
        { kind: 'assigned', by: 'theo', to: owner, at: first - 5 * 60_000 },
        ...(stage === 'new'
          ? []
          : [{ kind: 'moved' as const, by: owner, from: 'new' as const, to: stage, at: first - 2 * 60_000 }]),
      ],
      entries,
      tasks: r.tasks.map((t, n) => ({ id: `${r.id}-${n}`, text: t.text, due: startOfDay(t.dueInDays), done: t.done })),
    };
  });

export const newLead = (fields: Pick<Lead, 'name' | 'company' | 'deal' | 'value' | 'stage' | 'source' | 'owner'>): Lead => {
  const at = Date.now();
  return {
    ...fields,
    id: `lead-${at.toString(36)}`,
    role: '',
    unread: false,
    closes: null,
    phone: null,
    email: null,
    face: randomFace(),
    events: [
      { kind: 'created', at: at - 1 },
      { kind: 'assigned', by: ME, to: fields.owner, at },
    ],
    entries: [],
    tasks: [],
  };
};

export const firstName = (name: string) => name.split(' ')[0];
export const isOpen = (l: Lead) => l.stage !== 'won' && l.stage !== 'lost';
export const lastActivity = (l: Lead) => Math.max(l.entries.at(-1)?.at ?? 0, ...l.events.map((e) => e.at));
export const openTasks = (l: Lead) => l.tasks.filter((t) => !t.done).sort((a, b) => a.due - b.due);
export const isDue = (l: Lead) => openTasks(l).some((t) => dayOffset(t.due) <= 0);
export const total = (leads: Lead[]) => leads.reduce((sum, l) => sum + l.value, 0);

export const matches = (l: Lead, [kind, value]: Filter) => {
  if (kind === 'all') return true;
  if (kind === 'mine') return l.owner === ME;
  return l[kind] === value;
};

export const ONLY: Record<Only, (l: Lead) => boolean> = {
  unread: (l) => l.unread,
  due: isDue,
  big: (l) => l.value >= 10_000,
};

export const SORTS: Record<SortKey, (a: Lead, b: Lead) => number> = {
  recent: (a, b) => lastActivity(b) - lastActivity(a),
  value: (a, b) => b.value - a.value,
  name: (a, b) => a.name.localeCompare(b.name),
};

export const search = (l: Lead, query: string) =>
  `${l.name} ${l.company} ${l.deal}`.toLowerCase().includes(query.trim().toLowerCase());

export const filterName = (view: View, [kind, value]: Filter) => {
  if (kind === 'all') return copy.all[view];
  if (kind === 'mine') return copy.mine[view];
  if (kind === 'stage') return copy.stages[value as Stage];
  if (kind === 'source') return copy.sources[value as Source];
  return copy.team[value as Owner];
};
