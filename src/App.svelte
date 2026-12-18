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
  import { app, loadAll } from './lib/state.svelte';

  // Handy: geteilter Link oder schmaler Bildschirm. Fest beim Start, kein Wechsel mitten in der Arbeit
  const mobile = location.hash.startsWith('#l=') || matchMedia('(max-width: 767px)').matches;

  onMount(() => {
    loadAll();
    requestPersist();
  });
</script>

{#if mobile}
  <MobileView />
{:else}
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
          {:else}<TripsView />{/if}
        </div>
      {/key}
    {/if}
  </main>
</div>
{/if}

<style>
  .shell { display: grid; grid-template-columns: 256px 1fr; min-height: 100vh; max-width: 1520px; margin: 0 auto; }
  .main { padding: 32px 32px 64px; min-width: 0; }
  .view { display: flex; flex-direction: column; gap: 24px; }
</style>
