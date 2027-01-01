<script lang="ts">
  import { showAllStructuralDimensions } from '$lib/stores/pudimaxStructuralDimensions';
</script>

<button type="button" data-pudimax-structural-dimensions
  aria-pressed={$showAllStructuralDimensions}
  aria-label={$showAllStructuralDimensions ? 'Sembunyikan ukuran keseluruhan' : 'Tampilkan ukuran keseluruhan'}
  title={$showAllStructuralDimensions ? 'Sembunyikan ukuran keseluruhan' : 'Tampilkan ukuran keseluruhan'}
  class="rounded-lg border border-slate-300 bg-white/95 px-3 py-2 text-xs font-semibold text-slate-800 shadow-lg transition-colors hover:bg-blue-50 {$showAllStructuralDimensions ? 'ring-2 ring-blue-500' : ''}"
  onclick={() => showAllStructuralDimensions.update(value => !value)}>
  {$showAllStructuralDimensions ? 'Ukuran: Semua' : 'Tampilkan Ukuran'}
</button>
