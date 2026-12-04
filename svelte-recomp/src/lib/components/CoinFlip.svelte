<script lang="ts">
  // The person flipping the coin (Pact m51), drawn as the same person as the
  // exercises (Pact m53). The drawing file shows at once (scripts/figure-files.mjs:
  // no app code, kept offline, still for anyone who asked for less motion);
  // then the drawn person takes its place, loaded only after the screen is up,
  // so the first screen downloads nothing more. The throw keeps its time.
  import { onMount } from 'svelte';
  let { height = 110 }: { height?: number } = $props();
  const width = $derived(Math.round((height * 108) / 190));
  let canvas = $state<HTMLCanvasElement>();
  let drawn = $state(false);
  onMount(() => {
    const t0 = performance.now();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let stop: (() => void) | undefined, gone = false;
    import('#lib/figureCanvas.ts').then((fc) => {
      if (gone || !canvas) return;
      stop = fc.flipCoin(canvas, t0);
      drawn = true;
    }).catch(() => {});
    return () => { gone = true; stop?.(); };
  });
</script>

<span class="coin-flip" style="width:{width}px;height:{height}px">
  <picture class:gone={drawn}>
    <source media="(prefers-reduced-motion: reduce)" srcset="/figures/coin-flip-still.svg" />
    <img src="/figures/coin-flip.svg" alt="" {height} {width} />
  </picture>
  <canvas bind:this={canvas} class:on={drawn} aria-hidden="true"></canvas>
</span>

<style>
  .coin-flip{display:block;position:relative;line-height:0}
  .coin-flip img{display:block}
  .coin-flip .gone{visibility:hidden}
  .coin-flip canvas{position:absolute;inset:0;width:100%;height:100%;opacity:0}
  .coin-flip canvas.on{opacity:1}
</style>
