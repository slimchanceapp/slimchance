<script lang="ts">
  // The drawn person doing one of the app's moments (figureMoments.ts): once,
  // resting on the last frame, or round and round (the coach thinking). Fades
  // in as the drawing code arrives; still for anyone who asked for less motion.
  import { onMount } from 'svelte';
  import { figureNow, loadFigure } from '#lib/figureLoad.ts';
  import type { MomentKind } from '#lib/figureMoments.ts';

  let { kind, height = 96, once = false }: { kind: MomentKind; height?: number; once?: boolean } = $props();
  const width = $derived(Math.round((height * 124) / 190));
  let canvas = $state<HTMLCanvasElement>();
  let drawn = $state(false);
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  onMount(() => {
    let stop: (() => void) | undefined, gone = false;
    const show = (f: NonNullable<ReturnType<typeof figureNow>>) => {
      if (gone || !canvas) return;
      const fig = f.moment(canvas, kind);
      if (still) fig.hold(once ? fig.length - 0.001 : 0); else fig.play(0, once);
      stop = fig.stop;
      drawn = true;
    };
    const now = figureNow();
    if (now) show(now); else loadFigure().then(show).catch(() => {});
    return () => { gone = true; stop?.(); };
  });
</script>

<canvas bind:this={canvas} class="fm" class:on={drawn} style="width:{width}px;height:{height}px" aria-hidden="true"></canvas>

<style>
  .fm{display:block;opacity:0;transition:opacity .2s ease}
  .fm.on{opacity:1}
</style>
