<script lang="ts">
  import TodoList from '../components/TodoList.svelte';
  import { app, go } from '../lib/state.svelte';

  const today = new Date().toISOString().slice(0, 10);
  // nächste anstehende Reise zuerst, Reisen ohne Datum danach
  let upcoming = $derived(
    app.trips.filter((t) => !t.end || t.end >= today).sort((a, b) => (a.start ?? '9').localeCompare(b.start ?? '9')),
  );
  let pick = $state<string | undefined>();
  let trip = $derived(upcoming.find((t) => t.id === pick) ?? upcoming[0]);
</script>

<header>
  <h1 class="page-title">Vor der Abfahrt</h1>
  {#if upcoming.length > 1}
    <select class="input" aria-label="Reise" value={trip?.id} onchange={(e) => (pick = e.currentTarget.value)}>
      {#each upcoming as t (t.id)}<option value={t.id}>{t.name}</option>{/each}
    </select>
  {/if}
</header>

{#if trip}
  <p class="hint">Was zu Hause noch zu erledigen ist, bevor es nach {trip.destination || trip.name} geht. Zählt nicht zur Packliste</p>
  <TodoList {trip} />
  <button class="btn quiet" onclick={() => go('trip', trip.id)}>Zur Packliste von {trip.name}</button>
{:else}
  <div class="card empty">Keine anstehende Reise. Die To-dos gehören immer zu einer Reise</div>
{/if}

<style>
  header { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
  header select { width: auto; min-width: 200px; max-width: 100%; }
  .hint { margin: 0; }
  .empty { padding: 24px; color: var(--t2); }
  .btn.quiet { align-self: flex-start; }
</style>
