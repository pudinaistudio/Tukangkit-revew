<script lang="ts">
  import { showAllStructuralDimensions } from '$lib/stores/pudimaxStructuralDimensions';
</script>

<button type="button" data-pudimax-structural-dimensions
  aria-pressed={$showAllStructuralDimensions}
  aria-label={$showAllStructuralDimensions ? 'Sembunyikan ukuran keseluruhan' : 'Tampilkan ukuran keseluruhan'}
  title={$showAllStructuralDimensions ? 'Sembunyikan ukuran keseluruhan' : 'Tampilkan ukuran keseluruhan'}
  class="w-full flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-blue-50 {$showAllStructuralDimensions ? 'border-blue-300 bg-blue-50 text-blue-800' : ''}"
  onclick={() => showAllStructuralDimensions.update(value => !value)}>
  {$showAllStructuralDimensions ? 'Ukuran: Semua' : 'Tampilkan Ukuran'}
</button>
