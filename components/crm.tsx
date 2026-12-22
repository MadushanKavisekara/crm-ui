'use client';

import { useEffect } from 'react';
import { WideView } from './board';
import { Dialogs, Menu, Toast } from './overlays';
import { Conversation, Details, LeadList } from './people';
import { Rail, Sidebar, TopBar } from './shell';
import { CrmProvider, useCrm } from './store';

function useShortcuts() {
  const crm = useCrm();
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const key = e.key.toLowerCase();
      const mod = e.metaKey || e.ctrlKey;
      if (mod && key === 'k') {
        e.preventDefault();
        crm.closeMenu();
        if (crm.dialog !== 'lead') crm.setDialog(crm.dialog ? null : 'search');
        return;
      }
      if (crm.dialog || crm.menu) return;
      if (key === 'escape') return crm.closeDrawers();
      if (mod || e.altKey || /INPUT|TEXTAREA|SELECT/.test(target.tagName)) return;

      if (key === 'c') {
        e.preventDefault();
        return crm.setDialog('lead');
      }
      if (crm.view !== 'people') return;
      if (key === '/') {
        e.preventDefault();
        crm.set({ searching: true });
        document.getElementById('list-search')?.focus();
        return;
      }
      const onRow = target.closest('.row');
      const step = { j: 1, k: -1 }[key] ?? (onRow ? { arrowdown: 1, arrowup: -1 }[key] : undefined);
      if (!step) return;
      e.preventDefault();
      const { visible } = crm;
      const i = visible.findIndex((l) => l.id === crm.leadId);
      const next = visible[Math.max(0, Math.min(visible.length - 1, i + step))];
      if (!next) return;
      crm.openLead(next.id);
      document.querySelector<HTMLElement>(`.row[data-lead="${next.id}"]`)?.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [crm]);
}

function App() {
  const { view, reading, sidebar, details, closeDrawers } = useCrm();
  const people = view === 'people';
  useShortcuts();
  return (
    <>
      <div id="app" className={reading && people ? 'reading' : ''}>
        <Rail />
        <TopBar />
        <main id="body">
          {sidebar && <Sidebar />}
          {(sidebar || (details && people)) && <div id="scrim" onClick={closeDrawers} />}
          {people ? (
            <>
              <LeadList />
              <Conversation />
              {details && <Details />}
            </>
          ) : (
            <WideView />
          )}
        </main>
      </div>
      <Menu />
      <Toast />
      <Dialogs />
    </>
  );
}

export default function Crm() {
  return (
    <CrmProvider>
      <App />
    </CrmProvider>
  );
}
