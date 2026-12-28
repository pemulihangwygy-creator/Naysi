# Memory Produksi @Naysi-ID

## Video perdana (arena/0cf5dc06-naysi, 28 Des 2026)
- Topik: "Kalimantan Lebih Besar dari Jepang + Inggris Digabung?! #shorts"
- Referensi gaya user: file Drive "Indonesia Lebih Lebar dari Amerika Serikat - Naysi"
  (1440x2560, 87,5 dtk) — infografis peta 2D perbandingan luas. Gaya ditiru & diupgrade:
  peta data nyata Natural Earth 50m, editorial krem/navy/merah, BUKAN neon.
- VO: voice-01 (dipilih user pada audisi ulang ke-2; audisi ke-1 di-skip sistem =
  voice-00 dan DIGANTI atas permintaan user agar mirip referensi: maskulin, conversational).
  10 klip MP3 di public/vo/, diproses ke public/vo-final/ (atempo 0.88 + loudnorm).
- Durasi VO mentah 138,6 dtk (terlalu cepat) -> tempo 0.88 + jeda 0,9 dtk/adegan
  -> total 167,3 dtk (2:47) di komposisi 10035 frame @60fps. Selalu UKUR mp3 final
  dengan mutagen sebelum mengunci timings.json — jangan menebak durasi TTS.
- Angka terverifikasi: Jepang 377.930 km² (14.000+ pulau, Honshu ±1.300 km),
  Inggris Raya/UK 242.495 km², gabungan 620.425 km² (cek: 377930+242495=620425),
  Pulau Kalimantan 748.168 km² (Indonesia 73% + Malaysia + Brunei, 1 pulau 3 negara),
  peringkat pulau: Greenland 2.166.086 > Nugini 785.753 > Kalimantan 748.168 (#3) >
  Madagaskar 587.041 > Baffin 507.451.

## Keputusan teknis permanen
- Remotion 4.0.422 + React 18.3.1 + TS 5.6.3 (WAJIB pin TS 5.x: TS 7 merusak
  esbuild-loader Remotion). Renderer API memakai `browserExecutable`, bukan chromiumExecutable.
- Browser di sandbox: @sparticuz/chromium (dari npm) + ekstrak al2023.tar.br ->
  /tmp/al-libs/lib, set LD_LIBRARY_PATH (lihat scripts/render.mjs). Tanpa ini Chromium gagal.
- Render: imageFormat jpeg, crf 16, concurrency 2 (2 core: 600 frame = ±62 dtk;
  concurrency 1 = ±96 dtk). Full 10035 frame ±15 menit. RAM 3,9 GB aman di concurrency 2.
- Font: @fontsource/plus-jakarta-sans (400/600/700/800) di-import di src/index.ts.
- Peta: world-atlas countries-50m (detail bagus, 739 KB). Filter bbox per pulau wajib,
  opsi `largest` untuk siluet pulau bersih tanpa speck pulau kecil di sekitarnya.
- JANGAN lupakan dua bug yang sudah diperbaiki:
  1. Pop dengan child absolute butuh mode `absolute` (inset 0), kalau tidak stamp/badge
     hilang atau salah posisi karena transform menjadi containing block.
  2. Poligon lintas dateline di peta dunia harus dipecah (lon jump >180 -> "M"),
     kalau tidak ada garis raksasa menyebrangi seluruh peta.
  3. land-110m: feature() mengembalikan FeatureCollection, ambil features[0].geometry.

## Kualitas yang sudah dicapai (jangan turun)
- 10 adegan sinkron frasa VO: hook equation, kartu tebakan, Jepang, Inggris,
  gabungan, reveal Kalimantan + stamp, overlay skala sama (500 km true-scale),
  peta dunia vs 1 pulau 3 negara, ranking 5 pulau, closing gelap + subscribe.
- SFX prosedural organik (scripts/audio.py): pop/slide/whoosh/stamp/chime/riser/ding/tick,
  MP3 192k. Musik loop Am7-Fmaj7-Cmaj7-G 16 dtk volume 0.10.
- QA visual: render still tengah tiap adegan + frame akhir adegan kunci, periksa manual.
  Loudness target akhir -14 LUFS (loudnorm pasca-render, stream video dicopy).

## Upload
- Drive HANYA: video final MP4 + paket-youtube.txt (judul, deskripsi, hashtag, tag).
- Judul utama terpilih: "Kalimantan Lebih Besar dari Jepang + Inggris DIGABUNG?! #shorts"
