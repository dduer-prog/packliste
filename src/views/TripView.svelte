<script lang="ts">
  import { BookmarkPlus, Copy, Pencil, Send, Trash2 } from 'lucide-svelte';
  import AddPosition from '../components/AddPosition.svelte';
  import Finale from '../components/Finale.svelte';
  import PackList from '../components/PackList.svelte';
  import SendDialog from '../components/SendDialog.svelte';
  import TodoList from '../components/TodoList.svelte';
  import TripTag from '../components/TripTag.svelte';
  import { isComplete } from '../lib/domain/progress';
  import { newId, type Position, type Trip } from '../lib/domain/types';
  import { app, currentTrip, deleteItem, go, saveTemplate, saveTrip } from '../lib/state.svelte';
  import TripEditor from './TripEditor.svelte';

  let trip = $derived(currentTrip());
  let editing = $state(false);
  let sending = $state(false);
  let adding = $state(false);
  let confirmDelete = $state(false);

  async function duplicate() {
    const t: Trip = $state.snapshot(trip!) as Trip;
    const copy: Trip = {
      ...t, id: newId(), name: `${t.name} (Kopie)`, celebrated: false, start: undefined, end: undefined,
      positions: t.positions.map((p) => ({ ...p, id: newId(), checked: false, review: undefined })),
      todos: t.todos.map((d) => ({ ...d, id: newId(), done: false })),
    };
    await saveTrip(copy);
    go('trip', copy.id);
  }
  // Hinweis aus dem letzten Rückblick, bis die Menge von Hand geändert wurde
  const hint = (p: Position) => {
    const r = app.products.find((x) => x.id === p.productId)?.lastReview;
    if (!r || r.tripId === trip?.id || p.manual) return null;
    const d = r.missing - r.unused;
    return d ? { d, text: d > 0 ? `Letztes Mal ${d} zu wenig` : `Letztes Mal ${-d} unbenutzt` } : null;
  };
  function applyHint(p: Position, d: number) {
    const t = $state.snapshot(trip!) as Trip;
    const x = t.positions.find((y) => y.id === p.id)!;
    x.qty = Math.max(0, x.qty + d);
    x.manual = true;
    change(t);
  }
  let party = $state(false);
  // Feier genau einmal pro vollständigem Abhaken; To-dos zählen nicht mit
  function change(t: Trip) {
    const done = isComplete(t.positions);
    if (done && !t.celebrated) party = true;
    t.celebrated = done && (t.celebrated || party);
    return saveTrip(t);
  }
  let savedTpl = $state(false);
  async function asTemplate() {
    const t = trip!;
    const productIds = [...new Set(t.positions.map((p) => p.productId).filter((id): id is string => !!id))];
    await saveTemplate({ id: newId(), name: t.name, productIds, todos: t.todos.map((d) => d.text) });
    savedTpl = true;
  }
  async function del() {
    await deleteItem('trips', trip!.id);
    go('trips');
  }
</script>

{#if trip}
  <TripTag {trip} persons={app.persons}>
    <button class="btn primary" onclick={() => (sending = true)}><Send size={16} strokeWidth={1.5} />Aufs Handy senden</button>
    <button class="btn secondary" aria-label="Reise bearbeiten" onclick={() => (editing = true)}><Pencil size={16} strokeWidth={1.5} />Bearbeiten</button>
    <button class="btn secondary" onclick={duplicate}><Copy size={16} strokeWidth={1.5} />Nochmal so</button>
    <button class="btn secondary" onclick={asTemplate} disabled={savedTpl}><BookmarkPlus size={16} strokeWidth={1.5} />{savedTpl ? 'Vorlage gespeichert' : 'Als Vorlage speichern'}</button>
    <button class="btn quiet danger" aria-label="Reise löschen" title="Reise löschen" onclick={() => (confirmDelete = true)}><Trash2 size={16} strokeWidth={1.5} /></button>
  </TripTag>

  {#if confirmDelete}
    <div class="card confirm" role="alert">
      <span>„{trip.name}“ mit allen Häkchen löschen?</span>
      <button class="btn secondary" onclick={() => (confirmDelete = false)}>Behalten</button>
      <button class="btn primary" onclick={del}>Löschen</button>
    </div>
  {/if}

  <PackList {trip} persons={app.persons} onchange={change} onadd={() => (adding = true)}>
    {#snippet rowNote(p)}
      {@const h = hint(p)}
      {#if h}<span class="note">{h.text} <button class="link" onclick={() => applyHint(p, h.d)}>übernehmen</button></span>{/if}
    {/snippet}
  </PackList>

  <TodoList {trip} />

  <Finale open={party} destination={trip.destination} count={trip.positions.length} people={trip.personIds.length} onclose={() => (party = false)} />

  {#if sending}<SendDialog {trip} onclose={() => (sending = false)} />{/if}
  {#if editing}<TripEditor {trip} onclose={() => (editing = false)} />{/if}
  {#if adding}
    <AddPosition {trip} onclose={() => (adding = false)}
      onadd={(list) => saveTrip({ ...($state.snapshot(trip) as Trip), positions: [...trip!.positions, ...list] })} />
  {/if}
{:else}
  <p class="hint">Diese Reise gibt es nicht mehr</p>
{/if}

<style>
  .confirm { display: flex; align-items: center; gap: 12px; padding: 12px 16px; }
  .confirm span { flex: 1; }
  .note { font-size: 12px; line-height: 16px; color: var(--accent); }
  .link { color: var(--accent); text-decoration: underline; text-underline-offset: 2px; font-size: 12px; }
  .link:hover { color: var(--accent-press, #85505a); }
</style>
