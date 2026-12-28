# Skill: Produksi YouTube Shorts 2D @Naysi-ID

Standar tetap untuk semua video berikutnya. JANGAN diturunkan kualitasnya.
Acuan gaya: video referensi user "Indonesia Lebih Lebar dari Amerika Serikat - Naysi"
(frame bedah di `ref-frames/`, konstitusi lengkap di `memory/PRODUCTION_MEMORY.md`).

## Format wajib
- Vertikal 1080x1920, 60 fps, H.264 (yuv420p), durasi 2:40-2:59 (aman ~2:47).
- Watermark "@NAYSI-ID · ATLAS" pojok kanan atas + logo "■ NAYSI" kiri atas di SEMUA frame.
- TANPA progress durasi video/halaman (folio 8 bar di lembar = elemen gaya referensi, wajib ada).
- TANPA gambar hasil generate AI. Objek = data peta nyata Natural Earth (world-atlas).
- Judul topik: klaim mengejutkan yang bisa dibuktikan visual ("X lebih besar dari Y+Z digabung").
- Zona aman: lembar kertas y≈110-1400, caption karaoke di bawah lembar (≈1400-1620).

## Visual — gaya atlas vintage referensi (persis, bukan neon, bukan AI-slop)
- Latar hitam radial; lembar kertas krem #EFE8D6 dengan lipatan tengah + tekstur bintik.
- Kicker "LEMBAR 0X · TOPIK" oranye #D8501E; judul Playfair Display 900 (frasa kunci oranye);
  garis ganda hitam; subjudul Latin italic kelabu opsional.
- Pelat peta biru pucat #A9C2CC-#BED3DB, bingkai dashed hitam-putih; daratan krem #EFE7D2;
  sorotan oranye terbakar; pelat di dalam lembar selalu 972px lebar (PLATE_W).
- Elemen firma: graticule tipis + tick tepi pelat, label lautan serif italic renggang, kompas rose
  8 mata dua-warna (huruf "U"), caption pelat "Fig. I" italic di pojok, label daratan small-caps
  serif di atas massa daratan besar, kertas bintik 2 skala + vignette + lipatan gradasi + hairline dalam,
  ornamen belah ketupat pada garis judul & kicker.
  krem + leader line + dot, bar arsir diagonal, counter serif Playfair 900, stempel miring,
  skala bar benar (33 px/° ≈ 1.000 km untuk overlay), form "BALASAN" di penutup.
- Caption bawah lembar: karaoke per kata (aktif amber #F6A21E glow, selesai putih krem,
  berikutnya abu #5A5E60), Plus Jakarta Sans 700.
- Folio bawah: nomor lembar + nama topik kiri, 8 bar progres halaman kanan (aktif amber).
- Motion: label "tinta-cetak" (blur + naik halus, bukan pop modern) mengikuti frasa VO, draw-on outline,
  transisi lembar page-rise + bunyi kertas, stempel menghentak.
  wipe warna, crossfade beat di dalam lembar. Semua sinkron narasi, tidak bergerak bebas.

## Narasi & audio (MP3 saja, JANGAN wav untuk VO)
- Bahasa Indonesia lugas, 10 segmen VO digabung menjadi 8 lembar, naskah ±2200 karakter.
- Voice: maskulin conversational mirip referensi (voice-01). Audisi via add_voice bila perlu baru.
- ffmpeg atempo 0.88 (pitch tetap) + loudnorm per klip. Target akhir -14 LUFS, TP -1.5 dB.
- Musik: loop pluck+pad prosedural lembut (volume 0.10). SFX organik prosedural
  (pop/tick/whoosh/slide/stamp/chime/riser/ding) volume rendah, hanya di momen penekanan.
- Caption per frasa dari timings.json (scripts/audio.py dari durasi MP3 final terukur mutagen).

## Struktur cerita 8 lembar (mengikuti referensi)
1. Hook klaim mustahil: equation mini A + B = C? + lingkaran "?" + banner tebakan komentar
2. Negara/pulau pembanding A (peta regional + label pulau + counter luas)
3. Pembanding B (peta regional + tagline + counter luas)
4. Gabungan A+B: mini + mini, bar arsir bersebelahan + sumbu 0..total, counter gabungan
5. Reveal pulau utama: beat A peta regional + stamp "LEBIH BESAR!", beat B overlay skala-sama
   (Jepang/Inggris digambar ulang di atasnya) + legenda warna + skala 1.000 km
6. Persepsi: beat A peta dunia pulau "secuil" dilingkari, beat B zoom regional 1 pulau 3 negara
7. Peringkat dunia: peta dunia + 5 bar arsir pulau terbesar
8. Penutup: peta negara asal + pin kota, form BALASAN "Pulau apa yang ukurannya paling menipu
   bagimu?" + tombol "TULIS DI KOMENTAR" + ajakan subscribe

## Produksi (100% di repo ini di GitHub, tanpa localhost preview)
- Stack: Remotion 4.0.422 (.tsx) + React 18.3.1 + TS 5.6.3 (pin!). Entry: src/index.ts,
  komposisi src/Video.tsx, peta src/map.ts, timing src/timings.json.
- Audio: `python3 scripts/audio.py` (tempo, loudnorm, SFX, musik, timings.json).
- QA: `node scripts/render.mjs still <frame> out/x.png` pada fraksi AKHIR tiap beat/lembar;
  periksa tiap still manual (label muat, panel tidak kosong, tidak bertumpuk).
- Render penuh: `CONC=2 node scripts/render.mjs full out/render-master.mp4`
  (Chromium @sparticuz/chromium + lib AL2023 /tmp/al-libs — lihat scripts/render.mjs).
- Pascaproses: loudnorm dua-pass -14 LUFS (video copy), AAC 192k faststart,
  verifikasi ffprobe 1080x1920/60fps/durasi 2:40-2:59.
- Serah terima: upload HANYA video final + paket-youtube.txt (judul/deskripsi/hashtag/tag)
  ke Google Drive via connector. Referensi Drive hanya bisa diambil via connector download_file.

## Fakta
- Setiap angka wajib dari sumber nyata dan konsisten jumlahnya (cek penjumlahan!).
- Jelaskan definisi ambigu ("Pulau Kalimantan" = termasuk Malaysia & Brunei).
