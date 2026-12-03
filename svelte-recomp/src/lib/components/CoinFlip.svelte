<script lang="ts">
  // The person flipping the coin (Pact m51): a drawing file, not app code
  // (scripts/figure-files.mjs), so it costs the download nothing and the phone
  // keeps it offline. Still for anyone who asked for less motion.
  let { height = 110 }: { height?: number } = $props();
</script>

<picture class="coin-flip">
  <source media="(prefers-reduced-motion: reduce)" srcset="/figures/coin-flip-still.svg" />
  <img src="/figures/coin-flip.svg" alt="" {height} width={Math.round((height * 108) / 190)} />
</picture>

<style>
  .coin-flip{display:block;line-height:0}
  .coin-flip img{display:block}
</style>
