import type { Face } from './portrait';

export type Stage = 'new' | 'contact' | 'proposal' | 'nego' | 'won' | 'lost';
export type Source = 'email' | 'phone' | 'web' | 'ref' | 'li' | 'show';
export type Owner = 'ines' | 'theo' | 'priya' | 'sol';
export type EntryType = 'email_in' | 'email_out' | 'note' | 'call';
export type View = 'people' | 'deals' | 'companies' | 'tasks';
export type Mode = 'email' | 'note' | 'call';
export type SortKey = 'recent' | 'value' | 'name';
export type Only = 'unread' | 'due' | 'big';
export type Filter = ['all'] | ['mine'] | ['stage', Stage] | ['source', Source] | ['owner', Owner];

export type Entry = { type: EntryType; by?: Owner; at: number; text: string; files?: string[] };
export type LogEvent =
  | { kind: 'created'; at: number }
  | { kind: 'assigned'; by: Owner; to: Owner; at: number }
  | { kind: 'moved'; by: Owner; from: Stage; to: Stage; at: number };
export type Task = { id: string; text: string; due: number; done: boolean };

export type Lead = {
  id: string;
  name: string;
  company: string;
  role: string;
  stage: Stage;
  value: number;
  source: Source;
  owner: Owner;
  unread: boolean;
  deal: string;
  closes: number | null;
  phone: string | null;
  email: string | null;
  face: Face;
  events: LogEvent[];
  entries: Entry[];
  tasks: Task[];
};
