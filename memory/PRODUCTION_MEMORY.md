# Memory Produksi @Naysi-ID

## Video perdana (arena/0cf5dc06-naysi, 28 Des 2026)
- Topik: "Kalimantan Lebih Besar dari Jepang + Inggris Digabung?! #shorts"
- Durasi: 167,25 dtk (2:47), 1080x1920 @60fps, AAC 192k, loudnorm -14 LUFS final.
- Judul utama: "Kalimantan Lebih Besar dari Jepang + Inggris DIGABUNG?! #shorts"

## GAYA VISUAL RESMI = gaya atlas referensi user (WAJIB ditiru persis)
Sumber bedah: Drive "Indonesia Lebih Lebar dari Amerika Serikat - Naysi - 1440x2560 90fps.mp4"
(87,5 dtk). Frame referensi di `ref-frames/` (13 frame) — baca ulang sebelum produksi baru.
Konstitusi gaya (sudah diimplementasikan di src/Video.tsx v2):
- Latar hitam sinematik radial. Header atas: `■ NAYSI` kiri, `@NAYSI-ID · ATLAS` kanan.
- Satu "lembar atlas" kertas krem BESAR di tengah atas (~1080x1240+), lipatan vertikal tengah
  + horizontal, tekstur bintik kertas, bayangan dalam lembut.
- Di lembar: kicker sans oranye-terbakar `LEMBAR 0X · TOPIK`, judul serif Playfair Display 900
  hitam dengan frasa kunci oranye #D8501E, garis ganda hitam di bawah judul, subjudul Latin
  italic kelabu bila perlu ("Comparatio Vera Scalae").
- Pelat peta biru pucat #A9C2CC-#BED3DB berbingkai dashed hitam-putih rapat; daratan krem
  #EFE7D2 stroke abu; negara/pulau sorotan oranye terbakar; graticule tipis.
- Label lautan serif italic huruf renggang kelabu-biru ("SAMUDRA PASIFIK", "OCEANUS ATLANTICUS").
- Label kotak krem border hitam + leader line + titik dot hitam. Bar perbandingan arsir diagonal.
  Counter serif tebal. Stempel miring oranye ("LEBIH BESAR!").
- Caption karaoke DI BAWAH lembar di atas hitam: kata aktif amber #F6A21E glow, selesai putih krem,
  upcoming abu #5A5E60. Plus Jakarta Sans 700.
- Folio bawah: `01 — TOPIK` kiri + 8 bar progres halaman (bar aktif amber). Ini SATU-SATUNYA
  progres yang boleh ada (progres durasi/halaman lain tetap dilarang).
- 8 lembar mengikuti struktur referensi: 01 hook+`?`+tebakan komentar, 02 negara A, 03 negara B,
  04 gabungan (bar arsir + sumbu angka), 05 reveal + overlay skala-sama, 06 persepsi peta dunia,
  07 peringkat dunia, 08 penutup + form "BALASAN" + tombol "TULIS DI KOMENTAR".

## VO & audio
- VO: voice-01 (audisi ulang ke-2; voice-00 otomatis DITOLAK user, harus mirip referensi:
  maskulin, conversational). 10 klip MP3 di public/vo/scene-01..10.mp3.
- Durasi mentah 138,6 dtk -> atempo 0,88 + loudnorm per klip + intro 0,5 dtk + tail 0,9 dtk
  + outroHold 2,0 dtk -> 167,75 dtk timeline, komposisi 10035 frame (VO_OFF=30).
- Selalu UKUR mp3 final dengan mutagen sebelum mengunci timings.json — jangan menebak durasi TTS.
- scripts/audio.py: timing VO, SFX prosedural organik (pop/tick/whoosh/slide/stamp/chime/riser/ding,
  MP3 192k), musik loop Am7-Fmaj7-Cmaj7-G volume 0.10.
- Pascaproses final: loudnorm dua-pass I=-14:TP=-1.5:LRA=11 (video dicopy, AAC 192k, faststart).

## Angka terverifikasi (topik perdana)
Jepang 377.930 km², Inggris Raya 242.495 km², gabungan 620.425 km² (377930+242495=620425),
Pulau Kalimantan 748.168 km². Peringkat pulau dunia: Greenland 2.166.086 > Nugini 785.753 >
Kalimantan 748.168 (#3) > Madagaskar 587.041 > Baffin 507.451.

## Keputusan teknis permanen
- Remotion 4.0.422 + React 18.3.1 + TS 5.6.3 (WAJIB pin TS 5.x: TS 7 merusak bundler Remotion).
  Renderer API memakai `browserExecutable`, bukan chromiumExecutable.
- Browser sandbox: @sparticuz/chromium (npm) + ekstrak al2023.tar.br -> /tmp/al-libs/lib,
  LD_LIBRARY_PATH (lihat scripts/render.mjs). Tanpa ini Chromium gagal muat libnspr/libnss.
- Render: imageFormat jpeg, crf 16, concurrency 2 (600 frame ±62 dtk; penuh 10035 frame ±15-20 mnt).
- Font: @fontsource/plus-jakarta-sans (400/600/700/800) + @fontsource/playfair-display
  (600 italic, 800, 900) di-import di src/index.ts.
- Peta: world-atlas countries-50m. `src/map.ts`: ringToPath dateline-safe (lon jump >180 -> "M");
  pathForIds(..., largest) untuk siluet pulau bersih; preset Borneo largest:true; Brunei ID "096";
  ring Antarktika dibuang (avg lat < -60) agar peta dunia tidak terpotong aneh.
- BUG yang sudah diperbaiki (jangan diulangi): (1) Pop child-absolute harus mode absolute,
  (2) poligon dateline wajib dipecah, (3) land-110m feature() = FeatureCollection,
  (4) label BoxLabel harus dihitung muat di dalam pelat (x clamp) — selalu QA still akhir tiap lembar.

## QA wajib sebelum render penuh
- Render still pada fraksi akhir tiap beat/lembar (bukan hanya tengah), periksa manual:
  label tidak terpotong tepi pelat, tidak bertumpuk, panel bawah tidak kosong saat beat-nya bicara.
- Helper lembar: lembarStartFrame(li)/lembarDur(li) di src/Video.tsx; komposisi = timeline - 30 frame.

## Poles v3 (28 Des 2026) — upgrade dalam bahasa atlas yang sama
- Kertas: tekstur bintik 2 skala + vignette tepi + lipatan gradasi realistis + hairline frame dalam.
- Tipografi: kicker dapat garis hairline + belah ketupat; garis ganda judul diberi ornamen belah ketupat tengah.
- Pelat: bayangan dalam (inset) untuk kedalaman ukiran, neatline ganda, tick tepi pada garis graticule.
- Komponen baru di src/Video.tsx: CompassRose (rose angin 8 mata, huruf "U"), FigCaption ("Fig. I.." italic
  di pojok pelat per lembar), LandLabel (nama daratan small-caps serif, mis. TIONGKOK, PRANCIS, IRLANDIA).
- Motion "tinta-cetak": label kotak masuk dengan blur+naik halus (ink-in), BUKAN pop spring modern;
  transisi antarlembar = lembar naik dari bawah (page-rise) + SFX kertas (sfx/paper.mp3, dari audio.py);
  stempel menghentak (scale 1.5->1); kata karaoke aktif fontWeight 800.
- Arsir bar dipertegas (pitch 11px). Mini peta laut gradasi vertikal.
- Pelajaran: node_modules & /tmp bisa hilang antar-sesi -> `npm install` dulu; render.mjs ekstrak lib sendiri.

## Upload
- Drive HANYA: video final MP4 + paket-youtube.txt (judul, deskripsi, hashtag, tag).
- Ambil file referensi Drive HANYA via connector (download_file) — sandbox tidak bisa ke drive.google.com.
