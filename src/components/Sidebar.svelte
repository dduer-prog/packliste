<script lang="ts">
  import { Download, LayoutTemplate, ListChecks, Luggage, Package, Users } from 'lucide-svelte';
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
</style>
