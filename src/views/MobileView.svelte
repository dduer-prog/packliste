<script lang="ts">
  import { ChevronLeft, ClipboardPaste } from 'lucide-svelte';
  import { onMount } from 'svelte';
  import Finale from '../components/Finale.svelte';
  import ProgressRing from '../components/ProgressRing.svelte';
  import { decodeSnapshot, type Snapshot } from '../lib/share/codec';
  import { listReceived, saveReceived, updateReceived } from '../lib/share/received';

  let lists = $state<Snapshot[]>([]);
  let current = $state<Snapshot | undefined>();
  let error = $state('');
  let party = $state(false);

  async function importCode(code: string) {
    error = '';
    try {
      current = await saveReceived(await decodeSnapshot(code));
      lists = await listReceived();
    } catch {
      error = 'Dieser Link ist unvollständig';
    }
  }

  onMount(async () => {
    lists = await listReceived();
    const m = location.hash.match(/^#l=(.+)$/);
    if (m) {
      // Hash sofort entfernen: Neuladen soll nicht erneut importieren
      history.replaceState(null, '', location.pathname + location.search);
      await importCode(m[1]);
    }
  });

  async function paste() {
    error = '';
    const text = await navigator.clipboard?.readText().catch(() => '') ?? '';
    const m = text.match(/#l=([A-Za-z0-9_-]+)/);
    if (m) await importCode(m[1]);
    else error = 'In der Zwischenablage ist kein Packlisten-Link';
  }

  function toggle(kind: 'items' | 'todos', id: string) {
    const s = $state.snapshot(current!) as Snapshot;
    if (kind === 'items') { const i = s.items.find((x) => x.id === id)!; i.checked = !i.checked; }
    else { const d = s.todos.find((x) => x.id === id)!; d.done = !d.done; }
    const was = current!.items.every((i) => i.checked);
    current = s;
    if (!was && s.items.length && s.items.every((i) => i.checked)) party = true;
    lists = lists.map((l) => (l.tripId === s.tripId ? s : l));
    updateReceived(s);
  }

  const who = (s: Snapshot, id: string) => (id === 'family' ? 'Familie' : (s.persons.find((p) => p.id === id)?.name ?? ''));
  const de = (iso?: string) => (iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.` : '');
  let groups = $derived.by(() => {
    if (!current) return [];
    const cats = [...new Set(current.items.map((i) => i.category))];
    // abgehakte ans Ende der Kategorie, sonst Reihenfolge vom PC
    return cats.map((c) => ({ c, items: current!.items.filter((i) => i.category === c).sort((a, b) => Number(a.checked) - Number(b.checked)) }));
  });
  let done = $derived(current ? current.items.filter((i) => i.checked).length : 0);
</script>

<div class="mobile">
  {#if error}<p class="error card" role="alert">{error}</p>{/if}

  {#if current}
    <button class="btn quiet back" onclick={() => (current = undefined)}><ChevronLeft size={18} strokeWidth={1.5} />Alle Listen</button>
    <header class="head card">
      <div>
        <p class="mono meta">{current.destination ?? ''} {current.start ? `${de(current.start)}–${de(current.end)}` : `${current.days} Tage`}</p>
        <h1>{current.name}</h1>
      </div>
      <ProgressRing done={done} total={current.items.length} />
    </header>

    {#each groups as g (g.c)}
      <section class="card group" aria-label={g.c}>
        <h2>{g.c}</h2>
        {#each g.items as i (i.id)}
          <button class="row" class:done={i.checked} aria-pressed={i.checked} onclick={() => toggle('items', i.id)}>
            <span class="box" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5 10 17 19 7" /></svg></span>
            <span class="name">{i.name}<small>{who(current, i.personId)}{i.bag ? ` · ${i.bag}` : ''}</small></span>
            <span class="qty num">{i.qty}</span>
          </button>
        {/each}
      </section>
    {/each}

    {#if current.todos.length}
      <section class="card group" aria-label="Vor der Abfahrt">
        <h2>Vor der Abfahrt</h2>
        {#each current.todos as d (d.id)}
          <button class="row" class:done={d.done} aria-pressed={d.done} onclick={() => toggle('todos', d.id)}>
            <span class="box" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5 10 17 19 7" /></svg></span>
            <span class="name">{d.text}</span>
          </button>
        {/each}
      </section>
    {/if}
    <Finale open={party} destination={current.destination} count={current.items.length} people={current.persons.length} onclose={() => (party = false)} />
  {:else}
    <header class="top">
      <h1 class="page-title">Empfangene Listen</h1>
      <button class="btn secondary" onclick={paste}><ClipboardPaste size={16} strokeWidth={1.5} />Link einfügen</button>
    </header>
    {#each lists as l (l.tripId)}
      <button class="card list" onclick={() => (current = l)}>
        <span class="lname">{l.name}</span>
        <span class="hint num">{l.items.filter((i) => i.checked).length} von {l.items.length} gepackt</span>
      </button>
    {/each}
    <div class="card guide">
      <h2>So kommt die Liste aufs Handy</h2>
      <ol>
        <li>Am Computer in der Reise auf „Aufs Handy senden“ tippen</li>
        <li>Code mit der Kamera scannen oder den Link öffnen</li>
        <li>Für schnellen Zugriff in Safari: Teilen → Zum Home-Bildschirm</li>
      </ol>
      <p class="hint">Hast du den Link in der Home-Bildschirm-App geöffnet und siehst nichts? Link kopieren und hier „Link einfügen“ tippen</p>
    </div>
  {/if}
</div>

<style>
  .mobile { max-width: 560px; width: 100%; margin: 0 auto; padding: 0 0 16px; display: flex; flex-direction: column; gap: 16px; }
  .error { margin: 0; padding: 12px 16px; color: var(--danger); }
  .back { align-self: flex-start; padding-left: 4px; }
  .head { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 20px; }
  .meta { margin: 0 0 4px; font-size: 12px; color: var(--t3); }
  h1 { margin: 0; font: 400 36px/1.05 var(--serif); }
  .group { padding: 8px; }
  h2 { margin: 0; padding: 12px 12px 4px; font: 500 15px/20px var(--sans); }
  .row {
    display: grid; grid-template-columns: 24px 1fr auto; align-items: center; gap: 12px; width: 100%; min-height: 52px;
    padding: 4px 12px; border-radius: 8px; text-align: left; transition: background-color 150ms var(--ease);
  }
  .row:active { background: rgba(31, 27, 22, 0.05); }
  /* Kästchen als Bild: die ganze Zeile ist der Knopf (kein Knopf im Knopf) */
  .box {
    width: 24px; height: 24px; border-radius: 8px; display: grid; place-items: center; background: var(--bg);
    box-shadow: inset 1px 1px 2px rgba(31, 27, 22, 0.18), inset -1px -1px 1px rgba(255, 255, 255, 0.9);
    transition: background-color 200ms var(--ease), box-shadow 200ms var(--ease);
  }
  .box svg { width: 60%; height: 60%; fill: none; stroke: #fff; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 20; stroke-dashoffset: 20; transition: stroke-dashoffset 260ms var(--ease) 60ms; }
  .done .box { background: var(--ok); box-shadow: 0 1px 2px rgba(0, 0, 0, 0.15); }
  .done .box svg { stroke-dashoffset: 0; }
  .name { display: flex; flex-direction: column; font-size: 16px; }
  small { font-size: 12px; color: var(--t3); }
  .done .name { color: var(--t3); text-decoration: line-through; text-decoration-color: rgba(31, 27, 22, 0.3); }
  .qty { font: 500 16px/1 var(--sans); color: var(--t2); }
  .top { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  .list { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; padding: 16px 20px; min-height: 64px; text-align: left; }
  .lname { font: 400 24px/1.1 var(--serif); }
  .guide { padding: 20px; }
  .guide h2 { padding: 0 0 8px; }
  .guide ol { margin: 0 0 12px; padding-left: 20px; color: var(--t2); display: flex; flex-direction: column; gap: 4px; }
  .guide .hint { margin: 0; }
</style>
