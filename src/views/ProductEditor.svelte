<script lang="ts">
  import Dialog from '../components/Dialog.svelte';
  import { ruleText } from '../lib/domain/suggest';
  import { newId, type AppliesTo, type Product } from '../lib/domain/types';
  import { app, deleteItem, saveProduct } from '../lib/state.svelte';

  let { product, onclose }: { product?: Product; onclose: () => void } = $props();

  const CATEGORIES = ['Kleidung', 'Dokumente', 'Pflege', 'Technik', 'Kind', 'Apotheke', 'Sonstiges'];
  const p0 = product;
  const a0 = p0?.appliesTo ?? 'each';

  let name = $state(p0?.name ?? '');
  let category = $state(p0?.category ?? '');
  let applies = $state<string>(typeof a0 === 'string' ? a0 : 'persons');
  let personIds = $state<string[]>(typeof a0 === 'object' ? [...a0.personIds] : []);
  let kind = $state<'perDays' | 'fixed'>(p0?.rule.kind ?? 'perDays');
  let everyDays = $state(p0?.rule.kind === 'perDays' ? p0.rule.everyDays : 1);
  let count = $state(p0?.rule.kind === 'fixed' ? p0.rule.count : 1);
  let childExtra = $state(p0?.childExtra ?? 0);
  let washLimited = $state(p0?.washLimited ?? false);
  let bag = $state(p0?.bag ?? '');

  let categories = $derived([...new Set([...CATEGORIES, ...app.products.map((p) => p.category)])]);
  let draft = $derived<Product>({
    id: p0?.id ?? '', name: name.trim(), category: category.trim(),
    appliesTo: (applies === 'persons' ? { personIds } : applies) as AppliesTo,
    rule: kind === 'perDays' ? { kind, everyDays: Number(everyDays) } : { kind, count: Number(count) },
    childExtra: Number(childExtra), washLimited, bag: bag.trim() || undefined, lastReview: p0?.lastReview,
  });
  const pos = (n: unknown, min: number) => Number.isInteger(Number(n)) && Number(n) >= min;
  let valid = $derived(
    !!draft.name && !!draft.category && pos(kind === 'perDays' ? everyDays : count, 1) && pos(childExtra, 0) &&
      (applies !== 'persons' || personIds.length > 0),
  );

  async function save() {
    await saveProduct({ ...$state.snapshot(draft), id: p0?.id ?? newId() });
    onclose();
  }
  async function del() {
    await deleteItem('products', p0!.id);
    onclose();
  }
</script>

<Dialog open={true} title={product ? 'Produkt bearbeiten' : 'Neues Produkt'} {onclose} wide>
  <form class="grid" onsubmit={(e) => { e.preventDefault(); if (valid) save(); }}>
    <label class="field"><span>Name</span><input class="input" bind:value={name} autocomplete="off" /></label>
    <label class="field"><span>Kategorie</span><input class="input" list="kategorien" bind:value={category} autocomplete="off" /></label>
    <datalist id="kategorien">{#each categories as c (c)}<option value={c}></option>{/each}</datalist>

    <label class="field"><span>Gilt für</span>
      <select class="input" bind:value={applies}>
        <option value="each">Jede Person</option>
        <option value="adults">Nur Erwachsene</option>
        <option value="children">Nur Kinder</option>
        <option value="family">Familie gemeinsam</option>
        <option value="persons">Bestimmte Personen</option>
      </select>
    </label>
    <label class="field"><span>Standard-Gepäckstück</span><input class="input" bind:value={bag} placeholder="z. B. Koffer" /></label>

    {#if applies === 'persons'}
      <fieldset class="span persons">
        <legend>Personen</legend>
        {#each app.persons as p (p.id)}
          <label class="check"><input type="checkbox" value={p.id} bind:group={personIds} /> {p.name}</label>
        {:else}
          <span class="hint">Lege zuerst Personen an</span>
        {/each}
      </fieldset>
    {/if}

    <label class="field"><span>Regel</span>
      <select class="input" bind:value={kind}>
        <option value="perDays">Pro Tag</option>
        <option value="fixed">Feste Anzahl</option>
      </select>
    </label>
    {#if kind === 'perDays'}
      <label class="field"><span>Alle wie viele Tage</span><input class="input" type="number" min="1" bind:value={everyDays} /></label>
    {:else}
      <label class="field"><span>Anzahl</span><input class="input" type="number" min="1" bind:value={count} /></label>
    {/if}
    <label class="field"><span>Zusätzlich für Kinder</span><input class="input" type="number" min="0" bind:value={childExtra} /></label>
    <label class="check wash"><input type="checkbox" bind:checked={washLimited} /> Vom Waschen begrenzt</label>

    <p class="span hint">Regel: {valid || draft.name ? ruleText(draft) : '–'}</p>

    <div class="span actions">
      {#if product}<button type="button" class="btn quiet danger" onclick={del}>Löschen</button>{/if}
      <span class="grow"></span>
      <button type="button" class="btn secondary" onclick={onclose}>Abbrechen</button>
      <button type="submit" class="btn primary" disabled={!valid}>Speichern</button>
    </div>
  </form>
</Dialog>

<style>
  .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
  .span { grid-column: 1 / -1; margin: 0; }
  .persons { border: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px 16px; }
  legend { font-size: 13px; color: var(--t2); margin-bottom: 4px; padding: 0; }
  .check { display: flex; align-items: center; gap: 8px; color: var(--t2); }
  .check input { width: 16px; height: 16px; accent-color: var(--accent); }
  .wash { align-self: end; height: 40px; }
  .actions { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px; }
  .grow { flex: 1; }
  @media (max-width: 767px) { .grid { grid-template-columns: 1fr; } }
</style>
