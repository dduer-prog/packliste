<script lang="ts">
  import { Calendar, Users, WashingMachine } from 'lucide-svelte';
  import type { Snippet } from 'svelte';
  import type { Person, Trip } from '../lib/domain/types';
  import { progress } from '../lib/domain/progress';
  import ProgressRing from './ProgressRing.svelte';

  let { trip, persons, children }: { trip: Trip; persons: Person[]; children?: Snippet } = $props();
  const de = (iso?: string) => (iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : '');
  let names = $derived(
    persons.filter((p) => trip.personIds.includes(p.id)).map((p) => p.name).join(', '),
  );
  let p = $derived(progress(trip.positions));
</script>

<section class="tag rise">
  <div class="body">
    <div class="k mono">
      {#if trip.destination}<span>{trip.destination}</span>{/if}
      {#if trip.start}<span>{de(trip.start)}–{de(trip.end)}</span>{/if}
    </div>
    <h1>{trip.name}</h1>
    <div class="meta">
      <span><Calendar size={16} strokeWidth={1.5} />{trip.days} {trip.days === 1 ? 'Tag' : 'Tage'}</span>
      {#if names}<span><Users size={16} strokeWidth={1.5} />{names}</span>{/if}
      {#if trip.washFromDay}<span><WashingMachine size={16} strokeWidth={1.5} />Waschen ab Tag {trip.washFromDay}</span>{/if}
    </div>
    {#if children}<div class="actions">{@render children()}</div>{/if}
  </div>
  <div class="ring"><ProgressRing done={p.done} total={p.total} /></div>
</section>

<style>
  .tag {
    position: relative; display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 24px;
    padding: 28px 32px 28px 72px; background: var(--card); border-radius: 16px;
    clip-path: polygon(32px 0, 100% 0, 100% 100%, 32px 100%, 0 calc(100% - 32px), 0 32px);
    box-shadow: var(--shadow-float);
  }
  /* Öse des Kofferanhängers */
  .tag::before {
    content: ''; position: absolute; left: 28px; top: 50%; width: 16px; height: 16px; margin-top: -8px; border-radius: 50%;
    background: var(--bg); box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.15), 0 0 0 3px var(--brass);
  }
  .k { display: flex; gap: 16px; min-height: 16px; }
  h1 { margin: 8px 0; font: 400 48px/1.04 var(--serif); letter-spacing: -0.01em; }
  .meta { display: flex; gap: 16px; flex-wrap: wrap; color: var(--t2); }
  .meta span { display: flex; align-items: center; gap: 6px; }
  .actions { display: flex; gap: 8px; margin-top: 16px; flex-wrap: wrap; }
  @media (max-width: 767px) {
    .tag { padding: 20px 20px 20px 56px; gap: 16px; }
    .tag::before { left: 20px; }
    h1 { font-size: 36px; padding-right: 72px; }
    /* Ring klein oben rechts, Knöpfe bekommen die volle Breite */
    .tag { grid-template-columns: 1fr; }
    .ring { position: absolute; top: 12px; right: 12px; transform: scale(0.6); transform-origin: top right; }
    .actions > :global(.btn) { flex: 1 1 auto; }
  }
</style>
