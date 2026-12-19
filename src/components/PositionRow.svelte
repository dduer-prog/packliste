<script lang="ts">
  import { Trash2 } from 'lucide-svelte';
  import type { Snippet } from 'svelte';
  import type { Position } from '../lib/domain/types';
  import CheckBox from './CheckBox.svelte';
  import QtyStepper from './QtyStepper.svelte';

  let { pos, who, bags, compact = false, ontoggle, onqty, onbag, onremove, note }: {
    pos: Position; who: string; bags: string[]; compact?: boolean;
    ontoggle: () => void; onqty: (q: number) => void; onbag: (b: string) => void; onremove: () => void; note?: Snippet;
  } = $props();
  const listId = `bags-${pos.id}`;
</script>

<div class="row" class:done={pos.checked} class:compact>
  <CheckBox checked={pos.checked} label="{pos.name} abhaken" onchange={ontoggle} />
  <div class="name">
    <span>{pos.name}</span>
    <small>
      {#if pos.ruleText}Vorschlag <b class="num">{pos.suggested}</b> · {pos.ruleText}{:else}eigene Position{/if}
    </small>
    {#if note}{@render note()}{/if}
  </div>
  {#if !compact}
    <span class="who">{who}</span>
    <input class="bag mono" list={listId} value={pos.bag ?? ''} placeholder="Gepäck" role="combobox" aria-label="{pos.name} Gepäckstück"
      onchange={(e) => onbag(e.currentTarget.value.trim())} />
    <datalist id={listId}>{#each bags as b (b)}<option value={b}></option>{/each}</datalist>
  {/if}
  <QtyStepper value={pos.qty} label={pos.name} onchange={onqty} />
  <button class="del btn quiet" aria-label="{pos.name} entfernen" onclick={onremove}><Trash2 size={14} strokeWidth={1.5} /></button>
</div>

<style>
  .row {
    display: grid; grid-template-columns: 24px 1fr 72px 112px auto 28px; align-items: center; gap: 12px;
    min-height: 44px; padding: 4px 4px 4px 12px; border-radius: 8px; transition: background-color 150ms var(--ease);
  }
  .row.compact { grid-template-columns: 24px 1fr auto 28px; }
  .row:hover { background: rgba(31, 27, 22, 0.03); }
  .name { display: flex; flex-direction: column; min-width: 0; }
  .name span { transition: color 200ms var(--ease); overflow-wrap: anywhere; }
  small { font-size: 12px; line-height: 16px; color: var(--t3); }
  small b { font-weight: 500; color: var(--accent); }
  .done .name span { color: var(--t3); text-decoration: line-through; text-decoration-color: rgba(31, 27, 22, 0.3); }
  .who { font-size: 12px; color: var(--t3); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .bag {
    width: 100%; height: 24px; padding: 0 6px; border: 0; border-radius: 4px; background: var(--raised); color: var(--t2);
  }
  .bag:focus { outline: none; box-shadow: inset 0 0 0 1.5px var(--accent); }
  .bag::placeholder { color: var(--t3); }
  .del { width: 28px; padding: 0; opacity: 0; transition: opacity 150ms var(--ease), color 150ms var(--ease); }
  .row:hover .del, .del:focus-visible { opacity: 1; }
  @media (hover: none) { .del { opacity: 1; } }
  /* Handy: wer und Gepäck in die Unterzeile, Löschen immer sichtbar */
  @media (max-width: 767px) {
    .row, .row.compact { grid-template-columns: 24px 1fr auto 36px; gap: 4px 10px; padding: 6px 0 6px 8px; }
    .row:not(.compact) .who { grid-row: 2; grid-column: 2; }
    .row:not(.compact) .bag { grid-row: 2; grid-column: 3 / 5; width: 120px; height: 28px; justify-self: end; }
    .del { width: 36px; height: 36px; opacity: 1; }
  }
</style>
