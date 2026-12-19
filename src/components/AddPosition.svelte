<script lang="ts">
  import { buildPositions } from '../lib/domain/suggest';
  import { FAMILY, newId, type Position, type Trip } from '../lib/domain/types';
  import { app, saveProduct } from '../lib/state.svelte';
  import Dialog from './Dialog.svelte';

  let { trip, onadd, onclose }: { trip: Trip; onadd: (p: Position[]) => void; onclose: () => void } = $props();

  let name = $state('');
  let category = $state('Sonstiges');
  let forWho = $state<string>(FAMILY);
  let qty = $state<number | string>(1);
  let toCatalog = $state(false);

  let travellers = $derived(app.persons.filter((p) => trip.personIds.includes(p.id)));
  let match = $derived(app.products.find((p) => p.name.toLowerCase() === name.trim().toLowerCase()));
  let valid = $derived(!!name.trim() && Number.isInteger(Number(qty)) && Number(qty) >= 0);

  async function add(e: SubmitEvent) {
    e.preventDefault();
    if (!valid) return;
    // Name aus dem Katalog: Vorschlag nach Regel für die gewählte Person
    if (match) {
      const pick = forWho === FAMILY ? [] : travellers.filter((p) => p.id === forWho);
      const list = forWho === FAMILY
        ? buildPositions([{ ...match, appliesTo: 'family' }], [], trip)
        : buildPositions([{ ...match, appliesTo: 'each' }], pick, { ...trip, personIds: pick.map((p) => p.id) });
      onadd(list);
    } else {
      const q = Number(qty);
      let productId: string | undefined;
      if (toCatalog) {
        productId = newId();
        await saveProduct({
          id: productId, name: name.trim(), category: category.trim() || 'Sonstiges',
          appliesTo: forWho === FAMILY ? 'family' : 'each', rule: { kind: 'fixed', count: Math.max(1, q) }, childExtra: 0, washLimited: false,
        });
      }
      onadd([{
        id: newId(), productId, name: name.trim(), category: category.trim() || 'Sonstiges', personId: forWho,
        qty: q, suggested: q, ruleText: toCatalog ? `fest ${Math.max(1, q)}` : '', checked: false, manual: true, updatedAt: Date.now(),
      }]);
    }
    onclose();
  }
</script>

<Dialog open={true} title="Position hinzufügen" {onclose}>
  <form class="grid" onsubmit={add}>
    <label class="field span"><span>Name</span><input class="input" list="katalog" bind:value={name} autocomplete="off" /></label>
    <datalist id="katalog">{#each app.products as p (p.id)}<option value={p.name}></option>{/each}</datalist>
    {#if match}
      <p class="span hint">Aus dem Katalog: {match.category}. Die Menge wird nach der Regel vorgeschlagen</p>
    {:else}
      <label class="field"><span>Kategorie</span><input class="input" bind:value={category} /></label>
      <label class="field"><span>Menge</span><input class="input" type="number" min="0" bind:value={qty} /></label>
    {/if}
    <label class="field span"><span>Für</span>
      <select class="input" bind:value={forWho}>
        <option value={FAMILY}>Familie gemeinsam</option>
        {#each travellers as p (p.id)}<option value={p.id}>{p.name}</option>{/each}
      </select>
    </label>
    {#if !match}
      <label class="check span"><input type="checkbox" bind:checked={toCatalog} /> Im Katalog speichern</label>
    {/if}
    <div class="span actions">
      <button type="button" class="btn secondary" onclick={onclose}>Abbrechen</button>
      <button type="submit" class="btn primary" disabled={!valid}>Hinzufügen</button>
    </div>
  </form>
</Dialog>

<style>
  .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
  .span { grid-column: 1 / -1; margin: 0; }
  .check { display: flex; align-items: center; gap: 8px; color: var(--t2); }
  .check input { width: 16px; height: 16px; accent-color: var(--accent); }
  .actions { display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap; margin-top: 8px; }
</style>
