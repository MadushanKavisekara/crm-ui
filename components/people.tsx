'use client';

import { useEffect, useRef, useState } from 'react';
import { copy, fill } from '@/lib/copy';
import { clock, dayName, dayOffset, dueLabel, money, shortDate } from '@/lib/format';
import { firstName, isDue, openTasks, OWNERS, STAGES, TEAM_FACES, TRACK } from '@/lib/leads';
import type { IconName } from '@/lib/icon-paths';
import type { Entry, EntryType, Lead, LogEvent, Mode, Owner, Stage, Task } from '@/lib/types';
import { Avatar, Icon, SourceIcon, StageIcon } from './icons';
import { FilterButton, FilterTitle, SidebarToggle, SortButton } from './shell';
import { useCrm } from './store';

export function useStageMenu() {
  const { openMenu, moveLead } = useCrm();
  return (anchor: HTMLElement, lead: Lead) =>
    openMenu(
      anchor,
      STAGES.map((s) => ({
        label: copy.stages[s],
        icon: <StageIcon stage={s} />,
        checked: lead.stage === s,
        run: () => moveLead(lead.id, s),
      })),
      copy.tooltips.move,
    );
}

export function Tick({ lead, task }: { lead: Lead; task: Task }) {
  const { toggleTask } = useCrm();
  return (
    <button
      className="tick"
      role="checkbox"
      aria-checked={task.done}
      aria-label={task.text}
      onClick={() => toggleTask(lead.id, task.id)}
    >
      <Icon name="check" />
    </button>
  );
}

export function LeadList() {
  const { visible, leadId, query, searching, set, openLead, clearFilters } = useCrm();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searching) input.current?.focus();
  }, [searching]);

  useEffect(() => {
    document.querySelector('.row[aria-current]')?.scrollIntoView({ block: 'nearest' });
  }, [leadId]);

  const toggleSearch = () => set({ searching: !searching, query: '' });

  return (
    <section id="list" aria-label="Leads">
      <div className="hd">
        <SidebarToggle />
        <FilterTitle />
        <div className="tools">
          <button
            className="ib"
            onClick={toggleSearch}
            title={copy.shortcuts.listSearch}
            aria-label={copy.shortcuts.listSearch}
            aria-pressed={searching}
          >
            <Icon name="find" />
          </button>
          <SortButton />
          <FilterButton />
        </div>
      </div>
      {searching && (
        <div className="searchbar">
          <Icon name="find" size={16} />
          <input
            ref={input}
            id="list-search"
            type="search"
            value={query}
            onChange={(e) => set({ query: e.target.value })}
            onKeyDown={(e) => e.key === 'Escape' && toggleSearch()}
            placeholder={copy.search.list}
            aria-label={copy.shortcuts.listSearch}
            autoComplete="off"
          />
        </div>
      )}
      <div className="rows scroll">
        {visible.map((l) => (
          <button
            key={l.id}
            className={l.unread ? 'row new' : 'row'}
            data-lead={l.id}
            aria-current={l.id === leadId ? 'true' : undefined}
            onClick={() => openLead(l.id)}
          >
            <Avatar face={l.face} dot={isDue(l)} />
            <span>
              <span className="who cut">{l.name}</span>
              <span className="pre cut">{l.company}</span>
            </span>
            <span className="end">
              <StageIcon stage={l.stage} size={16} />
              <span className="num">{money(l.value)}</span>
            </span>
            <span className="sr">
              {copy.stages[l.stage]}
              {l.unread && ', unread'}
              {isDue(l) && ', task due'}
            </span>
          </button>
        ))}
        {!visible.length && (
          <div className="none">
            <p>{copy.empty.list}</p>
            <button className="btn" onClick={clearFilters}>
              {copy.empty.listAction}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

const Person = ({ owner }: { owner: Owner }) => (
  <>
    <Avatar face={TEAM_FACES[owner]} round />
    <b>{firstName(copy.team[owner])}</b>
  </>
);

const StageTag = ({ stage }: { stage: Stage }) => (
  <span className="st">
    <StageIcon stage={stage} size={15} />
    {copy.stages[stage]}
  </span>
);

function EventLine({ lead, event }: { lead: Lead; event: LogEvent }) {
  const [before, middle] = copy.events.moved.split(/\{from\}|\{to\}/);
  return (
    <div className="ev">
      {event.kind === 'created' && (
        <>
          <Avatar face={lead.face} />
          <b>{firstName(lead.name)}</b> {copy.events.created}
          <span className="st">
            <SourceIcon source={lead.source} />
            {copy.sources[lead.source]}
          </span>
        </>
      )}
      {event.kind === 'assigned' &&
        (event.by === event.to ? (
          <>
            <Person owner={event.by} /> {copy.events.tookOn}
          </>
        ) : (
          <>
            <Person owner={event.by} /> {copy.events.assigned} <Person owner={event.to} />
          </>
        ))}
      {event.kind === 'moved' && (
        <>
          <Person owner={event.by} /> {before} <StageTag stage={event.from} /> {middle} <StageTag stage={event.to} />
        </>
      )}
      <time>{dayOffset(event.at) === 0 ? clock(event.at) : shortDate(event.at)}</time>
    </div>
  );
}

const ENTRY_ICONS: Record<EntryType, IconName> = { email_in: 'mail', email_out: 'mail', note: 'note', call: 'phone' };

function EntryCard({ lead, entry }: { lead: Lead; entry: Entry }) {
  const by = entry.type === 'email_in' ? null : (entry.by ?? lead.owner);
  const fresh = !!entry.by && Date.now() - entry.at < 1000;
  return (
    <div className={fresh ? 'en fresh' : 'en'}>
      <Avatar face={by ? TEAM_FACES[by] : lead.face} round={!!by} />
      <div>
        <p className="by">
          <b>{firstName(by ? copy.team[by] : lead.name)}</b>
          <span>
            <Icon name={ENTRY_ICONS[entry.type]} size={14} />
            {copy.entry[entry.type]}
          </span>
          <time className="num">{clock(entry.at)}</time>
        </p>
        <div className={entry.type === 'note' ? 'bub n' : 'bub'}>
          {entry.text}
          {entry.files?.map((f) => (
            <div key={f} className="file">
              <Icon name="clip" />
              <span className="cut">{f}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function DealSummary({ lead }: { lead: Lead }) {
  const { moveLead } = useCrm();
  const reached = TRACK.indexOf(lead.stage);
  const next = openTasks(lead)[0];
  return (
    <div id="ds">
      <div className="deal">
        <div className="dl">
          <h3 className="cut">{lead.deal}</h3>
          <strong className="num">{money(lead.value)}</strong>
        </div>
        <div
          className="track"
          role="group"
          aria-label={copy.tooltips.move}
          style={{ '--c': `var(--s-${lead.stage})` } as React.CSSProperties}
        >
          {TRACK.map((s, i) => (
            <button
              key={s}
              className={`${i <= reached ? 'f' : ''} ${i === reached ? 'c' : ''}`}
              data-stage={s}
              aria-pressed={i === reached}
              onClick={() => moveLead(lead.id, s)}
            >
              <span className="cut">{copy.stages[s]}</span>
            </button>
          ))}
        </div>
        {next && (
          <p className="nx">
            <Tick lead={lead} task={next} />
            <span className="cut">{next.text}</span>
            <small className={dayOffset(next.due) < 0 ? 'late' : ''}>{dueLabel(next.due)}</small>
          </p>
        )}
      </div>
    </div>
  );
}

const MODES: Mode[] = ['email', 'note', 'call'];

function Composer({ lead }: { lead: Lead }) {
  const { mode, drafts, files, set, openMenu, post } = useCrm();
  const text = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const draft = drafts[lead.id] ?? '';
  const attached = files[lead.id] ?? [];
  const first = firstName(lead.name);
  const send = mode === 'email' ? 'Send' : 'Save';

  const write = (value: string) => set((s) => ({ drafts: { ...s.drafts, [lead.id]: value } }));
  const attach = (list: string[]) => set((s) => ({ files: { ...s.files, [lead.id]: list } }));
  const submit = () => {
    post();
    text.current?.focus();
  };

  const replies = copy.savedReplies.map((r) => ({
    label: r.label,
    run: () => {
      write((draft ? `${draft}\n` : '') + fill(r.text, { first }));
      text.current?.focus();
      return true;
    },
  }));

  return (
    <form
      className="comp"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <textarea
        ref={text}
        id="composer"
        rows={1}
        value={draft}
        onChange={(e) => write(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            submit();
          }
        }}
        placeholder={fill(copy.composer[`${mode}Placeholder`], { first })}
        aria-label={copy.composer[mode]}
      />
      {attached.length > 0 && (
        <div className="chips">
          {attached.map((f, i) => (
            <span key={f + i} className="file">
              <Icon name="clip" />
              <span className="cut">{f}</span>
              <button type="button" aria-label={`Remove ${f}`} onClick={() => attach(attached.filter((_, n) => n !== i))}>
                ×
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="bar">
        <button
          type="button"
          className="ib"
          onClick={() => picker.current?.click()}
          title={copy.tooltips.attach}
          aria-label={copy.tooltips.attach}
        >
          <Icon name="clip" />
        </button>
        <button
          type="button"
          className="ib"
          data-replies
          onClick={(e) => openMenu(e.currentTarget, replies, copy.tooltips.replies)}
          title={copy.tooltips.replies}
          aria-label={copy.tooltips.replies}
        >
          <Icon name="snip" />
        </button>
        <div className="seg" role="group" aria-label="Type">
          {MODES.map((m) => (
            <button key={m} type="button" data-mode={m} aria-pressed={mode === m} onClick={() => set({ mode: m })}>
              {copy.composer[m]}
            </button>
          ))}
        </div>
        <button className="send" disabled={!draft.trim() && !attached.length} title={`${send}, ⌘ Enter`} aria-label={send}>
          <Icon name="up" size={17} />
        </button>
      </div>
      <input
        ref={picker}
        type="file"
        multiple
        hidden
        onChange={(e) => {
          attach([...attached, ...Array.from(e.target.files ?? [], (f) => f.name)]);
          e.target.value = '';
        }}
      />
    </form>
  );
}

export function Conversation() {
  const { lead, details, reading, set, toggleDetails } = useCrm();
  const openStages = useStageMenu();
  const feed = useRef<HTMLDivElement>(null);
  const items = lead.events.length + lead.entries.length;

  useEffect(() => {
    if (feed.current) feed.current.scrollTop = feed.current.scrollHeight;
  }, [lead.id, items, reading]);

  const start = lead.entries[0]?.at ?? Infinity;
  const opening = lead.events.filter((e) => e.at < start);
  const timeline = [...lead.events.filter((e) => e.at >= start), ...lead.entries].sort((a, b) => a.at - b.at);

  return (
    <section id="talk" aria-label="Conversation">
      <div className="hd">
        <button
          className="ib only-s"
          style={{ marginLeft: -8 }}
          onClick={() => set({ reading: false })}
          aria-label="Back to list"
        >
          <Icon name="back" />
        </button>
        <h2 className="cut">{lead.name}</h2>
        <button
          className="stagebtn"
          onClick={(e) => openStages(e.currentTarget, lead)}
          aria-haspopup="menu"
          aria-label={`${copy.columns.stage}: ${copy.stages[lead.stage]}`}
        >
          <StageIcon stage={lead.stage} size={16} />
          <span className="stage-l">{copy.stages[lead.stage]}</span>
          <Icon name="chev" className="chev" />
        </button>
        <button
          className="ib"
          onClick={toggleDetails}
          title={copy.tooltips.details}
          aria-label={copy.tooltips.details}
          aria-pressed={details}
        >
          <Icon name="info" />
        </button>
      </div>
      <DealSummary lead={lead} />
      <div ref={feed} className="feed scroll">
        <div>
          <p className="act">{copy.sections.activity}</p>
          {opening.map((e) => (
            <EventLine key={e.at + e.kind} lead={lead} event={e} />
          ))}
          {timeline.map((item, i) => (
            <div key={`${item.at}-${i}`}>
              {(i === 0 || dayOffset(item.at) !== dayOffset(timeline[i - 1].at)) && <div className="day">{dayName(item.at)}</div>}
              {'kind' in item ? <EventLine lead={lead} event={item} /> : <EntryCard lead={lead} entry={item} />}
            </div>
          ))}
        </div>
      </div>
      <Composer key={lead.id} lead={lead} />
    </section>
  );
}

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <dt>{label}</dt>
    <dd>{children}</dd>
  </div>
);

export function Details() {
  const { lead, leads, set, openMenu, openLead, assignLead, addTask, copyText, markUnread, removeLead } = useCrm();
  const [step, setStep] = useState('');
  const stepInput = useRef<HTMLInputElement>(null);
  const colleagues = leads.filter((l) => l.company === lead.company && l.id !== lead.id);

  const compose = (mode: Mode) => {
    set({ mode, reading: true, ...(window.innerWidth < 1280 && { details: false }) });
    document.getElementById('composer')?.focus();
  };
  const contact = (value: string | null) =>
    value ? (
      <button onClick={() => copyText(value)} title={value}>
        <span className="cut num">{value}</span>
      </button>
    ) : (
      <span>{copy.fields.notAdded}</span>
    );

  return (
    <aside id="facts" aria-label={copy.sections.details}>
      <div className="hd">
        <h2>{copy.sections.details}</h2>
        <button
          className="ib"
          aria-label="More"
          title="More"
          onClick={(e) =>
            openMenu(e.currentTarget, [
              { label: copy.more.unread, icon: <Icon name="mail" />, run: markUnread },
              ...(lead.email
                ? [{ label: copy.more.copyEmail, icon: <Icon name="clip" />, run: () => copyText(lead.email!) }]
                : []),
              { label: copy.more.remove, icon: <Icon name="user" />, run: removeLead },
            ])
          }
        >
          <Icon name="more" />
        </button>
      </div>
      <div className="fx scroll">
        <div className="id">
          <Avatar face={lead.face} />
          <div>
            <h3>{lead.name}</h3>
            <p>
              {lead.role && `${lead.role}, `}
              {lead.company}
            </p>
          </div>
        </div>
        <div className="quick">
          <button className="btn" onClick={() => compose('email')}>
            <Icon name="mail" />
            {copy.quick.email}
          </button>
          <button className="btn" onClick={() => compose('call')}>
            <Icon name="phone" />
            {copy.quick.call}
          </button>
          <button className="btn" onClick={() => stepInput.current?.focus()}>
            <Icon name="tasks" />
            {copy.quick.task}
          </button>
        </div>
        <dl className="kv" style={{ margin: 0 }}>
          <Field label={copy.fields.owner}>
            <button
              data-owner
              aria-haspopup="menu"
              onClick={(e) =>
                openMenu(
                  e.currentTarget,
                  OWNERS.map((o) => ({
                    label: copy.team[o],
                    icon: <Avatar face={TEAM_FACES[o]} round />,
                    checked: lead.owner === o,
                    run: () => assignLead(o),
                  })),
                )
              }
            >
              <Avatar face={TEAM_FACES[lead.owner]} round />
              {copy.team[lead.owner]}
            </button>
          </Field>
          <Field label={copy.fields.closes}>
            <span>{lead.closes ? shortDate(lead.closes) : copy.fields.noDate}</span>
          </Field>
          <Field label={copy.fields.source}>
            <span>
              <SourceIcon source={lead.source} />
              {copy.sources[lead.source]}
            </span>
          </Field>
          <Field label={copy.fields.email}>{contact(lead.email)}</Field>
          <Field label={copy.fields.phone}>{contact(lead.phone)}</Field>
        </dl>
        <div className="kv">
          <p className="sub">{copy.sections.nextSteps}</p>
          {[...openTasks(lead), ...lead.tasks.filter((t) => t.done)].map((t) => (
            <article key={t.id} className={t.done ? 'todo done' : 'todo'}>
              <Tick lead={lead} task={t} />
              <section>
                <p>{t.text}</p>
                {!t.done && <small className={dayOffset(t.due) < 0 ? 'late' : ''}>{dueLabel(t.due)}</small>}
              </section>
            </article>
          ))}
          <form
            className="add"
            onSubmit={(e) => {
              e.preventDefault();
              if (step.trim()) addTask(step.trim());
              setStep('');
            }}
          >
            <Icon name="plus" />
            <input
              ref={stepInput}
              id="next-step"
              value={step}
              onChange={(e) => setStep(e.target.value)}
              placeholder={copy.fields.addStep}
              aria-label={copy.fields.addStep}
              autoComplete="off"
            />
          </form>
        </div>
        {colleagues.length > 0 && (
          <div className="kv">
            <p className="sub">{fill(copy.sections.alsoAt, { company: lead.company })}</p>
            {colleagues.map((c) => (
              <button key={c.id} className="also" onClick={() => openLead(c.id)}>
                <Avatar face={c.face} />
                <span className="lines">
                  <span className="cut">{c.name}</span>
                  <small className="act cut">{c.deal}</small>
                </span>
                <StageIcon stage={c.stage} />
              </button>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
