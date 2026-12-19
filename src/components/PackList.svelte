<script lang="ts">
  import { Columns3, Plus, Rows3 } from 'lucide-svelte';
  import type { Snippet } from 'svelte';
  import { FAMILY, type Person, type PersonRef, type Position, type Trip } from '../lib/domain/types';
  import PositionRow from './PositionRow.svelte';

  let { trip, persons, onchange, onadd, rowNote }: {
    trip: Trip; persons: Person[]; onchange: (t: Trip) => void; onadd: () => void; rowNote?: Snippet<[Position]>;
  } = $props();

  let mode = $state<'category' | 'person'>('category');
  let filter = $state<PersonRef | 'all'>('all');

  let travellers = $derived(persons.filter((p) => trip.personIds.includes(p.id)));
  const who = (id: PersonRef) => (id === FAMILY ? 'Familie' : (persons.find((p) => p.id === id)?.name ?? '–'));

  let groups = $derived.by(() => {
    if (mode === 'person') {
      const cols: { key: string; title: string; items: Position[] }[] = travellers.map((p) => ({
        key: p.id, title: p.name, items: trip.positions.filter((x) => x.personId === p.id),
      }));
      cols.push({ key: FAMILY, title: 'Familie', items: trip.positions.filter((x) => x.personId === FAMILY) });
      return cols.filter((c) => c.items.length);
    }
    const vis = trip.positions.filter((x) => filter === 'all' || x.personId === filter);
    const cats = [...new Set(vis.map((x) => x.category))];
    return cats.map((c) => ({ key: c, title: c, items: vis.filter((x) => x.category === c) }));
  });

  function update(id: string, fn: (p: Position) => void) {
    const t: Trip = $state.snapshot(trip) as Trip;
    const p = t.positions.find((x) => x.id === id)!;
    fn(p);
    p.updatedAt = Date.now();
    onchange(t);
  }
  function setBag(id: string, bag: string) {
    const t: Trip = $state.snapshot(trip) as Trip;
    t.positions.find((x) => x.id === id)!.bag = bag || undefined;
    if (bag && !t.bags.includes(bag)) t.bags.push(bag);
    onchange(t);
  }
  function removePos(id: string) {
    const t: Trip = $state.snapshot(trip) as Trip;
    t.positions = t.positions.filter((x) => x.id !== id);
    onchange(t);
  }
  let bagNames = $derived([...new Set([...trip.bags, ...trip.positions.map((p) => p.bag).filter(Boolean)])] as string[]);
</script>

<div class="bar">
  <div class="seg" role="tablist" aria-label="Ansicht">
    <button role="tab" aria-selected={mode === 'category'} class:on={mode === 'category'} onclick={() => (mode = 'category')}>
      <Rows3 size={16} strokeWidth={1.5} />Nach Kategorie
    </button>
    <button role="tab" aria-selected={mode === 'person'} class:on={mode === 'person'} onclick={() => (mode = 'person')}>
      <Columns3 size={16} strokeWidth={1.5} />Nach Person
    </button>
  </div>
  {#if mode === 'category'}
    <div class="chips" role="group" aria-label="Personen-Filter">
      <button class="chip" class:on={filter === 'all'} aria-pressed={filter === 'all'} onclick={() => (filter = 'all')}>Alle</button>
      {#each travellers as p (p.id)}
        <button class="chip" class:on={filter === p.id} aria-pressed={filter === p.id} onclick={() => (filter = p.id)}>{p.name}</button>
      {/each}
      <button class="chip" class:on={filter === FAMILY} aria-pressed={filter === FAMILY} onclick={() => (filter = FAMILY)}>Familie</button>
    </div>
  {/if}
  <span class="grow"></span>
  <button class="btn secondary" onclick={onadd}><Plus size={16} strokeWidth={1.5} />Position hinzufügen</button>
</div>

{#if !trip.positions.length}
  <div class="card empty">Diese Reise hat noch keine Positionen. Füge welche hinzu oder lege zuerst Produkte im Katalog an</div>
{/if}

<div class="lists" class:persons={mode === 'person'}>
  {#each groups as g, i (mode + g.key)}
    {@const done = g.items.filter((x) => x.checked).length}
    <section class="card rise" aria-label={g.title} style:animation-delay="{Math.min(i, 5) * 50}ms">
      <header><h3>{g.title}</h3><small class="mono num">{done}/{g.items.length}</small></header>
      {#each g.items as pos (pos.id)}
        <PositionRow {pos} who={who(pos.personId)} bags={bagNames} compact={mode === 'person'}
          ontoggle={() => update(pos.id, (p) => (p.checked = !p.checked))}
          onqty={(q) => update(pos.id, (p) => { p.qty = q; p.manual = true; })}
          onbag={(b) => setBag(pos.id, b)}
          onremove={() => removePos(pos.id)}>
          {#snippet note()}{#if rowNote}{@render rowNote(pos)}{/if}{/snippet}
        </PositionRow>
      {/each}
    </section>
  {/each}
</div>

<style>
  .bar { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
  .grow { flex: 1; }
  .seg { display: flex; padding: 4px; gap: 4px; border-radius: 12px; background: var(--raised); box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.06); }
  .seg button {
    display: flex; align-items: center; gap: 8px; height: 32px; padding: 0 12px; border-radius: 8px; color: var(--t2);
    transition: background-color 150ms var(--ease), color 150ms var(--ease), box-shadow 150ms var(--ease);
  }
  .seg button.on { background: var(--card); color: var(--t1); box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08); }
  .chips { display: flex; gap: 4px; flex-wrap: wrap; }
  .chip { height: 32px; padding: 0 12px; border-radius: 8px; color: var(--t2); transition: background-color 150ms var(--ease), color 150ms var(--ease); }
  .chip:hover { color: var(--t1); }
  .chip.on { background: var(--accent-soft); color: var(--accent); }
  .empty { padding: 24px; color: var(--t2); }
  .lists { display: grid; gap: 16px; }
  .lists.persons { grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); align-items: start; }
  section { padding: 8px; }
  header { display: flex; align-items: baseline; justify-content: space-between; padding: 12px 12px 8px; }
  h3 { font: 500 15px/20px var(--sans); }
  /* Handy: Leiste untereinander, Knopf über die volle Breite */
  @media (max-width: 767px) {
    .bar { flex-direction: column; align-items: stretch; gap: 8px; }
    .seg button { flex: 1; justify-content: center; }
    .grow { display: none; }
    .lists.persons { grid-template-columns: 1fr; }
    section { padding: 4px; }
  }
</style>
