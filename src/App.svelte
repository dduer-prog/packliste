<script lang="ts">
  import { onMount } from 'svelte';
  import Sidebar from './components/Sidebar.svelte';
  import BackupView from './views/BackupView.svelte';
  import MobileView from './views/MobileView.svelte';
  import PersonsView from './views/PersonsView.svelte';
  import ProductsView from './views/ProductsView.svelte';
  import ReviewView from './views/ReviewView.svelte';
  import TemplatesView from './views/TemplatesView.svelte';
  import TodosView from './views/TodosView.svelte';
  import TripView from './views/TripView.svelte';
  import TripsView from './views/TripsView.svelte';
  import { requestPersist } from './lib/db';
  import { app, go, loadAll } from './lib/state.svelte';

  // Geteilter Link: direkt zu den empfangenen Listen, sonst volle App (auch auf dem Handy)
  if (location.hash.startsWith('#l=')) go('received');

  onMount(() => {
    loadAll();
    requestPersist();
  });
</script>

<div class="shell">
  <Sidebar />
  <main class="main">
    {#if app.loaded}
      {#key app.view + (app.tripId ?? '')}
        <div class="view">
          {#if app.view === 'products'}<ProductsView />
          {:else if app.view === 'persons'}<PersonsView />
          {:else if app.view === 'trip'}<TripView />
          {:else if app.view === 'templates'}<TemplatesView />
          {:else if app.view === 'todos'}<TodosView />
          {:else if app.view === 'review'}<ReviewView />
          {:else if app.view === 'backup'}<BackupView />
          {:else if app.view === 'received'}<MobileView />
          {:else}<TripsView />{/if}
        </div>
      {/key}
    {/if}
  </main>
</div>

<style>
  .shell { display: grid; grid-template-columns: 256px 1fr; min-height: 100vh; max-width: 1520px; margin: 0 auto; }
  .main { padding: 32px 32px 64px; min-width: 0; }
  .view { display: flex; flex-direction: column; gap: 24px; }
  /* Handy: Leiste unten statt Seitenleiste, Platz für die Leiste lassen */
  @media (max-width: 767px) {
    .shell { display: block; }
    .main { padding: 16px 16px calc(88px + env(safe-area-inset-bottom)); }
    .view { gap: 16px; }
  }
</style>
