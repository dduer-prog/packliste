<script lang="ts">
  import { Pencil, Plus } from 'lucide-svelte';
  import { sampleProducts } from '../lib/domain/seed';
  import { ruleText } from '../lib/domain/suggest';
  import type { AppliesTo, Product } from '../lib/domain/types';
  import { app, saveProducts } from '../lib/state.svelte';
  import ProductEditor from './ProductEditor.svelte';

  let query = $state('');
  let editorOpen = $state(false);
  let editing = $state<Product | undefined>();

  const appliesText = (a: AppliesTo) =>
    a === 'each' ? 'jede Person' : a === 'adults' ? 'Erwachsene' : a === 'children' ? 'Kinder' : a === 'family' ? 'Familie gemeinsam' : 'bestimmte Personen';

  let groups = $derived.by(() => {
    const q = query.trim().toLowerCase();
    const map = new Map<string, Product[]>();
    for (const p of app.products) {
      if (q && !p.name.toLowerCase().includes(q)) continue;
      map.set(p.category, [...(map.get(p.category) ?? []), p]);
    }
    return [...map].sort(([a], [b]) => a.localeCompare(b, 'de')).map(([category, items]) => ({
      category, items: items.sort((a, b) => a.name.localeCompare(b.name, 'de')),
    }));
  });

  async function loadSamples() {
    await saveProducts(sampleProducts());
  }
  const open = (p?: Product) => { editing = p; editorOpen = true; };
</script>

<header>
  <h1 class="page-title">Meine Produkte</h1>
  <div class="tools">
    <input type="search" class="input" aria-label="Suchen" placeholder="Suchen" bind:value={query} />
    <button class="btn primary" onclick={() => open()}><Plus size={16} strokeWidth={1.5} />Neues Produkt</button>
  </div>
</header>

{#if !app.products.length}
  <div class="card empty rise">
    <p>Noch keine Produkte angelegt. Leg eigene an oder starte mit rund 30 typischen Sachen für Familienreisen</p>
    <button class="btn secondary" onclick={loadSamples}>Beispiel-Produkte laden</button>
  </div>
{:else}
  <div class="groups">
    {#each groups as g, i (g.category)}
      <section class="card rise" aria-label={g.category} style:animation-delay="{Math.min(i, 5) * 50}ms">
        <h2>{g.category}<span class="mono">{g.items.length}</span></h2>
        {#each g.items as p (p.id)}
          <div class="row">
            <span class="name">{p.name}</span>
            <span class="meta">{ruleText(p)}</span>
            <span class="meta">{appliesText(p.appliesTo)}</span>
            <button class="btn quiet" aria-label="{p.name} bearbeiten" onclick={() => open(p)}><Pencil size={16} strokeWidth={1.5} /></button>
          </div>
        {/each}
      </section>
    {:else}
      <p class="hint">Nichts gefunden</p>
    {/each}
  </div>
{/if}

{#if editorOpen}
  <ProductEditor product={editing} onclose={() => (editorOpen = false)} />
{/if}

<style>
  header { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
  .tools { display: flex; gap: 8px; }
  .tools .input { width: 220px; }
  .empty { padding: 24px; display: flex; flex-direction: column; align-items: flex-start; gap: 16px; }
  .empty p { margin: 0; color: var(--t2); max-width: 36rem; }
  .groups { display: grid; grid-template-columns: repeat(auto-fill, minmax(420px, 1fr)); gap: 16px; align-items: start; }
  section { padding: 8px; }
  h2 { display: flex; justify-content: space-between; align-items: baseline; padding: 12px 12px 8px; font: 500 15px/20px var(--sans); }
  .row { display: grid; grid-template-columns: 1fr auto auto 32px; align-items: center; gap: 12px; min-height: 44px; padding: 0 4px 0 12px; border-radius: 8px; }
  .row:hover { background: rgba(31, 27, 22, 0.03); }
  .meta { font-size: 12px; line-height: 16px; color: var(--t3); }
  @media (max-width: 767px) { .groups { grid-template-columns: 1fr; } }
</style>
