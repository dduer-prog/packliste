<script lang="ts">
  import Dialog from '../components/Dialog.svelte';
  import { defaultTodos } from '../lib/domain/seed';
import { buildPositions, recompute, syncPersons, tripDays } from '../lib/domain/suggest';
  import { newId, type Trip } from '../lib/domain/types';
  import { app, go, saveTrip } from '../lib/state.svelte';

  let { trip, onclose }: { trip?: Trip; onclose: () => void } = $props();

  const t0 = trip;
  let name = $state(t0?.name ?? '');
  let destination = $state(t0?.destination ?? '');
  let start = $state(t0?.start ?? '');
  let end = $state(t0?.end ?? '');
  let manualDays = $state<number | string>(t0 && !t0.start ? t0.days : '');
  let personIds = $state<string[]>(t0 ? [...t0.personIds] : []);
  let wash = $state<number | string>(t0?.washFromDay ?? '');
  let templateId = $state(t0?.templateId ?? '');
  let askRecompute = $state<Trip | undefined>();

  let hasDates = $derived(!!start && !!end);
  let dateDays = $derived(hasDates ? tripDays(start, end) : null);
  let days = $derived(hasDates ? dateDays : Number.isInteger(Number(manualDays)) && Number(manualDays) >= 1 ? Number(manualDays) : null);
  let washOk = $derived(wash === '' || (Number.isInteger(Number(wash)) && Number(wash) >= 1));
  let valid = $derived(!!name.trim() && days !== null && washOk && (!!start === !!end));

  function draft(): Trip {
    return {
      id: t0?.id ?? newId(), name: name.trim(), destination: destination.trim() || undefined,
      start: hasDates ? start : undefined, end: hasDates ? end : undefined, days: days!,
      personIds: [...personIds], washFromDay: wash === '' ? undefined : Number(wash), templateId: templateId || undefined,
      bags: t0?.bags ?? [], positions: t0?.positions ?? [], todos: t0?.todos ?? [], celebrated: t0?.celebrated ?? false, updatedAt: Date.now(),
    };
  }

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (!valid) return;
    let t = draft();
    if (!t0) {
      const tpl = app.templates.find((x) => x.id === t.templateId);
      const products = tpl ? app.products.filter((p) => tpl.productIds.includes(p.id)) : app.products;
      t.positions = buildPositions(products, app.persons, t);
      t.todos = (tpl ? tpl.todos : defaultTodos).map((text) => ({ id: newId(), text, done: false }));
      await saveTrip(t);
      go('trip', t.id);
      onclose();
      return;
    }
    if (t.personIds.join() !== t0.personIds.join()) t = syncPersons(t, app.products, app.persons);
    if (t.days !== t0.days || t.washFromDay !== t0.washFromDay) {
      askRecompute = t;
      return;
    }
    await saveTrip(t);
    onclose();
  }

  async function finish(recalc: boolean) {
    const t = askRecompute!;
    await saveTrip(recalc ? recompute(t, app.products, app.persons) : t);
    onclose();
  }
</script>

<Dialog open={true} title={t0 ? 'Reise bearbeiten' : 'Neue Reise'} {onclose} wide>
  {#if askRecompute}
    <p class="ask">Die Dauer hat sich geändert. Sollen die Mengen neu vorgeschlagen werden? Von Hand geänderte Mengen bleiben, wie sie sind</p>
    <div class="actions">
      <span class="grow"></span>
      <button class="btn secondary" onclick={() => finish(false)}>Nur Daten ändern</button>
      <button class="btn primary" onclick={() => finish(true)}>Neu berechnen</button>
    </div>
  {:else}
    <form class="grid" onsubmit={submit}>
      <label class="field"><span>Name</span><input class="input" bind:value={name} placeholder="z. B. Ostsee" autocomplete="off" /></label>
      <label class="field"><span>Ziel</span><input class="input" bind:value={destination} placeholder="optional" autocomplete="off" /></label>
      <label class="field"><span>Start</span><input class="input" type="date" bind:value={start} /></label>
      <label class="field"><span>Ende</span><input class="input" type="date" bind:value={end} /></label>
      {#if hasDates}
        <p class="span info">
          {#if dateDays === null}<span class="error">Enddatum liegt vor dem Start</span>
          {:else}<span class="hint">{dateDays} {dateDays === 1 ? 'Tag' : 'Tage'}</span>{/if}
        </p>
      {:else}
        <label class="field"><span>Dauer in Tagen</span><input class="input" type="number" min="1" bind:value={manualDays} /></label>
        <p class="hint info">Ohne Daten einfach die Dauer eintragen</p>
      {/if}

      <fieldset class="span persons">
        <legend>Wer fährt mit</legend>
        {#each app.persons as p (p.id)}
          <label class="pill" class:on={personIds.includes(p.id)}><input type="checkbox" value={p.id} bind:group={personIds} />{p.name}</label>
        {:else}
          <span class="hint">Noch keine Personen angelegt. Du kannst sie später unter Personen ergänzen</span>
        {/each}
      </fieldset>

      <label class="field"><span>Waschen ab Tag</span><input class="input" type="number" min="1" bind:value={wash} placeholder="optional" /></label>
      {#if !t0 && app.templates.length}
        <label class="field"><span>Vorlage</span>
          <select class="input" bind:value={templateId}>
            <option value="">Alle Produkte</option>
            {#each app.templates as tp (tp.id)}<option value={tp.id}>{tp.name}</option>{/each}
          </select>
        </label>
      {/if}

      <div class="span actions">
        <span class="grow"></span>
        <button type="button" class="btn secondary" onclick={onclose}>Abbrechen</button>
        <button type="submit" class="btn primary" disabled={!valid}>{t0 ? 'Speichern' : 'Reise anlegen'}</button>
      </div>
    </form>
  {/if}
</Dialog>

<style>
  .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
  .span { grid-column: 1 / -1; }
  .info { margin: -8px 0 0; align-self: center; }
  .persons { border: 0; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: 8px; }
  legend { font-size: 13px; color: var(--t2); margin-bottom: 8px; padding: 0; }
  .pill {
    display: inline-flex; align-items: center; height: 36px; padding: 0 14px; border-radius: 10px; cursor: pointer; color: var(--t2);
    background: var(--card); box-shadow: var(--shadow-sm), inset 0 0 0 1px var(--line);
    transition: background-color 150ms var(--ease), color 150ms var(--ease), box-shadow 150ms var(--ease);
  }
  .pill input { position: absolute; opacity: 0; width: 1px; height: 1px; }
  .pill.on { background: var(--accent-soft); color: var(--accent); box-shadow: inset 0 0 0 1px rgba(154, 95, 106, 0.3); }
  .pill:has(input:focus-visible) { outline: 2px solid var(--accent); outline-offset: 2px; }
  .actions { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px; }
  .grow { flex: 1; }
  .ask { margin: 0; color: var(--t2); }
  @media (max-width: 767px) { .grid { grid-template-columns: 1fr; } }
</style>
