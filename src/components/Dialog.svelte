<script lang="ts">
  import { X } from 'lucide-svelte';
  import type { Snippet } from 'svelte';

  let { open, title, onclose, children, wide = false }: { open: boolean; title: string; onclose: () => void; children: Snippet; wide?: boolean } = $props();
  let el = $state<HTMLDialogElement>();

  $effect(() => {
    if (!el) return;
    if (open && !el.open) el.showModal?.() ?? el.setAttribute('open', '');
    if (!open && el.open) el.close?.() ?? el.removeAttribute('open');
  });
</script>

<!-- natives <dialog>: Fokus bleibt im Dialog, Esc schließt -->
<dialog bind:this={el} class:wide aria-label={title} oncancel={(e) => { e.preventDefault(); onclose(); }}
  onclick={(e) => { if (e.target === el) onclose(); }}>
  {#if open}
    <div class="inner">
      <header>
        <h2>{title}</h2>
        <button class="close btn quiet" aria-label="Schließen" onclick={onclose}><X size={16} strokeWidth={1.5} /></button>
      </header>
      {@render children()}
    </div>
  {/if}
</dialog>

<style>
  dialog {
    width: min(480px, calc(100vw - 32px)); padding: 0; border: 0; border-radius: 20px; color: var(--t1);
    background: rgba(253, 251, 247, 0.86); backdrop-filter: blur(20px) saturate(1.2); -webkit-backdrop-filter: blur(20px) saturate(1.2);
    box-shadow: 0 24px 64px -16px rgba(31, 27, 22, 0.25), inset 0 0 0 1px rgba(255, 255, 255, 0.7);
  }
  dialog.wide { width: min(640px, calc(100vw - 32px)); }
  dialog[open] { animation: pop 300ms var(--ease); }
  dialog::backdrop { background: rgba(31, 27, 22, 0.18); backdrop-filter: blur(4px); }
  .inner { padding: 24px; display: flex; flex-direction: column; gap: 16px; }
  header { display: flex; align-items: center; justify-content: space-between; }
  h2 { font: 400 28px/1.1 var(--serif); }
  @keyframes pop { from { opacity: 0; transform: translateY(8px) scale(0.98); } }
  /* Handy: Blatt von unten über die ganze Breite */
  @media (max-width: 767px) {
    dialog, dialog.wide {
      width: 100vw; max-width: 100vw; max-height: calc(100dvh - 24px); margin: auto 0 0; border-radius: 20px 20px 0 0; overflow-y: auto;
    }
    dialog[open] { animation: sheet 320ms var(--ease); }
    .inner { padding: 20px 16px calc(20px + env(safe-area-inset-bottom)); }
    h2 { font-size: 24px; }
    .close { width: 44px; height: 44px; justify-content: center; }
  }
  @keyframes sheet { from { transform: translateY(100%); } }
</style>
