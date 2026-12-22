'use client';

import { copy } from '@/lib/copy';
import { dayOffset, shortMoney } from '@/lib/format';
import { filterName, matches, ME, openTasks, OWNERS, SOURCES, STAGES, TEAM_FACES, total, VIEWS } from '@/lib/leads';
import type { Filter } from '@/lib/types';
import { Avatar, Icon, Logo, SourceIcon, StageIcon } from './icons';
import { useCrm, type MenuItem } from './store';
import { toggleTheme, useDark } from './theme';

export function Rail() {
  const { view, leads, go, setDialog, openMenu } = useCrm();
  const late = leads.some((l) => openTasks(l).some((t) => dayOffset(t.due) < 0));
  const shortcuts: MenuItem[] = [
    { label: copy.shortcuts.search, hint: '⌘K' },
    { label: copy.shortcuts.newLead, hint: 'C' },
    { label: copy.shortcuts.nextPrev, hint: 'J  K' },
    { label: copy.shortcuts.listSearch, hint: '/' },
    { label: copy.shortcuts.send, hint: '⌘ Enter' },
  ];
  return (
    <aside id="rail" aria-label="Main">
      <div className="logo">
        <span>
          <Logo />
        </span>
      </div>
      <nav>
        <button className="rb make" onClick={() => setDialog('lead')} title={copy.newLead.title} aria-label={copy.newLead.title}>
          <Icon name="make" size={19} />
        </button>
        {VIEWS.map((v) => (
          <button
            key={v}
            className="rb"
            data-view={v}
            onClick={() => go(v)}
            title={copy.views[v]}
            aria-label={copy.views[v] + (v === 'tasks' && late ? ', some are late' : '')}
            aria-current={view === v ? 'page' : undefined}
          >
            <Icon name={v} size={19} />
            {v === 'tasks' && late && <i />}
          </button>
        ))}
        <button
          className="rb low"
          style={{ marginTop: 'auto' }}
          onClick={(e) => openMenu(e.currentTarget, shortcuts, copy.shortcuts.title)}
          title={copy.tooltips.keyboard}
          aria-label={copy.tooltips.keyboard}
        >
          <Icon name="keys" size={19} />
        </button>
      </nav>
    </aside>
  );
}

export function TopBar() {
  const { view, setDialog } = useCrm();
  const dark = useDark();
  const label = dark ? copy.tooltips.light : copy.tooltips.dark;
  return (
    <header id="top">
      <h1>{copy.views[view]}</h1>
      <small>{copy.product.workspace}</small>
      <button className="find" onClick={() => setDialog('search')}>
        <Icon name="find" size={15} />
        {copy.search.button}
        <kbd>⌘K</kbd>
      </button>
      <button className="ib" data-theme-toggle onClick={toggleTheme} title={label} aria-label={label}>
        <Icon name={dark ? 'sun' : 'moon'} size={17} />
      </button>
    </header>
  );
}

export function Sidebar() {
  const { view, leads, filter, applyFilter, setDialog } = useCrm();

  const count = (f: Filter) => {
    const list = leads.filter((l) => matches(l, f));
    if (view === 'companies') return new Set(list.map((l) => l.company)).size;
    if (view === 'tasks') return list.reduce((n, l) => n + openTasks(l).length, 0);
    return list.length;
  };

  const item = (f: Filter, icon: React.ReactNode, label: string, figure: string | number = count(f)) => (
    <button
      key={f.join()}
      className="nv"
      data-filter={f.join('-')}
      aria-pressed={filter.join() === f.join()}
      onClick={() => applyFilter(f)}
    >
      {icon}
      <b className="cut">{label}</b>
      <span className="num">{figure}</span>
    </button>
  );

  return (
    <div id="nav" className="scroll" role="group" aria-label="Filters">
      {item(['all'], <Icon name="all" />, copy.all[view])}
      {item(['mine'], <Avatar face={TEAM_FACES[ME]} round />, copy.mine[view])}
      <div className="sec">
        {copy.sections.stage}
        <button className="ib" onClick={() => setDialog('lead')} title={copy.newLead.title} aria-label={copy.newLead.title}>
          <Icon name="plus" size={16} />
        </button>
      </div>
      {STAGES.map((s) =>
        item(
          ['stage', s],
          <StageIcon stage={s} size={18} />,
          copy.stages[s],
          view === 'tasks' ? undefined : shortMoney(total(leads.filter((l) => l.stage === s))),
        ),
      )}
      <div className="sec">{copy.sections.source}</div>
      {SOURCES.map((s) => item(['source', s], <SourceIcon source={s} />, copy.sources[s]))}
      <div className="sec">{copy.sections.owner}</div>
      {OWNERS.map((o) => item(['owner', o], <Avatar face={TEAM_FACES[o]} round />, copy.team[o]))}
    </div>
  );
}

export function SidebarToggle() {
  const { sidebar, toggleSidebar } = useCrm();
  return (
    <button
      className="ib"
      style={{ marginLeft: -6 }}
      onClick={toggleSidebar}
      title={copy.tooltips.filters}
      aria-label={copy.tooltips.filters}
      aria-pressed={sidebar}
    >
      <Icon name="side" />
    </button>
  );
}

export function FilterTitle() {
  const { view, filter } = useCrm();
  return <h2 className="cut">{filterName(view, filter)}</h2>;
}

export function SortButton() {
  const { sort, set, openMenu } = useCrm();
  const options = (['recent', 'value', 'name'] as const).map((k) => ({
    label: copy.sort[k],
    checked: sort === k,
    run: () => set({ sort: k }),
  }));
  return (
    <button
      className="ib"
      data-sort
      onClick={(e) => openMenu(e.currentTarget, options, copy.sort.title)}
      title={copy.tooltips.sort}
      aria-label={copy.tooltips.sort}
    >
      <Icon name="sort" />
    </button>
  );
}

export function FilterButton() {
  const { only, set, openMenu } = useCrm();
  const options: MenuItem[] = (['unread', 'due', 'big'] as const).map((k) => ({
    label: copy.filters[k],
    checked: only.includes(k),
    run: () => set({ only: only.includes(k) ? only.filter((x) => x !== k) : [...only, k] }),
  }));
  if (only.length) options.push({ label: copy.filters.clear, run: () => set({ only: [] }) });
  return (
    <button
      className={only.length ? 'ib on' : 'ib'}
      onClick={(e) => openMenu(e.currentTarget, options, copy.filters.title)}
      title={copy.tooltips.filter}
      aria-label={copy.tooltips.filter}
    >
      <Icon name="filt" />
    </button>
  );
}
