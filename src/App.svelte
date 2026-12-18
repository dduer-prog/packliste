<script lang="ts">
  import { onMount } from 'svelte';
  import Sidebar from './components/Sidebar.svelte';
  import { requestPersist } from './lib/db';
  import { app, loadAll } from './lib/state.svelte';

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
          <h1 class="page-title">Packliste</h1>
        </div>
      {/key}
    {/if}
  </main>
</div>

<style>
  .shell { display: grid; grid-template-columns: 256px 1fr; min-height: 100vh; max-width: 1520px; margin: 0 auto; }
  .main { padding: 32px 32px 64px; min-width: 0; }
  .view { display: flex; flex-direction: column; gap: 24px; }
</style>
