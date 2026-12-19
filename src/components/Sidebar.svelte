<script lang="ts">
  import { Download, Ellipsis, Inbox, LayoutTemplate, ListChecks, Luggage, Package, Users } from 'lucide-svelte';
  import Dialog from './Dialog.svelte';
  import { backupOverdue } from '../lib/backup';
  import { app, go, type View } from '../lib/state.svelte';
  import type { Trip } from '../lib/domain/types';

  const today = new Date().toISOString().slice(0, 10);
  const short = (iso?: string) => (iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.` : '');
  const isPast = (t: Trip) => !!t.end && t.end < today;
  const byStart = (a: Trip, b: Trip) => (a.start ?? '9').localeCompare(b.start ?? '9');

  let upcoming = $derived(app.trips.filter((t) => !isPast(t)).sort(byStart));
  let past = $derived(app.trips.filter(isPast).sort(byStart).reverse());
  let overdue = $derived(backupOverdue(app.meta, Date.now()));

  const items: { view: View; label: string; icon: typeof Luggage; count?: () => number }[] = [
    { view: 'trips', label: 'Reisen', icon: Luggage, count: () => app.trips.length },
    { view: 'products', label: 'Meine Produkte', icon: Package, count: () => app.products.length },
    { view: 'persons', label: 'Personen', icon: Users, count: () => app.persons.length },
    { view: 'templates', label: 'Vorlagen', icon: LayoutTemplate, count: () => app.templates.length },
    { view: 'todos', label: 'Vor der Abfahrt', icon: ListChecks },
  ];
  // Handy: feste Leiste unten mit 4 Zielen und „Mehr“
  const tabs: { view: View; label: string; icon: typeof Luggage }[] = [
    { view: 'trips', label: 'Reisen', icon: Luggage },
    { view: 'products', label: 'Produkte', icon: Package },
    { view: 'templates', label: 'Vorlagen', icon: LayoutTemplate },
    { view: 'todos', label: 'Abfahrt', icon: ListChecks },
  ];
  const more: { view: View; label: string; icon: typeof Luggage }[] = [
    { view: 'persons', label: 'Personen', icon: Users },
    { view: 'backup', label: 'Sicherung', icon: Download },
    { view: 'received', label: 'Empfangene Listen', icon: Inbox },
  ];
  let moreOpen = $state(false);
  let moreOn = $derived(more.some((m) => m.view === app.view));
  function pick(v: View) { moreOpen = false; go(v); }
  const active = (v: View) => app.view === v || (v === 'trips' && (app.view === 'trip' || app.view === 'newTrip'));
</script>

<aside class="side glass">
  <div class="brand"><span class="eyelet" aria-hidden="true"></span>Packliste</div>

  <nav class="group" aria-label="Hauptmenü">
    {#each items as it (it.view)}
      <button class="nav" class:on={active(it.view)} onclick={() => go(it.view)}>
        <it.icon size={16} strokeWidth={1.5} />{it.label}
        {#if it.count}<span class="n">{it.count()}</span>{/if}
      </button>
    {/each}
    <button class="nav" class:on={app.view === 'backup'} onclick={() => go('backup')}>
      <Download size={16} strokeWidth={1.5} />Sicherung
    </button>
  </nav>

  <div class="trips">
    <div class="group" role="group" aria-label="Anstehend">
      <h4>Anstehend</h4>
      {#each upcoming as t (t.id)}
        <button class="nav" class:on={app.tripId === t.id && app.view === 'trip'} onclick={() => go('trip', t.id)}>
          <span class="dot"></span><span class="label">{t.name}</span><span class="n">{short(t.start)}</span>
        </button>
      {:else}
        <p class="empty">Noch keine Reise geplant</p>
      {/each}
    </div>
    {#if past.length}
      <div class="group" role="group" aria-label="Vergangen">
        <h4>Vergangen</h4>
        {#each past as t (t.id)}
          <button class="nav" class:on={app.tripId === t.id && app.view === 'trip'} onclick={() => go('trip', t.id)}>
            <span class="dot"></span><span class="label">{t.name}</span><span class="n">{short(t.start)}</span>
          </button>
        {/each}
      </div>
    {/if}
  </div>

  <div class="foot">
    {#if overdue}
      <button class="due" onclick={() => go('backup')}>Sicherung fällig</button>
    {:else}
      Zuletzt gesichert am {new Date(app.meta.lastBackup!).toLocaleDateString('de-DE')}
    {/if}
  </div>
</aside>

<nav class="tabbar glass" aria-label="Hauptmenü Handy">
  {#each tabs as t (t.view)}
    <button class="tab" class:on={active(t.view)} aria-current={active(t.view) ? 'page' : undefined} onclick={() => go(t.view)}>
      <t.icon size={22} strokeWidth={1.5} /><span>{t.label}</span>
    </button>
  {/each}
  <button class="tab" class:on={moreOn} aria-haspopup="dialog" onclick={() => (moreOpen = true)}>
    <Ellipsis size={22} strokeWidth={1.5} /><span>Mehr</span>
    {#if overdue}<span class="badge" aria-label="Sicherung fällig"></span>{/if}
  </button>
</nav>

<Dialog open={moreOpen} title="Mehr" onclose={() => (moreOpen = false)}>
  <div class="more">
    {#each more as m (m.view)}
      <button class="nav big" class:on={app.view === m.view} onclick={() => pick(m.view)}>
        <m.icon size={18} strokeWidth={1.5} />{m.label}
        {#if m.view === 'backup' && overdue}<span class="n due">fällig</span>{/if}
      </button>
    {/each}
  </div>
</Dialog>

<style>
  .side {
    position: sticky; top: 0; height: 100vh; padding: 24px 16px; display: flex; flex-direction: column; gap: 24px;
    border-right: 1px solid var(--line); overflow-y: auto;
  }
  .brand { display: flex; align-items: center; gap: 8px; padding: 0 8px; font: 500 17px/1 var(--sans); }
  .eyelet { width: 12px; height: 12px; border-radius: 50%; border: 2px solid var(--brass); }
  .group { display: flex; flex-direction: column; gap: 2px; }
  .trips { display: flex; flex-direction: column; gap: 16px; }
  h4 { margin: 0 0 8px; padding: 0 8px; font: 500 12px/16px var(--sans); color: var(--t3); }
  .nav {
    display: flex; align-items: center; gap: 10px; height: 36px; padding: 0 8px; border-radius: 8px; color: var(--t2); text-align: left;
    transition: background-color 150ms var(--ease), color 150ms var(--ease);
  }
  .nav:hover { background: rgba(31, 27, 22, 0.04); color: var(--t1); }
  .nav.on { background: var(--card); color: var(--t1); box-shadow: var(--shadow-sm), inset 0 0 0 1px var(--line); }
  .label { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .n { margin-left: auto; font: 400 12px/16px var(--mono); color: var(--t3); }
  .dot { width: 6px; height: 6px; border-radius: 50%; background: var(--t3); margin: 0 5px; flex: none; }
  .nav.on .dot { background: var(--accent); }
  .empty { margin: 0; padding: 0 8px; font-size: 13px; color: var(--t3); }
  .foot { margin-top: auto; font-size: 12px; line-height: 16px; color: var(--t3); padding: 0 8px; }
  .due { color: var(--accent); font-weight: 500; font-size: 12px; }
  .due:hover { text-decoration: underline; }

  .tabbar { display: none; }
  .more { display: flex; flex-direction: column; gap: 4px; }
  .nav.big { height: 48px; font-size: 16px; gap: 12px; }
  @media (max-width: 767px) {
    .side { display: none; }
    /* Glas: schwebt über dem Inhalt */
    .tabbar {
      position: fixed; left: 0; right: 0; bottom: 0; z-index: 10; display: grid; grid-template-columns: repeat(5, 1fr);
      padding: 6px 4px calc(6px + env(safe-area-inset-bottom)); border-top: 1px solid var(--line);
      background: rgba(253, 251, 247, 0.72);
    }
    .tab {
      position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
      min-height: 52px; border-radius: 10px; color: var(--t3); font-size: 11px; line-height: 14px;
      transition: color 150ms var(--ease), background-color 150ms var(--ease);
    }
    .tab:active { background: rgba(31, 27, 22, 0.05); }
    .tab.on { color: var(--accent); }
    .badge { position: absolute; top: 8px; left: calc(50% + 8px); width: 8px; height: 8px; border-radius: 50%; background: var(--accent); }
  }
</style>
