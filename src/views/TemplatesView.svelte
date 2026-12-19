<script lang="ts">
  import { Pencil, Plus } from 'lucide-svelte';
  import Dialog from '../components/Dialog.svelte';
  import { newId, type Template } from '../lib/domain/types';
  import { app, deleteItem, saveTemplate } from '../lib/state.svelte';

  let editing = $state<Template | undefined>();
  let name = $state('');
  let productIds = $state<string[]>([]);
  let todoText = $state('');

  let categories = $derived([...new Set(app.products.map((p) => p.category))].sort((a, b) => a.localeCompare(b, 'de')));

  function open(t?: Template) {
    editing = t ?? { id: newId(), name: '', productIds: [], todos: [] };
    name = editing.name;
    productIds = [...editing.productIds];
    todoText = editing.todos.join('\n');
  }
  async function save(e: SubmitEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    // Reihenfolge des Katalogs beibehalten, gelöschte Produkte fallen weg
    const ids = app.products.map((p) => p.id).filter((id) => productIds.includes(id));
    const todos = todoText.split('\n').map((s) => s.trim()).filter(Boolean);
    await saveTemplate({ id: editing!.id, name: name.trim(), productIds: ids, todos });
    editing = undefined;
  }
  async function del() {
    await deleteItem('templates', editing!.id);
    editing = undefined;
  }
  const count = (t: Template) => t.productIds.filter((id) => app.products.some((p) => p.id === id)).length;
</script>

<header>
  <h1 class="page-title">Vorlagen</h1>
  <button class="btn primary" onclick={() => open()}><Plus size={16} strokeWidth={1.5} />Neue Vorlage</button>
</header>
<p class="hint">Eine Vorlage ist eine Auswahl aus deinen Produkten plus To-dos, z. B. Strand, Skiurlaub oder Wochenende bei Oma</p>

{#if app.templates.length}
  <ul class="card list">
    {#each app.templates as t (t.id)}
      <li>
        <span class="name">{t.name}</span>
        <span class="hint num">{count(t)} Produkte · {t.todos.length} To-dos</span>
        <button class="btn quiet" aria-label="{t.name} bearbeiten" onclick={() => open(t)}><Pencil size={16} strokeWidth={1.5} /></button>
      </li>
    {/each}
  </ul>
{:else}
  <div class="card empty">Noch keine Vorlagen. Du kannst eine neu anlegen oder in einer Reise „Als Vorlage speichern“ wählen</div>
{/if}

{#if editing}
  <Dialog open={true} title={editing.name ? 'Vorlage bearbeiten' : 'Neue Vorlage'} onclose={() => (editing = undefined)} wide>
    <form class="form" onsubmit={save}>
      <label class="field"><span>Name</span><input class="input" bind:value={name} placeholder="z. B. Strand" autocomplete="off" /></label>
      <div class="cats">
        {#each categories as c (c)}
          <fieldset>
            <legend>{c}</legend>
            {#each app.products.filter((p) => p.category === c) as p (p.id)}
              <label class="check"><input type="checkbox" value={p.id} bind:group={productIds} />{p.name}</label>
            {/each}
          </fieldset>
        {/each}
      </div>
      <label class="field"><span>To-dos, eins pro Zeile</span><textarea class="input" rows="4" bind:value={todoText}></textarea></label>
      <div class="actions">
        {#if app.templates.some((t) => t.id === editing!.id)}<button type="button" class="btn quiet danger" onclick={del}>Löschen</button>{/if}
        <span class="grow"></span>
        <button type="button" class="btn secondary" onclick={() => (editing = undefined)}>Abbrechen</button>
        <button type="submit" class="btn primary" disabled={!name.trim()}>Speichern</button>
      </div>
    </form>
  </Dialog>
{/if}

<style>
  header { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
  .hint { margin: 0; }
  .list { list-style: none; margin: 0; padding: 8px; }
  li { display: grid; grid-template-columns: 1fr auto 36px; align-items: center; gap: 16px; min-height: 48px; padding: 0 4px 0 12px; border-radius: 8px; }
  li:hover { background: rgba(31, 27, 22, 0.03); }
  .name { font: 400 22px/1.2 var(--serif); }
  .empty { padding: 24px; color: var(--t2); }
  .form { display: flex; flex-direction: column; gap: 16px; }
  .cats { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 16px; max-height: 44vh; overflow: auto; padding: 4px; }
  fieldset { border: 0; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
  legend { font-size: 13px; color: var(--t3); padding: 0; margin-bottom: 4px; }
  .check { display: flex; align-items: center; gap: 8px; min-height: 28px; color: var(--t2); cursor: pointer; }
  .check input { width: 16px; height: 16px; accent-color: var(--accent); }
  textarea { height: auto; padding: 8px 12px; resize: vertical; font: inherit; }
  .actions { display: flex; gap: 8px; flex-wrap: wrap; }
  .grow { flex: 1; }
</style>
