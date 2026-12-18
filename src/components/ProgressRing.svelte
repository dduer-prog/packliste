<script lang="ts">
  let { done, total, size = 96 }: { done: number; total: number; size?: number } = $props();
  const R = 42;
  const C = 2 * Math.PI * R;
  let pct = $derived(total ? Math.round((done / total) * 100) : 0);
</script>

<div class="ring" style:width="{size}px" style:height="{size}px" role="img" aria-label="{done} von {total} gepackt">
  <svg viewBox="0 0 96 96">
    <circle class="bg" cx="48" cy="48" r={R} />
    <circle class="fg" cx="48" cy="48" r={R} stroke-dasharray={C} stroke-dashoffset={C * (1 - (total ? done / total : 0))} />
  </svg>
  <div class="v">
    <div><b class="num">{pct} %</b><small class="num">{done} von {total}</small></div>
  </div>
</div>

<style>
  .ring { position: relative; flex: none; }
  svg { width: 100%; height: 100%; transform: rotate(-90deg); }
  circle { fill: none; stroke-width: 6; }
  .bg { stroke: var(--raised); }
  .fg { stroke: var(--accent); stroke-linecap: round; transition: stroke-dashoffset 500ms var(--ease); }
  .v { position: absolute; inset: 0; display: grid; place-items: center; text-align: center; }
  b { display: block; font: 500 22px/1 var(--sans); }
  small { display: block; margin-top: 2px; font: 400 12px/16px var(--mono); color: var(--t3); }
</style>
