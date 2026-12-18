<script lang="ts">
  let { checked, label, onchange, size = 24 }: { checked: boolean; label: string; onchange: () => void; size?: number } = $props();
</script>

<button class="check" class:on={checked} style:--s="{size}px" aria-label={label} aria-pressed={checked} onclick={onchange}>
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5 10 17 19 7" /></svg>
</button>

<style>
  .check {
    width: var(--s); height: var(--s); flex: none; border-radius: 8px; display: grid; place-items: center; background: var(--bg);
    box-shadow: inset 1px 1px 2px rgba(31, 27, 22, 0.18), inset -1px -1px 1px rgba(255, 255, 255, 0.9);
    transition: background-color 200ms var(--ease), box-shadow 200ms var(--ease), transform 140ms var(--ease);
  }
  .check:active { transform: scale(0.9); }
  svg {
    width: 60%; height: 60%; fill: none; stroke: #fff; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round;
    stroke-dasharray: 20; stroke-dashoffset: 20; transition: stroke-dashoffset 260ms var(--ease) 60ms;
  }
  .on { background: var(--ok); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2), 0 1px 2px rgba(0, 0, 0, 0.15); }
  .on svg { stroke-dashoffset: 0; }
</style>
