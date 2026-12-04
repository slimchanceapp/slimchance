<script lang="ts">
  // "Watch a coach do it": the coach's video in a small window that floats over
  // the app, like YouTube's picture-in-picture but without leaving Slim Chance
  // (the owner, 3 Dec 2026). Drag it by its bar anywhere on screen; it keeps
  // playing across tabs; × closes it. YouTube's privacy-enhanced player hears
  // from the phone only after that tap. The drawn figure on each card stays
  // the demo that works offline.
  import { coachVideo } from '#lib/stores/coachVideo.ts';

  let box = $state<HTMLDivElement>();
  let x = $state(0), y = $state(0);
  let last: { px: number; py: number } | null = null;
  let online = $state(true);
  $effect(() => { if ($coachVideo) online = typeof navigator === 'undefined' || navigator.onLine; });

  function down(e: PointerEvent) {
    if ((e.target as HTMLElement).closest('a,button')) return;
    last = { px: e.clientX, py: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent) {
    if (!last || !box) return;
    const r = box.getBoundingClientRect();
    // Kept on screen, 8 px from every edge.
    const left = Math.min(Math.max(r.left + e.clientX - last.px, 8), innerWidth - r.width - 8);
    const top = Math.min(Math.max(r.top + e.clientY - last.py, 8), innerHeight - r.height - 8);
    x += left - r.left; y += top - r.top;
    last = { px: e.clientX, py: e.clientY };
  }
  const up = () => (last = null);
</script>

{#if $coachVideo}
  <div class="cv" bind:this={box} style="transform:translate({x}px,{y}px)" role="dialog" aria-label="{$coachVideo.name}: a coach's video">
    <div class="cv-bar" role="toolbar" aria-label="Drag here to move the video" tabindex="-1" onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up}>
      <span class="cv-grip" aria-hidden="true"></span>
      <span class="cv-name">{$coachVideo.name}</span>
      <a class="cv-btn" href="https://www.youtube.com/watch?v={$coachVideo.vid}" target="_blank" rel="noopener noreferrer" aria-label="Open in YouTube">↗</a>
      <button class="cv-btn" onclick={() => coachVideo.set(null)} aria-label="Close the video">×</button>
    </div>
    {#if online}
      <iframe src="https://www.youtube-nocookie.com/embed/{$coachVideo.vid}?autoplay=1&playsinline=1&rel=0" title="{$coachVideo.name}, a coach's video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>
    {:else}
      <p class="cv-off">Videos need a connection. The drawing on the card works offline.</p>
    {/if}
  </div>
{/if}

<style>
  .cv{position:fixed;right:max(12px,env(safe-area-inset-right,0px));bottom:calc(var(--nav-h) + var(--sb) + 12px);z-index:230;width:min(68vw,300px);border-radius:14px;overflow:hidden;background:#000;border:1px solid var(--border2);box-shadow:0 12px 32px rgba(0,0,0,.45);touch-action:none}
  .cv-bar{display:flex;align-items:center;gap:6px;padding:4px 4px 4px 10px;background:var(--bg2);cursor:grab;user-select:none}
  .cv-grip{width:18px;height:4px;border-radius:2px;background:var(--border2);flex:none}
  .cv-name{flex:1;min-width:0;font-size:0.75rem;font-weight:700;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .cv-btn{flex:none;width:30px;height:30px;display:flex;align-items:center;justify-content:center;border-radius:50%;border:none;background:var(--bg3);color:var(--text);font:inherit;font-size:1rem;line-height:1;text-decoration:none;cursor:pointer}
  iframe{display:block;width:100%;aspect-ratio:16/9;border:0}
  .cv-off{margin:0;padding:14px 12px;font-size:0.8125rem;line-height:1.45;color:#ddd;background:var(--bg2)}
</style>
