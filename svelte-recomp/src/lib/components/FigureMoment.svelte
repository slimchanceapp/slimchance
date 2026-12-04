<script lang="ts">
  // The moment card (stores/moment.ts): the drawn person marks what was just
  // done (stepping on the scale, a spoonful, a long stretch after a session)
  // with a few kind words, at the top where nothing else speaks, and goes.
  // Never in the way: it takes no taps and a new moment replaces it.
  import { fly, fade } from 'svelte/transition';
  import { moment } from '#lib/stores/moment.ts';
  import FigureMove from './FigureMove.svelte';

  // How long each plays (the moves' own length, figureMoments.ts) plus a beat to read.
  const STAY_MS = { weigh: 4100, eat: 3500, train: 3300, plan: 3200 } as const;
  let shown = $state<NonNullable<typeof $moment>>();
  $effect(() => {
    const m = $moment;
    if (!m) return;
    shown = m;
    const t = setTimeout(() => { if (shown?.id === m.id) shown = undefined; }, STAY_MS[m.kind]);
    return () => clearTimeout(t);
  });
</script>

{#if shown}
  {#key shown.id}
    <div class="moment" role="status" in:fly={{ y: -12, duration: 220 }} out:fade={{ duration: 260 }}>
      <FigureMove kind={shown.kind} height={84} once />
      <span>{shown.line}</span>
    </div>
  {/key}
{/if}

<style>
  .moment{position:fixed;left:50%;transform:translateX(-50%);top:calc(var(--st) + 66px);z-index:220;display:flex;align-items:center;gap:10px;padding:6px 16px 6px 8px;border-radius:16px;background:var(--bg2);border:1px solid var(--border);box-shadow:0 8px 24px rgba(0,0,0,.18);pointer-events:none;font-weight:700;font-size:0.9375rem;color:var(--text);white-space:nowrap}
</style>
