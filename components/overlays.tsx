'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { copy, fill } from '@/lib/copy';
import { ME, newLead, OWNERS, search, SORTS, SOURCES, STAGES, VIEWS } from '@/lib/leads';
import type { Owner, Source, Stage } from '@/lib/types';
import { Avatar, Icon } from './icons';
import { useCrm, type MenuItem } from './store';

const GAP = 6;
const MARGIN = 12;

export function Menu() {
  const { menu, closeMenu } = useCrm();
  const box = useRef<HTMLDivElement>(null);

  // Opens next to its button and grows from it.
  useLayoutEffect(() => {
    const el = box.current;
    if (!menu || !el) return;
    el.classList.add('pre');
    const at = menu.anchor.getBoundingClientRect();
    const { offsetWidth: w, offsetHeight: h } = el;
    const below = at.bottom + GAP + h < window.innerHeight - 8;
    const wanted = at.left + w > window.innerWidth - MARGIN ? at.right - w : at.left;
    const left = Math.max(MARGIN, Math.min(wanted, window.innerWidth - w - MARGIN));
    el.style.left = `${left}px`;
    el.style.top = `${below ? at.bottom + GAP : Math.max(8, at.top - GAP - h)}px`;
    el.style.transformOrigin = `${at.left + at.width / 2 - left}px ${below ? 0 : h}px`;
    void el.offsetWidth;
    el.classList.remove('pre');
    el.querySelector('button')?.focus({ preventScroll: true });
  }, [menu]);

  useEffect(() => {
    if (!menu) return;
    const outside = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!box.current?.contains(target) && !menu.anchor.contains(target)) closeMenu();
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [menu, closeMenu]);

  if (!menu) return null;

  const close = () => {
    closeMenu();
    menu.anchor.focus();
  };
  const choose = (item: MenuItem) => {
    const focusMoved = item.run?.();
    if (focusMoved) closeMenu();
    else close();
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    const buttons = [...box.current!.querySelectorAll('button')];
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step) {
      const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
      buttons[(i + step + buttons.length) % buttons.length].focus();
    } else if (e.key === 'Escape' || e.key === 'Tab') close();
    else return;
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <div
      ref={box}
      id="menu"
      role="menu"
      onKeyDown={onKeyDown}
      onMouseMove={(e) => (e.target as Element).closest('button')?.focus({ preventScroll: true })}
    >
      {menu.title && <p>{menu.title}</p>}
      {menu.items.map((item) => (
        <button
          key={item.label}
          role={item.checked == null ? 'menuitem' : 'menuitemradio'}
          aria-checked={item.checked}
          tabIndex={-1}
          onClick={() => choose(item)}
        >
          {item.icon}
          <span>{item.label}</span>
          {item.checked ? <Icon name="check" size={15} /> : item.hint && <kbd>{item.hint}</kbd>}
        </button>
      ))}
    </div>
  );
}

export function Toast() {
  const { toast, toastOpen, undo } = useCrm();
  return (
    <div id="toast" className={toastOpen ? '' : 'off'} role="status">
      <span>{toast?.message}</span>
      {toast?.undo && <button onClick={undo}>{copy.toasts.undo}</button>}
    </div>
  );
}

function Dialog({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  const { setDialog } = useCrm();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      id={id}
      aria-label={label}
      onClose={() => setDialog(null)}
      onClick={(e) => e.target === ref.current && setDialog(null)}
    >
      {children}
    </dialog>
  );
}

function SearchDialog() {
  const { leads, openLead, go, setDialog } = useCrm();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const list = useRef<HTMLUListElement>(null);

  const actions = [
    { label: copy.newLead.title, icon: 'make' as const, run: () => setDialog('lead') },
    ...VIEWS.map((v) => ({ label: fill(copy.search.goTo, { view: copy.views[v] }), icon: v, run: () => go(v) })),
  ];
  const hits = [
    ...leads
      .filter((l) => search(l, query))
      .sort(SORTS.recent)
      .slice(0, query.trim() ? 8 : 5)
      .map((l) => ({ key: l.id, icon: <Avatar face={l.face} />, label: l.name, detail: l.company, run: () => openLead(l.id) })),
    ...actions
      .filter((a) => a.label.toLowerCase().includes(query.trim().toLowerCase()))
      .map((a) => ({ key: a.label, icon: <Icon name={a.icon} />, label: a.label, detail: '', run: a.run })),
  ];

  useEffect(() => {
    list.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const choose = (i: number) => {
    const hit = hits[i];
    if (!hit) return;
    setDialog(null);
    hit.run();
  };

  return (
    <Dialog id="pal" label={copy.search.button}>
      <div className="q">
        <Icon name="find" />
        <input
          id="search-input"
          autoFocus
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={(e) => {
            const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
            if (step && hits.length) setActive((active + step + hits.length) % hits.length);
            else if (e.key === 'Enter') choose(active);
            else return;
            e.preventDefault();
          }}
          placeholder={copy.search.palette}
          aria-label={copy.search.palette}
          autoComplete="off"
          role="combobox"
          aria-expanded="true"
          aria-controls="search-results"
          aria-activedescendant={hits.length ? `hit-${active}` : undefined}
        />
      </div>
      <ul ref={list} id="search-results" className="scroll" role="listbox">
        {hits.map((h, i) => (
          <li
            key={h.key}
            id={`hit-${i}`}
            role="option"
            aria-selected={i === active}
            onMouseMove={() => setActive(i)}
            onClick={() => choose(i)}
          >
            {h.icon}
            <span className="cut">{h.label}</span>
            <small className="cut">{h.detail}</small>
          </li>
        ))}
        {!hits.length && <li className="none">{copy.search.empty}</li>}
      </ul>
    </Dialog>
  );
}

const Select = ({
  name,
  label,
  options,
  names,
  initial,
}: {
  name: string;
  label: string;
  options: string[];
  names: Record<string, string>;
  initial: string;
}) => (
  <label>
    {label}
    <select name={name} defaultValue={initial}>
      {options.map((o) => (
        <option key={o} value={o}>
          {names[o]}
        </option>
      ))}
    </select>
  </label>
);

function LeadDialog() {
  const { filter, addLead, setDialog } = useCrm();
  const [kind, value] = filter;
  const text = copy.newLead;

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const get = (key: string) => String(data.get(key) ?? '').trim();
    if (!get('name') || !get('company')) return;
    setDialog(null);
    addLead(
      newLead({
        name: get('name'),
        company: get('company'),
        deal: get('deal') || text.defaultDeal,
        value: Math.max(0, Number(get('value')) || 0),
        stage: get('stage') as Stage,
        source: get('source') as Source,
        owner: get('owner') as Owner,
      }),
    );
  };

  return (
    <Dialog id="lead" label={text.title}>
      <form onSubmit={submit}>
        <h2>{text.title}</h2>
        <div className="fields">
          <label>
            {text.name}
            <input name="name" required autoFocus autoComplete="off" />
          </label>
          <label>
            {text.company}
            <input name="company" required autoComplete="off" />
          </label>
          <label className="w">
            {text.deal}
            <input name="deal" autoComplete="off" />
          </label>
          <label>
            {text.value}
            <input name="value" type="number" min="0" step="any" inputMode="numeric" />
          </label>
          <Select
            name="stage"
            label={text.stage}
            options={STAGES}
            names={copy.stages}
            initial={kind === 'stage' ? value : 'new'}
          />
          <Select
            name="source"
            label={text.source}
            options={SOURCES}
            names={copy.sources}
            initial={kind === 'source' ? value : 'email'}
          />
          <Select name="owner" label={text.owner} options={OWNERS} names={copy.team} initial={kind === 'owner' ? value : ME} />
        </div>
        <div className="end-row">
          <button type="button" className="btn" onClick={() => setDialog(null)}>
            {text.cancel}
          </button>
          <button className="btn go">{text.submit}</button>
        </div>
      </form>
    </Dialog>
  );
}

export function Dialogs() {
  const { dialog } = useCrm();
  if (dialog === 'search') return <SearchDialog />;
  if (dialog === 'lead') return <LeadDialog />;
  return null;
}
