<script lang="ts">
import { HOME_CRM_CARD, HOME_HR_CARD, HOME_INTRO } from '#lib/copy.ts'

const REPO = 'https://github.com/build-great-products/rough-examples'
</script>

<svelte:head>
  <title>Rough examples</title>
  <meta name="description" content="Example apps that show how to add Rough Features to a SaaS product.">
</svelte:head>

<main class="home">
  <h1>Rough examples</h1>
  {#each HOME_INTRO as paragraph, index (index)}
    <p>{paragraph}</p>
  {/each}

  <ul class="apps" role="list">
    <li class="app">
      <h2><a href="/crm">CRM</a></h2>
      <p>{HOME_CRM_CARD}</p>
      <p class="links">
        <a class="primary" href="/crm">Open the CRM</a>
        <a href="{REPO}/blob/main/src/lib/crm/CAPABILITIES.md">CAPABILITIES.md</a>
        <a href="{REPO}/tree/main/src/lib/crm">Source</a>
      </p>
    </li>
    <li class="app">
      <h2><a href="/hr">HR</a></h2>
      <p>{HOME_HR_CARD}</p>
      <p class="links">
        <a class="primary" href="/hr">Open the HR app</a>
        <a href="{REPO}/blob/main/src/lib/hr/CAPABILITIES.md">CAPABILITIES.md</a>
        <a href="{REPO}/tree/main/src/lib/hr">Source</a>
      </p>
    </li>
    <li class="app soon">
      <h2>Helpdesk</h2>
      <p class="muted">Coming later.</p>
    </li>
    <li class="app soon">
      <h2>Project tracker</h2>
      <p class="muted">Coming later.</p>
    </li>
  </ul>

  <p class="foot">
    <a href={REPO}>GitHub</a> · <a href="https://rough.app/docs">Rough docs</a> · MIT licence
  </p>
</main>

<style>
.home {
  max-width: 760px;
  margin: 0 auto;
  padding: 48px 20px 96px;
}

h1 {
  margin: 0 0 20px;
  font-size: 2rem;
}

.home > p {
  margin: 0 0 14px;
  font-size: 1.05rem;
  line-height: 1.6;
}

.apps {
  display: grid;
  gap: 14px;
  margin: 32px 0;
  padding: 0;
}

.app {
  padding: 20px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: #fff;
}

.app h2 {
  margin: 0 0 8px;
  font-size: 1.2rem;
}

.app h2 a {
  color: inherit;
  text-decoration: none;
}

.app p {
  margin: 0;
  line-height: 1.55;
}

.soon {
  background: transparent;
  border-style: dashed;
}

.links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
  margin-top: 14px !important;
}

.links a {
  color: #3b4cca;
}

.links .primary {
  padding: 8px 14px;
  border-radius: 8px;
  background: #3b4cca;
  color: #fff;
  font-weight: 600;
  text-decoration: none;
}

.muted {
  color: var(--muted);
}

.foot {
  color: var(--muted);
  font-size: 0.9rem;
}

.foot a {
  color: inherit;
}
</style>
