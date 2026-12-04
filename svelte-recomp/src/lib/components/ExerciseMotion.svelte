<script lang="ts">
  // The figure doing the exercise: a drawn person (src/lib/figureCanvas.ts) on
  // the rig of src/lib/figure.ts, the moves from $lib/training/moves. It moves
  // only while on screen, holds still for people who turn motion off, and
  // shows nothing for a name it doesn't know rather than a wrong move. Works
  // offline: it is code, not a video.
  import { animate } from '#lib/figureCanvas.ts';
  // Its own door, not $lib/training: the moves load with the Train page only,
  // never with the first screen.
  import { moveFor } from '#lib/training/moves.ts';

  let { name = '' }: { name?: string } = $props();
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const move = $derived(moveFor(name));
  let canvas = $state<HTMLCanvasElement>();
  // The drawing comes from the move alone: no exercise name (which people can
  // type) is ever drawn or put into the page.
  $effect(() => { if (move && canvas) return animate(canvas, move, still); });
</script>

{#if move}
  <div class="exm" role="img" aria-label="{name}, shown by a drawn figure"><canvas bind:this={canvas}></canvas></div>
{/if}

<style>
  .exm{width:96px;height:96px;flex-shrink:0;border-radius:12px;border:1px solid var(--border);background:var(--bg3);display:grid;place-items:center;overflow:hidden;padding:4px;box-sizing:border-box}
  .exm canvas{width:100%;height:100%;display:block}
</style>
