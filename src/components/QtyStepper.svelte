<script lang="ts">
  import { Minus, Plus } from 'lucide-svelte';

  let { value, label, onchange }: { value: number; label: string; onchange: (v: number) => void } = $props();
  let bump = $state(0);
  const set = (v: number) => { onchange(Math.max(0, v)); bump++; };
</script>

<div class="qty">
  <button aria-label="{label} weniger" onclick={() => set(value - 1)} disabled={value <= 0}><Minus size={14} strokeWidth={1.5} /></button>
  {#key bump}<output class="num" class:bump={bump > 0}>{value}</output>{/key}
  <button aria-label="{label} mehr" onclick={() => set(value + 1)}><Plus size={14} strokeWidth={1.5} /></button>
</div>

<style>
  .qty { display: flex; align-items: center; gap: 4px; }
  button {
    width: 28px; height: 28px; border-radius: 8px; display: grid; place-items: center; color: var(--t2); background: var(--card);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08), inset 0 0 0 1px var(--line);
    transition: transform 120ms var(--ease), color 150ms var(--ease);
  }
  button:hover:not(:disabled) { color: var(--t1); }
  button:active:not(:disabled) { transform: scale(0.92); }
  output { width: 28px; text-align: center; font: 500 14px/20px var(--sans); display: inline-block; }
  .bump { animation: bump 260ms var(--ease); }
  @media (max-width: 767px) { button { width: 36px; height: 36px; } }
  @keyframes bump { 40% { transform: translateY(-3px); color: var(--accent); } }
</style>
