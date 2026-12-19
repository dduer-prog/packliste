<script lang="ts">
  import { Plus } from 'lucide-svelte';
  import { progress } from '../lib/domain/progress';
  import type { Trip } from '../lib/domain/types';
  import { app, go } from '../lib/state.svelte';
  import TripEditor from './TripEditor.svelte';

  let creating = $state(app.view === 'newTrip');
  const today = new Date().toISOString().slice(0, 10);
  const de = (iso?: string) => (iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : '');
  const byStart = (a: Trip, b: Trip) => (a.start ?? '9').localeCompare(b.start ?? '9');
  let upcoming = $derived(app.trips.filter((t) => !t.end || t.end >= today).sort(byStart));
  let past = $derived(app.trips.filter((t) => t.end && t.end < today).sort(byStart).reverse());
</script>

<header>
  <h1 class="page-title">Reisen</h1>
  <button class="btn primary" onclick={() => (creating = true)}><Plus size={16} strokeWidth={1.5} />Neue Reise</button>
</header>

{#if !app.trips.length}
  <div class="card empty rise">
    <h2>Die erste Reise planen</h2>
    <p>Lege eine Reise mit Dauer und Mitreisenden an. Die Packliste wird aus deinen Produkten vorgeschlagen</p>
    {#if !app.products.length}<p class="hint">Tipp: Unter Meine Produkte kannst du mit Beispiel-Produkten starten</p>{/if}
  </div>
{/if}

{#each [{ title: 'Anstehend', list: upcoming }, { title: 'Vergangen', list: past }] as sec (sec.title)}
  {#if sec.list.length}
    <section class="sec" aria-label={sec.title}>
      <h2 class="sec-title">{sec.title}</h2>
      <div class="cards">
        {#each sec.list as t, i (t.id)}
          {@const p = progress(t.positions)}
          <div class="cell">
          <button class="card trip rise" style:animation-delay="{Math.min(i, 5) * 50}ms" onclick={() => go('trip', t.id)}>
            <span class="name">{t.name}</span>
            <span class="mono">{t.start ? `${de(t.start)} · ` : ''}{t.days} {t.days === 1 ? 'Tag' : 'Tage'}</span>
            <span class="bar" aria-hidden="true"><i style:width="{p.pct}%"></i></span>
            <span class="hint num">{p.done} von {p.total} gepackt</span>
          </button>
          {#if sec.title === 'Vergangen' && !t.positions.some((x) => x.review)}
            <button class="btn quiet review" onclick={() => go('review', t.id)}>Kurzer Rückblick?</button>
          {/if}
          </div>
        {/each}
      </div>
    </section>
  {/if}
{/each}

{#if creating}<TripEditor onclose={() => { creating = false; if (app.view === 'newTrip') go('trips'); }} />{/if}

<style>
  header { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
  .empty { padding: 32px; display: flex; flex-direction: column; gap: 8px; }
  .empty h2 { font: 400 28px/1.1 var(--serif); }
  .empty p { margin: 0; color: var(--t2); max-width: 36rem; }
  .sec { display: flex; flex-direction: column; gap: 12px; }
  .sec-title { font: 500 13px/16px var(--sans); color: var(--t3); }
  .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 16px; }
  .trip {
    display: flex; flex-direction: column; align-items: flex-start; gap: 4px; padding: 20px; text-align: left;
    transition: transform 140ms var(--ease), box-shadow 150ms var(--ease);
  }
  .trip:hover { box-shadow: var(--shadow-float), inset 0 0 0 1px var(--line); }
  .cell { display: flex; flex-direction: column; gap: 4px; }
  .review { align-self: flex-start; }
  .trip:active { transform: scale(0.98); }
  .name { font: 400 26px/1.1 var(--serif); }
  .bar { display: block; width: 100%; height: 6px; margin: 12px 0 4px; border-radius: 6px; background: var(--raised); overflow: hidden; }
  .bar i { display: block; height: 100%; background: var(--accent); transition: width 500ms var(--ease); }
</style>
