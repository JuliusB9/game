# Dikejar Haters

**[Main langsung di browser](https://juliusb9.github.io/game/dikejar-haters/)**, di laptop atau HP. Nggak perlu install apa-apa.

Game lari 3D di Jakarta. Lo dikejar segerombolan haters lewat kampung, Sudirman, dan Kota Tua. Pagi, siang, sore, dan malamnya muter terus selama lo lari.

Haters cuma ngomel dan ngelempar sandal. Kalau lo ketangkep, lo dikepung dan harus dengerin komentar mereka.

## Cara main

| Gerakan | HP | Laptop |
| --- | --- | --- |
| Pindah jalur | Geser kiri atau kanan | Panah kiri / kanan, atau A / D |
| Lompat | Geser ke atas | Panah atas, W, atau spasi |
| Slide | Geser ke bawah | Panah bawah atau S |
| Jeda | Tombol Jeda | Esc atau P |

- Nabrak dari depan (gerobak, bajaj, angkot, bus, motor) langsung ketangkep.
- Kesandung atau nyerempet bikin haters nempel selama 7 detik. Kesandung lagi pas mereka masih nempel, ketangkep.
- Papan miring bisa dinaikin buat lari di atap bus.
- Ada lingkaran merah di aspal berarti sandal lagi terbang ke situ. Pindah jalur atau slide.

## Item

| Item | Efek |
| --- | --- |
| Magnet hati | Semua hati di dekat lo ketarik, 9 detik |
| Payung terbang | Terbang di atas rintangan, 7 detik |
| Ojol dadakan | Naik motor, lebih kencang, dan tahan satu tabrakan, 10 detik |

Skor dikali makin besar tiap 600 meter, paling tinggi x6.

## Jalanin

Game ini harus dibuka lewat server, bukan klik dua kali `index.html`.

```
cd dikejar-haters
python3 -m http.server 8000
```

Lalu buka http://localhost:8000. Butuh internet karena three.js diambil dari CDN.

Angka kesulitan ada di `RULES`, bagian atas `js/main.js`.

## Aturan

Baca [ATURAN.md](ATURAN.md) sebelum ngedit atau main di localhost.

## Kredit

- Game by JuliusB9
- Kepala tokoh utama dibuat dengan [TripoSG](https://github.com/VAST-AI-Research/TripoSG) (MIT) dari foto teman, dengan izin orangnya
- Badan tokoh utama dan para haters: [Open Characters](https://github.com/ammosu/open-characters) (CC0). Wajah haters itu karangan AI, bukan orang sungguhan
- Gerakan: [Quaternius Universal Animation Library](https://quaternius.com) (CC0)
- Musik: "Funked Up" (Joth), "Fast Cheerful punk rock lo-fi" (annandistance), "Funky Disco Beats to Boogie/Woogie to" (Fupi), semuanya CC0 dari OpenGameArt
- Suara: "Crowd Shouting/Speaking Ambience" (StarNinjas), "100 CC0 SFX #2" (rubberduck), "Water Splash and sand footsteps" (peludo), semuanya CC0 dari OpenGameArt
- Teriakan rombongan (`suara/taehyung.mp3`): meme sound ["Kpopers Strees Taehyung"](https://tuna.voicemod.net/sound/187a5ad1-1ad5-41b8-91a5-2b8deefc174d/) unggahan GatedStereoExpander95666 di Voicemod Tuna. Lisensinya nggak dicantumin, jadi haknya tetap punya pembuat aslinya
- Tekstur jalan, tembok, dan atap, foto langit, dan pohon: [Poly Haven](https://polyhaven.com) (CC0)
- Mesin 3D: [three.js](https://threejs.org) (MIT)
- Huruf: Chango dan Rubik (SIL OFL)
