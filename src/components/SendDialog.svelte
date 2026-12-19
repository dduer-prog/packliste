<script lang="ts">
  import { Copy, Share2 } from 'lucide-svelte';
  import QRCode from 'qrcode';
  import { encodeSnapshot, LINK_WARN_LENGTH, shareUrl, toSnapshot } from '../lib/share/codec';
  import type { Trip } from '../lib/domain/types';
  import { app } from '../lib/state.svelte';
  import Dialog from './Dialog.svelte';

  let { trip, onclose }: { trip: Trip; onclose: () => void } = $props();

  let url = $state('');
  let qr = $state<string | null>(null);
  let copied = $state(false);
  const canShare = typeof navigator.share === 'function';

  $effect(() => {
    let live = true;
    encodeSnapshot(toSnapshot(trip, app.persons)).then(async (code) => {
      if (!live) return;
      url = shareUrl(code);
      // SVG statt Canvas: läuft überall; sehr lange Links passen in keinen QR-Code
      qr = await QRCode.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'L', color: { dark: '#1f1b16', light: '#fdfbf7' } })
        .then((svg) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`)
        .catch(() => null);
    });
    return () => (live = false);
  });

  async function copy() {
    await navigator.clipboard.writeText(url);
    copied = true;
    setTimeout(() => (copied = false), 2000);
  }
  const share = () => navigator.share({ title: `Packliste ${trip.name}`, url }).catch(() => {});
</script>

<Dialog open={true} title="Aufs Handy senden" {onclose}>
  <div class="send">
    <div class="qr">
      {#if qr}<img src={qr} alt="QR-Code" width="288" height="288" />
      {:else if url}<p class="hint">Die Liste ist zu lang für einen QR-Code. Kopiere oder teile den Link</p>
      {:else}<span class="hint">Link wird erstellt</span>{/if}
    </div>
    <ol class="steps">
      <li>Mit der Handy-Kamera den Code scannen oder den Link schicken</li>
      <li>Die Liste öffnet sich im Browser und lässt sich dort abhaken</li>
      <li>Ändert sich etwas, einfach neu senden. Die Häkchen auf dem Handy bleiben</li>
    </ol>
    <input class="input mono" readonly value={url} aria-label="Link zur Liste" onfocus={(e) => e.currentTarget.select()} />
    {#if url.length > LINK_WARN_LENGTH}
      <p class="warn">Der Link ist sehr lang. Manche Messenger kürzen ihn, dann lieber per Mail oder AirDrop schicken</p>
    {/if}
    <div class="actions">
      {#if canShare}<button class="btn secondary" onclick={share} disabled={!url}><Share2 size={16} strokeWidth={1.5} />Teilen</button>{/if}
      <button class="btn primary" onclick={copy} disabled={!url}><Copy size={16} strokeWidth={1.5} />Link kopieren</button>
    </div>
    <p class="status" aria-live="polite">{copied ? 'Kopiert' : ''}</p>
  </div>
</Dialog>

<style>
  .send { display: flex; flex-direction: column; gap: 16px; }
  .qr { display: grid; place-items: center; min-height: 304px; border-radius: 12px; background: var(--card); box-shadow: inset 0 0 0 1px var(--line); padding: 8px; text-align: center; }
  .qr img { display: block; image-rendering: pixelated; }
  .steps { margin: 0; padding-left: 20px; color: var(--t2); display: flex; flex-direction: column; gap: 4px; }
  .input { font-size: 12px; }
  .warn { margin: 0; color: var(--danger); font-size: 13px; }
  .actions { display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap; }
  .status { margin: -8px 0 0; min-height: 16px; text-align: right; font-size: 13px; color: var(--ok); }
</style>
