<script lang="ts">
  import { Trash2 } from 'lucide-svelte';
  import { newId } from '../lib/domain/types';
  import { app, deleteItem, savePerson } from '../lib/state.svelte';

  let name = $state('');
  let isChild = $state(false);

  async function add(e: SubmitEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    // erst leeren, dann speichern: schnelles Weitertippen landet sonst im alten Namen
    const p = { id: newId(), name: name.trim(), isChild };
    name = '';
    isChild = false;
    await savePerson(p);
  }
</script>

<header>
  <h1 class="page-title">Personen</h1>
  <p class="hint">Wer bei euren Reisen dabei sein kann</p>
</header>

<form class="card add" onsubmit={add}>
  <label class="field grow"><span>Name</span><input class="input" bind:value={name} autocomplete="off" /></label>
  <label class="check"><input type="checkbox" bind:checked={isChild} /> Kind</label>
  <button class="btn primary" type="submit" disabled={!name.trim()}>Person hinzufügen</button>
</form>

{#if app.persons.length}
  <ul class="card list">
    {#each app.persons as p (p.id)}
      <li>
        <span class="name">{p.name}</span>
        {#if p.isChild}<span class="badge">Kind</span>{/if}
        <button class="btn quiet" aria-label="{p.name} entfernen" onclick={() => deleteItem('persons', p.id)}>
          <Trash2 size={16} strokeWidth={1.5} />
        </button>
      </li>
    {/each}
  </ul>
{/if}

<style>
  header { display: flex; flex-direction: column; gap: 4px; }
  .add { display: flex; align-items: flex-end; gap: 16px; padding: 20px; flex-wrap: wrap; }
  .grow { flex: 1; min-width: 200px; }
  .check { display: flex; align-items: center; gap: 8px; height: 40px; color: var(--t2); }
  .check input { width: 16px; height: 16px; accent-color: var(--accent); }
  .list { list-style: none; margin: 0; padding: 8px; }
  li { display: flex; align-items: center; gap: 12px; min-height: 44px; padding: 0 4px 0 12px; border-radius: 8px; }
  li:hover { background: rgba(31, 27, 22, 0.03); }
  .name { flex: 1; }
  .badge { font-size: 12px; line-height: 16px; padding: 2px 8px; border-radius: 6px; background: var(--accent-soft); color: var(--accent); }
</style>
