<script lang="ts">
  import { Download, Upload } from 'lucide-svelte';
  import Dialog from '../components/Dialog.svelte';
  import { exportBackup, importBackup } from '../lib/backup';
  import { app, loadAll } from '../lib/state.svelte';

  let pending = $state<File | undefined>();
  let message = $state('');
  let error = $state('');
  let input = $state<HTMLInputElement>();

  async function download() {
    const blob = await exportBackup();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `packliste-sicherung-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    await loadAll();
    message = 'Sicherung gespeichert. Leg die Datei am besten in einen Cloud-Ordner';
  }

  function choose(e: Event) {
    error = message = '';
    pending = (e.currentTarget as HTMLInputElement).files?.[0];
  }
  async function replace() {
    const r = await importBackup(pending!);
    pending = undefined;
    if (input) input.value = '';
    if (r.ok) { await loadAll(); message = 'Sicherung geladen'; }
    else error = r.reason;
  }
  const counts = $derived(`${app.trips.length} Reisen · ${app.products.length} Produkte · ${app.persons.length} Personen · ${app.templates.length} Vorlagen`);
</script>

<header>
  <h1 class="page-title">Sicherung</h1>
  <p class="hint">Alle Daten liegen nur in diesem Browser. Eine Sicherungsdatei schützt vor Verlust und bringt die Daten auf einen anderen Computer</p>
</header>

<div class="grid">
  <section class="card box">
    <h2>Sichern</h2>
    <p class="hint num">{counts}</p>
    <button class="btn primary" onclick={download}><Download size={16} strokeWidth={1.5} />Sicherung herunterladen</button>
  </section>
  <section class="card box">
    <h2>Wiederherstellen</h2>
    <p class="hint">Ersetzt alle Daten hier durch den Stand aus der Datei</p>
    <label class="btn secondary file">
      <Upload size={16} strokeWidth={1.5} />Sicherung laden
      <input bind:this={input} type="file" accept="application/json,.json" aria-label="Sicherung laden" onchange={choose} />
    </label>
  </section>
</div>

{#if message}<p class="ok" aria-live="polite">{message}</p>{/if}
{#if error}<p class="error" role="alert">{error}</p>{/if}

{#if pending}
  <Dialog open={true} title="Alle aktuellen Daten ersetzen?" onclose={() => (pending = undefined)}>
    <p class="ask">Reisen, Produkte, Personen und Vorlagen in diesem Browser werden durch „{pending.name}“ ersetzt. Das lässt sich nicht rückgängig machen</p>
    <div class="actions">
      <button class="btn secondary" onclick={() => (pending = undefined)}>Abbrechen</button>
      <button class="btn primary" onclick={replace}>Ersetzen</button>
    </div>
  </Dialog>
{/if}

<style>
  header { display: flex; flex-direction: column; gap: 8px; }
  .hint { margin: 0; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px; }
  .box { display: flex; flex-direction: column; align-items: flex-start; gap: 12px; padding: 24px; }
  h2 { margin: 0; font: 400 26px/1.1 var(--serif); }
  .file { position: relative; cursor: pointer; }
  .file input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
  .file:has(input:focus-visible) { outline: 2px solid var(--accent); outline-offset: 2px; }
  .ok { margin: 0; color: var(--ok); }
  .error { margin: 0; }
  .ask { margin: 0 0 16px; color: var(--t2); }
  .actions { display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap; }
</style>
