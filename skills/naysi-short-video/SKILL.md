# Skill: Produksi YouTube Shorts 2D @Naysi-ID

Standar tetap untuk semua video berikutnya. JANGAN diturunkan kualitasnya.

## Format wajib
- Vertikal 1080x1920, 60 fps, H.264 (yuv420p), durasi 2:40-2:59 (aman di tengah: ~2:47).
- Watermark "@Naysi-ID" pojok kiri atas di SEMUA frame (pill gelap, border putih).
- Judul topik: klaim mengejutkan yang bisa dibuktikan visual ("X lebih besar dari Y+Z digabung").
- TANPA progress bar/durasi/halaman. TANPA gambar hasil generate AI. Objek = data peta nyata.
- Zona aman: konten penting y=140-1400, caption di atas area UI Shorts bawah.

## Visual (editorial kartografi, BUKAN neon/AI-slop)
- Palet: kertas krem #F3EEE2, tinta navy #16233F, merah Kalimantan #D64541,
  teal Jepang #177E76, biru slate Inggris #5B7DB1, aksen kuning #FFC94D.
- Tipografi Plus Jakarta Sans (800 judul, 700 caption). Judul 80px, caption 43px.
- Bentuk daratan dari Natural Earth 50m (paket `world-atlas`, `src/map.ts`) —
  outline negara/pulau asli, bukan karangan. Uji skala sama untuk bukti overlay.
- Elemen firma: kartu peta border navy + bayangan solid offset, graticule putus-putus,
  counter angka animasi, stamp merah berputar, label pin berurutan, scale bar benar (500 km).
- Motion: spring pop masuk bertahap mengikuti kalimat VO (fraksi durasi adegan),
  gambar outline (stroke draw), wipe warna, zoom overlay sangat pelan (1.00->1.035).
- Semua animasi harus sinkron ke frasa narasi, bukan bergerak bebas.

## Narasi & audio (MP3 saja, JANGAN wav untuk VO)
- Bahasa Indonesia lugas, 10 adegan, total naskah ±2200 karakter.
- Suntik nada: VO generasi, lalu ffmpeg atempo 0.88 (pitch tetap) + loudnorm per klip.
- Target loudness akhir -14 LUFS, true peak -1.5 dB.
- Musik: loop pluck+pad prosedural lembut (volume 0.10 di bawah VO).
- SFX organik prosedural (pop/slide/whoosh/stamp/chime/ding), volume rendah, jarang,
  hanya di momen penekanan. Jangan bunyi robotik/kasar.
- Caption per frasa dengan kata kunci berwarna; timing dihitung proporsional dari
  durasi MP3 tiap adegan (scripts/audio.py -> src/timings.json).

## Struktur cerita Shorts 2:40+
1. Hook klaim mustahil (visual equation + "?") 2. Tebak di komentar
3-4. Bongkar negara pembanding satu per satu (peta + counter luas)
5. Gabungan angka pembanding 6. Reveal pulau utama + stamp "LEBIH BESAR!"
7. Bukti overlay skala sama 8. Kenapa persepsi kita tertipu (peta dunia)
9. Bonus peringkat dunia 10. Penutup gelap + pertanyaan komentar + subscribe.

## Produksi (100% di repo ini, tanpa localhost preview)
- Stack: Remotion 4 (.tsx) + React 18 + TypeScript. Entry: src/index.ts, komposisi src/Video.tsx.
- Audio: `python3 scripts/audio.py` (tempo, loudnorm, SFX, musik, timings.json).
- QA: `node scripts/render.mjs stills` lalu periksa setiap frame tengah adegan.
  Render klip uji dulu untuk estimasi waktu. Render penuh:
  `CONC=2 node scripts/render.mjs full out/render-master.mp4`
  (Chromium via @sparticuz/chromium + lib AL2023 di /tmp/al-libs — lihat scripts/render.mjs).
- Pascaproses: loudnorm -14 LUFS (video copy), verifikasi ffprobe 1080x1920/60fps/durasi.
- Serah terima: upload HANYA video final + paket YouTube (judul/deskripsi/hashtag/tag)
  ke Google Drive. Paket disimpan sebagai paket-youtube.txt.

## Fakta
- Setiap angka wajib dari sumber nyata dan konsisten jumlahnya (cek penjumlahan!).
- Jelaskan definisi yang ambigu ("Pulau Kalimantan" = termasuk Malaysia & Brunei).
