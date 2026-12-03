<script lang="ts">
  // The figure doing the exercise (src/lib/figure.ts; the moves live in
  // $lib/training/moves). It loops by itself with no script per frame, holds still
  // for people who turn motion off, and shows nothing for a name it doesn't
  // know rather than a wrong move. Works offline: it is code, not a video.
  import { figureSvg } from '$lib/figure';
  // Its own door, not $lib/training: the moves load with the Train page only,
  // never with the first screen.
  import { moveFor } from '$lib/training/moves';

  let { name = '' }: { name?: string } = $props();
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const move = $derived(moveFor(name));
  // The drawing is built from the move alone: no exercise name (which people
  // can type) ever goes into the HTML.
  const svg = $derived(move ? figureSvg(move, still) : '');
</script>

{#if svg}
  <div class="exm" role="img" aria-label="{name}, shown by a drawn figure">{@html svg}</div>
{/if}

<style>
  .exm{width:96px;height:96px;flex-shrink:0;border-radius:12px;border:1px solid var(--border);background:var(--bg3);display:grid;place-items:center;overflow:hidden;padding:4px;box-sizing:border-box}
  .exm :global(svg){width:100%;height:100%;display:block}
</style>
