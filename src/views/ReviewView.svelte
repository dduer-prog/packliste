<script lang="ts">
  import QtyStepper from '../components/QtyStepper.svelte';
  import { FAMILY, type Trip } from '../lib/domain/types';
  import { app, currentTrip, go, saveProducts, saveTrip } from '../lib/state.svelte';

  const t0 = currentTrip();
  let draft = $state(t0 ? ($state.snapshot(t0) as Trip) : undefined);
  const val = (id: string) => draft!.positions.find((p) => p.id === id)!.review ?? { missing: 0, unused: 0 };
  const who = (id: string) => (id === FAMILY ? 'Familie' : (app.persons.find((p) => p.id === id)?.name ?? ''));

  function set(id: string, key: 'missing' | 'unused', v: number) {
    const p = draft!.positions.find((x) => x.id === id)!;
    p.review = { ...val(id), [key]: v };
  }

  async function save() {
    const t = draft!;
    for (const p of t.positions) p.review ??= { missing: 0, unused: 0 };
    // pro Produkt der Durchschnitt je Position, damit er in der nächsten Reise auf jede Zeile passt
    const byProduct = Map.groupBy(t.positions.filter((p) => p.productId), (p) => p.productId!);
    const products = app.products.filter((pr) => byProduct.has(pr.id)).map((pr) => {
      const ps = byProduct.get(pr.id)!;
      const avg = (k: 'missing' | 'unused') => Math.round(ps.reduce((s, p) => s + p.review![k], 0) / ps.length);
      return { ...($state.snapshot(pr) as typeof pr), lastReview: { tripId: t.id, missing: avg('missing'), unused: avg('unused') } };
    });
    await saveTrip(t);
    await saveProducts(products);
    go('trip', t.id);
  }
</script>

{#if draft}
  <header>
    <h1 class="page-title">Rückblick: {draft.name}</h1>
    <p class="hint">Was hat gefehlt, was kam ungenutzt zurück? Beim nächsten Mal schlägt die Packliste die Änderung vor</p>
  </header>
  <div class="card table">
    <div class="row head"><span>Position</span><span>Hat gefehlt</span><span>Unbenutzt</span></div>
    {#each draft.positions as p (p.id)}
      <div class="row">
        <span class="name">{p.name}<small>{who(p.personId)} · {p.qty} eingepackt</small></span>
        <QtyStepper value={val(p.id).missing} label="{p.name} hat gefehlt" onchange={(v) => set(p.id, 'missing', v)} />
        <QtyStepper value={val(p.id).unused} label="{p.name} unbenutzt" onchange={(v) => set(p.id, 'unused', Math.min(v, p.qty))} />
      </div>
    {/each}
  </div>
  <div class="actions">
    <button class="btn secondary" onclick={() => go('trip', draft!.id)}>Abbrechen</button>
    <button class="btn primary" onclick={save}>Rückblick speichern</button>
  </div>
{:else}
  <p class="hint">Diese Reise gibt es nicht mehr</p>
{/if}

<style>
  header { display: flex; flex-direction: column; gap: 8px; }
  .hint { margin: 0; }
  .table { padding: 8px; }
  .row { display: grid; grid-template-columns: 1fr 112px 112px; align-items: center; gap: 16px; min-height: 48px; padding: 0 12px; border-radius: 8px; }
  .row:not(.head):hover { background: rgba(31, 27, 22, 0.03); }
  .head { min-height: 32px; font-size: 13px; color: var(--t3); }
  .name { display: flex; flex-direction: column; }
  small { font-size: 12px; color: var(--t3); }
  .actions { display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap; }
</style>
