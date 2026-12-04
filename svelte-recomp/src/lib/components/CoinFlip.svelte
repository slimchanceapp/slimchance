<script lang="ts" module>
  // The drawing code loads after the first screen, once, for every coin flip on
  // the page (the layout asks for it early, so it is usually here before anyone
  // needs it, and the opening screen's person starts moving with it).
  type Fig = typeof import('#lib/figureCanvas.ts');
  let fig: Fig | null = null;
  let loading: Promise<Fig> | null = null;
  export function loadFigure(): Promise<Fig> {
    return (loading ??= import('#lib/figureCanvas.ts').then((m) => (fig = m)));
  }
</script>

<script lang="ts">
  // The person flipping the coin (Pact m51), the same drawn person as the
  // exercises (Pact m53). One drawing everywhere: the file shown before the
  // drawing code is here is the flip's first frame drawn by the same code
  // (scripts/figure-files.mjs), so when the animation takes over nothing jumps.
  //
  // `windup` (0 to 1) holds the person winding up for the flick, as far as a
  // pull-to-refresh has gone; when it is cleared the throw goes from there,
  // the same person, never a second picture. Still for anyone who asked for
  // less motion.
  import { onMount } from 'svelte';
  let { height = 110, windup }: { height?: number; windup?: number } = $props();
  const width = $derived(Math.round((height * 108) / 190));
  let canvas = $state<HTMLCanvasElement>();
  let drawn = $state(false);
  let flip: ReturnType<Fig['coinFlip']> | null = null;
  let wound = false;
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function show(f: Fig) {
    if (!canvas || flip) return;
    flip = f.coinFlip(canvas);
    drawn = true;
    step(f);
  }
  function step(f: Fig) {
    if (!flip) return;
    if (windup !== undefined) { wound = true; flip.hold(Math.max(0, Math.min(1, windup)) * f.COIN_THROW_AT); }
    else flip.play(wound ? f.COIN_THROW_AT : 0);
  }
  onMount(() => {
    if (still) return;
    if (fig) show(fig);
    else loadFigure().then(show).catch(() => {});
    return () => { flip?.stop(); flip = null; };
  });
  // Follow the finger while winding up; let go into the throw.
  let last: number | undefined = undefined;
  $effect(() => {
    const w = windup;
    if (!fig || !flip) return;
    if (w === undefined && last === undefined) return;
    last = w;
    step(fig);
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
  .coin-flip img{display:block;width:100%;height:100%}
  .coin-flip .gone{visibility:hidden}
  .coin-flip canvas{position:absolute;inset:0;width:100%;height:100%;opacity:0}
  .coin-flip canvas.on{opacity:1}
</style>
