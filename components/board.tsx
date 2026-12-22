'use client';

import { useEffect, useRef } from 'react';
import { copy } from '@/lib/copy';
import { ago, dayOffset, dueLabel, money, shortMoney } from '@/lib/format';
import { isOpen, lastActivity, openTasks, STAGES, TEAM_FACES, total } from '@/lib/leads';
import type { Lead, Stage, Task } from '@/lib/types';
import { Avatar, Icon, StageIcon } from './icons';
import { Tick, useStageMenu } from './people';
import { FilterButton, FilterTitle, SidebarToggle, SortButton } from './shell';
import { useCrm } from './store';

const DRAG_START = 5;
const EDGE = 50;

/** Drags cards with a mouse or pen. Touch and keyboard use the menu on each card. */
function useCardDrag(onDrop: (id: string, stage: Stage) => void) {
  const drop = useRef(onDrop);
  const justDragged = useRef(false);

  useEffect(() => {
    drop.current = onDrop;
  });

  const start = (e: React.PointerEvent<HTMLElement>, id: string) => {
    justDragged.current = false;
    if (e.button || e.pointerType === 'touch' || (e.target as Element).closest('.ib')) return;
    const card = e.currentTarget;
    const box = card.getBoundingClientRect();
    const from = { x: e.clientX, y: e.clientY };
    const grip = { x: from.x - box.left, y: from.y - box.top };
    let ghost: HTMLElement | null = null;
    let over: HTMLElement | null = null;

    const move = (ev: PointerEvent) => {
      if (!ghost) {
        if (Math.hypot(ev.clientX - from.x, ev.clientY - from.y) < DRAG_START) return;
        ghost = card.cloneNode(true) as HTMLElement;
        ghost.classList.add('ghost');
        Object.assign(ghost.style, { width: `${box.width}px`, left: '0', top: '0' });
        document.body.append(ghost);
        card.classList.add('gone');
      }
      ghost.style.transform = `translate(${ev.clientX - grip.x}px, ${ev.clientY - grip.y}px)`;
      const column = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>('.col') ?? null;
      if (column !== over) {
        over?.classList.remove('over');
        column?.classList.add('over');
        over = column;
      }
      const board = card.closest('.board');
      if (!board) return;
      const edges = board.getBoundingClientRect();
      if (ev.clientX > edges.right - EDGE) board.scrollLeft += 14;
      if (ev.clientX < edges.left + EDGE) board.scrollLeft -= 14;
    };
    const end = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      if (!ghost) return;
      ghost.remove();
      card.classList.remove('gone');
      over?.classList.remove('over');
      justDragged.current = true;
      setTimeout(() => (justDragged.current = false));
      if (ev.type === 'pointerup' && over) drop.current(id, over.dataset.stage as Stage);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  };

  return { start, justDragged };
}

function Board({ leads }: { leads: Lead[] }) {
  const { filter, moveLead, openLead } = useCrm();
  const openStages = useStageMenu();
  const { start, justDragged } = useCardDrag(moveLead);

  return (
    <div className="board scroll">
      {STAGES.map((stage) => {
        const cards = leads.filter((l) => l.stage === stage);
        const filteredOut = filter[0] === 'stage' && filter[1] !== stage;
        return (
          <section key={stage} className="col" data-stage={stage} aria-label={copy.stages[stage]}>
            <header>
              <StageIcon stage={stage} />
              <b>{copy.stages[stage]}</b>
              <span className="num">{cards.length}</span>
              <span className="num">{shortMoney(total(cards))}</span>
            </header>
            <div className="scroll">
              {cards.map((l) => {
                const next = openTasks(l)[0];
                return (
                  <article key={l.id} className="card" data-lead={l.id} onPointerDown={(e) => start(e, l.id)}>
                    <button
                      className="open"
                      aria-label={`Open ${l.name}`}
                      onClick={() => !justDragged.current && openLead(l.id)}
                    />
                    <button
                      className="ib"
                      title={copy.tooltips.move}
                      aria-label={`${copy.tooltips.move}: ${l.name}`}
                      onClick={(e) => openStages(e.currentTarget, l)}
                    >
                      <Icon name="more" />
                    </button>
                    <h3>{l.deal}</h3>
                    <p>
                      <Avatar face={l.face} />
                      <span className="cut">
                        {l.name}, {l.company}
                      </span>
                    </p>
                    <footer>
                      <strong className="num">{money(l.value)}</strong>
                      {next && stage !== 'lost' && (
                        <span className={dayOffset(next.due) < 0 ? 'late' : ''} title={next.text}>
                          {dueLabel(next.due)}
                        </span>
                      )}
                      <Avatar face={TEAM_FACES[l.owner]} round />
                    </footer>
                  </article>
                );
              })}
              {!cards.length && <p className="vacant">{filteredOut ? copy.empty.columnFiltered : copy.empty.column}</p>}
            </div>
          </section>
        );
      })}
    </div>
  );
}

const TILES = ['#e2574c', '#1782f5', '#12a06b', '#f2761d', '#6a5cf0', '#59626e', '#c23a98', '#0f7f8c'];

function Companies({ leads }: { leads: Lead[] }) {
  const { leads: all, openLead } = useCrm();
  const names = [...new Set(all.map((l) => l.company))];
  const groups = new Map<string, Lead[]>();
  for (const l of leads) groups.set(l.company, [...(groups.get(l.company) ?? []), l]);

  return (
    <div className="scroll" style={{ flex: 1 }}>
      <table>
        <thead>
          <tr>
            <th>{copy.columns.company}</th>
            <th className="c-ppl">{copy.columns.people}</th>
            <th>{copy.columns.stage}</th>
            <th className="r">{copy.columns.value}</th>
            <th className="r c-last">{copy.columns.last}</th>
            <th className="c-own">{copy.columns.owner}</th>
          </tr>
        </thead>
        <tbody>
          {[...groups].map(([name, people]) => {
            const [main] = people;
            return (
              <tr key={name} onClick={() => openLead(main.id)}>
                <td>
                  <div className="in">
                    <span className="mono" style={{ background: TILES[(names.indexOf(name) * 3) % TILES.length] }}>
                      {name[0]}
                    </span>
                    <button className="cut">
                      <b className="cut">{name}</b>
                      <small className="cut">{main.deal}</small>
                    </button>
                  </div>
                </td>
                <td className="c-ppl">
                  <span className="stack" title={people.map((p) => p.name).join(', ')}>
                    {people.map((p) => (
                      <Avatar key={p.id} face={p.face} />
                    ))}
                  </span>
                </td>
                <td>
                  <div className="in" style={{ gap: 7 }}>
                    <StageIcon stage={main.stage} />
                    <span className="stage-l">{copy.stages[main.stage]}</span>
                  </div>
                </td>
                <td className="r num">{money(total(people))}</td>
                <td className="r num c-last">{ago(Math.max(...people.map(lastActivity)))}</td>
                <td className="c-own">
                  <div className="in" style={{ gap: 8 }}>
                    <Avatar face={TEAM_FACES[main.owner]} round />
                    {copy.team[main.owner]}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

const GROUPS: [keyof typeof copy.taskGroups, (t: Task) => boolean][] = [
  ['late', (t) => !t.done && dayOffset(t.due) < 0],
  ['today', (t) => !t.done && dayOffset(t.due) === 0],
  ['week', (t) => !t.done && dayOffset(t.due) > 0 && dayOffset(t.due) <= 7],
  ['later', (t) => !t.done && dayOffset(t.due) > 7],
  ['done', (t) => t.done],
];

function Tasks({ leads }: { leads: Lead[] }) {
  const { openLead } = useCrm();
  const all = leads.flatMap((lead) => lead.tasks.map((task) => ({ lead, task }))).sort((a, b) => a.task.due - b.task.due);
  if (!all.length) return <Nothing />;
  return (
    <div className="tasks scroll">
      {GROUPS.map(([key, belongs]) => {
        const items = all.filter(({ task }) => belongs(task));
        if (!items.length) return null;
        return (
          <section key={key}>
            <h3>
              {copy.taskGroups[key]}
              <span className="num">{items.length}</span>
            </h3>
            {items.map(({ lead, task }) => (
              <article key={task.id} className={task.done ? 'tk done' : 'tk'}>
                <Tick lead={lead} task={task} />
                <p>{task.text}</p>
                <button className="p" onClick={() => openLead(lead.id)}>
                  <Avatar face={lead.face} />
                  <span className="cut">{lead.name}</span>
                </button>
                <time className={!task.done && dayOffset(task.due) < 0 ? 'late' : ''}>{task.done ? '' : dueLabel(task.due)}</time>
                <Avatar face={TEAM_FACES[lead.owner]} round />
              </article>
            ))}
          </section>
        );
      })}
    </div>
  );
}

function Nothing() {
  const { clearFilters } = useCrm();
  return (
    <div className="none scroll">
      <p>{copy.empty.table}</p>
      <button className="btn" onClick={clearFilters}>
        {copy.empty.tableAction}
      </button>
    </div>
  );
}

export function WideView() {
  const { view, visible } = useCrm();
  const tasks = view === 'tasks';
  return (
    <section id="wide" aria-label={copy.views[view]}>
      <div className="hd">
        <SidebarToggle />
        <FilterTitle />
        {!tasks && <small className="act num">{copy.open.replace('{amount}', money(total(visible.filter(isOpen))))}</small>}
        <div className="tools">
          {!tasks && <SortButton />}
          <FilterButton />
        </div>
      </div>
      {view === 'deals' && <Board leads={visible} />}
      {view === 'companies' && (visible.length ? <Companies leads={visible} /> : <Nothing />)}
      {tasks && <Tasks leads={visible} />}
    </section>
  );
}
