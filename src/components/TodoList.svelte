<script lang="ts">
  import { Plus, X } from 'lucide-svelte';
  import { newId, type Trip } from '../lib/domain/types';
  import { saveTrip } from '../lib/state.svelte';
  import CheckBox from './CheckBox.svelte';

  let { trip }: { trip: Trip } = $props();
  let text = $state('');
  let open = $derived(trip.todos.filter((d) => !d.done).length);

  const save = (fn: (t: Trip) => void) => {
    const t = $state.snapshot(trip) as Trip;
    fn(t);
    return saveTrip(t);
  };
  function add(e: SubmitEvent) {
    e.preventDefault();
    const v = text.trim();
    if (!v) return;
    text = '';
    save((t) => t.todos.push({ id: newId(), text: v, done: false }));
  }
</script>

<section class="card todos" aria-label="Vor der Abfahrt">
  <header><h3>Vor der Abfahrt</h3><small class="mono num">{open ? `${open} offen` : 'alles erledigt'}</small></header>
  {#each trip.todos as d (d.id)}
    <div class="row" class:done={d.done}>
      <CheckBox checked={d.done} label="{d.text} abhaken" onchange={() => save((t) => { const x = t.todos.find((y) => y.id === d.id)!; x.done = !x.done; })} />
      <span>{d.text}</span>
      <button class="btn quiet del" aria-label="{d.text} entfernen" onclick={() => save((t) => (t.todos = t.todos.filter((y) => y.id !== d.id)))}><X size={14} strokeWidth={1.5} /></button>
    </div>
  {/each}
  <form class="add" onsubmit={add}>
    <input class="input" bind:value={text} placeholder="z. B. Nachbarn Schlüssel geben" aria-label="Neues To-do" autocomplete="off" />
    <button class="btn secondary" type="submit" aria-label="To-do hinzufügen" disabled={!text.trim()}><Plus size={16} strokeWidth={1.5} /></button>
  </form>
</section>

<style>
  .todos { padding: 8px; }
  header { display: flex; align-items: baseline; justify-content: space-between; padding: 12px 12px 8px; }
  h3 { font: 500 15px/20px var(--sans); }
  .row { display: grid; grid-template-columns: 24px 1fr 28px; align-items: center; gap: 12px; min-height: 44px; padding: 0 4px 0 12px; border-radius: 8px; }
  .row:hover { background: rgba(31, 27, 22, 0.03); }
  .row span { transition: color 200ms var(--ease); }
  .done span { color: var(--t3); text-decoration: line-through; text-decoration-color: rgba(31, 27, 22, 0.3); }
  .del { width: 28px; padding: 0; opacity: 0; transition: opacity 150ms var(--ease); }
  .row:hover .del, .del:focus-visible { opacity: 1; }
  @media (hover: none) { .del { opacity: 1; } }
  .add { display: flex; gap: 8px; padding: 8px 4px 4px 12px; }
  .add .input { flex: 1; }
</style>
