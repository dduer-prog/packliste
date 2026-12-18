<script lang="ts">
  import { runSparks } from '../lib/sparks';

  let { open, destination, count, people, onclose }: { open: boolean; destination?: string; count: number; people: number; onclose: () => void } = $props();

  const LINES = (dest?: string): [string, string][] => [
    ['Alles im Koffer', dest ? `Die ${dest} kann kommen` : 'Jetzt kann es losgehen'],
    ['Fertig gepackt', 'Jetzt nur noch losfahren'],
    ['Nichts vergessen', 'Habt eine wunderbare Reise'],
  ];
  const COLORS = ['#d4a9b0', '#ecd3d6', '#9a5f6a', '#e9d6b4'];

  let canvas = $state<HTMLCanvasElement>();
  let btn = $state<HTMLButtonElement>();
  let line = $state<[string, string]>(['', '']);
  let shown = $state(false);

  $effect(() => {
    if (!open) { shown = false; return; }
    const all = LINES(destination);
    line = all[Math.floor(Math.random() * all.length)];
    // ein Frame Verzögerung, damit die Übergänge vom Ausgangszustand starten
    const r = requestAnimationFrame(() => { shown = true; btn?.focus(); });
    const stop = matchMedia('(prefers-reduced-motion: reduce)').matches || !canvas ? () => {} : runSparks(canvas, COLORS);
    return () => { cancelAnimationFrame(r); stop(); };
  });
</script>

{#if open}
  <div class="finale" class:show={shown} role="dialog" aria-modal="true" aria-label="Fertig gepackt" tabindex="-1"
    onkeydown={(e) => e.key === 'Escape' && onclose()}>
    <div class="veil"></div>
    <canvas bind:this={canvas}></canvas>
    <div class="msg">
      <div class="stamp"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5 10 17 19 7" /></svg></div>
      <h2>{line[0]}</h2>
      <p>{line[1]} · {count} Positionen für {people} {people === 1 ? 'Person' : 'Personen'}</p>
      <button class="btn primary" bind:this={btn} onclick={onclose}>Gute Reise</button>
    </div>
  </div>
{/if}

<style>
  .finale { position: fixed; inset: 0; display: grid; place-items: center; z-index: 50; opacity: 0; transition: opacity 400ms var(--ease); }
  .finale.show { opacity: 1; }
  .veil { position: absolute; inset: 0; background: rgba(243, 239, 232, 0.5); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); }
  canvas { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 1; pointer-events: none; }
  .msg {
    position: relative; text-align: center; padding: 40px 48px; border-radius: 20px; background: rgba(253, 251, 247, 0.8); max-width: calc(100vw - 32px);
    box-shadow: 0 24px 64px -16px rgba(31, 27, 22, 0.25), inset 0 0 0 1px rgba(255, 255, 255, 0.7);
    transform: translateY(12px) scale(0.98); transition: transform 600ms var(--ease) 150ms;
  }
  .show .msg { transform: none; }
  .stamp {
    width: 56px; height: 56px; margin: 0 auto 16px; border-radius: 50%; display: grid; place-items: center; background: var(--ok);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.25), 0 6px 16px -4px rgba(63, 107, 78, 0.5);
  }
  .stamp svg {
    width: 28px; height: 28px; fill: none; stroke: #fff; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round;
    stroke-dasharray: 30; stroke-dashoffset: 30; transition: stroke-dashoffset 500ms var(--ease) 450ms;
  }
  .show .stamp svg { stroke-dashoffset: 0; }
  h2 { margin: 0 0 8px; font: 400 44px/1.05 var(--serif); }
  p { margin: 0 0 24px; color: var(--t2); font-size: 15px; }
</style>
