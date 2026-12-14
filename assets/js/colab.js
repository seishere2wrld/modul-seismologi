/* Tombol "Buka di Colab".
   Colab hanya bisa membuka notebook yang ada di GitHub. Setelah folder notebooks/ diunggah ke GitHub,
   isi REPO di bawah dengan "nama-akun/nama-repo" (dan BRANCH bila bukan main). Tombol lalu muncul sendiri.
   Selama REPO kosong, yang tampil hanya tautan unduh .ipynb dan petunjuk unggah manual ke Colab. */
(function () {
  const REPO = '';        // contoh: 'nama-akun/modul-seismologi-tdmrc'
  const BRANCH = 'main';
  if (!REPO) return;
  document.querySelectorAll('[data-colab]').forEach(a => {
    a.href = `https://colab.research.google.com/github/${REPO}/blob/${BRANCH}/${a.dataset.colab}`;
    a.hidden = false;
  });
  document.querySelectorAll('[data-colab-hint]').forEach(s => { s.hidden = true; });
})();
