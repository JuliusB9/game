# Muncak Bromo

**[Main langsung di browser](https://juliusb9.github.io/game/muncak-bromo/)**, di laptop atau HP. Nggak perlu install apa-apa.

Game pendakian 3D dari Cemoro Lawang sampai puncak Gunung Bromo. Karakternya lo gerakin sendiri, sambil ngehindarin rintangan. Bisa main online bareng pemain lain, atau sendirian lawan Bayu. Sekali muncak sekitar 6 sampai 7 menit.

## Main online

Isi nama dulu, nanti namanya muncul di atas kepala avatar lo dan kelihatan sama semua pemain.

- **Main online**: langsung gabung sama siapa aja yang lagi main. Satu room isinya sampai 8 orang, kalau penuh pindah ke room berikutnya.
- **Ajak teman**: bikin room sendiri, kirim kode atau linknya, lalu start bareng pakai hitung mundur.
- **Masuk pakai kode**: masuk ke room teman.
- **Main sendiri**: lawan Bayu, tanpa koneksi ke pemain lain.

Rintangan tiap pemain beda-beda, dan antar pemain nggak saling nabrak.

Online-nya lewat Firebase Realtime Database. Yang dikirim cuma nama, posisi, dan waktu sampai puncak, dan langsung kehapus begitu pemainnya keluar. Aturan databasenya ada di `aturan-database.json`: tiap pemain cuma bisa ngubah datanya sendiri.

## Kontrol

| Aksi | HP | Laptop |
| --- | --- | --- |
| Maju, mundur, kiri, kanan | Tombol panah di kiri layar | W A S D atau panah |
| Lari | Tahan Lari | Tahan Shift |
| Loncat | Loncat | Spasi |
| Nunduk | Tahan Nunduk | Tahan C |
| Nengok | Geser layar | Geser pakai mouse |
| Jeda | Tombol jeda | P atau Esc |
| Suara | Tombol suara | M |

## Rute

| Tahap | Rintangan |
| --- | --- |
| Cemoro Lawang | Jip dari depan, kayu tumbang, batu |
| Lautan Pasir | Retakan lahar, jip dan kuda yang nyebrang |
| Badai Pasir | Angin kencang, tahan sambil nunduk |
| Lereng Abu | Batu guling, kuda, dan pendaki yang turun |
| Tangga Bromo | 250 anak tangga, pendaki turun, batu dari atas |
| Bibir Kawah | Jalan sempit, angin, dan lontaran batu kawah |

- Kena rintangan cuma bikin jatuh, habis itu bangun lagi. Nggak ada game over.
- Lari dan nanjak nguras napas. Mampir ke warung buat ngisi penuh.
- Grafis bisa diganti dari menu jeda: otomatis, tinggi, sedang, atau ringan.

## Jalanin

Game ini harus dibuka lewat server, bukan klik dua kali `index.html`.

```
cd muncak-bromo
python3 -m http.server 8000
```

Lalu buka http://localhost:8000.

## Isi folder

- `js/utama.js`: alur main, gerak pemain, Bayu, kamera, dan tampilan. Kecepatan dan napas diatur di `gerakPemain`.
- `js/bareng.js`: koneksi antar pemain, room, dan posisi pemain lain. Alamat databasenya di `js/konfig-firebase.js`.
- `js/rintangan.js`: semua rintangan dan posisinya di jalur.
- `js/medan.js`: gunung, jalur, retakan, dan tangga.
- `js/orang.js`: gerak orang, kuda, dan jip.
- `js/tumbuhan.js`: rumput, cemara, dan batu. `js/hiasan.js`: pura, warung, papan nama, dan bendera.
- `js/suasana.js`: langit, matahari, dan kabut. `js/partikel.js`: asap dan debu. `js/efek.js`: bloom, buram gerak, dan warna.
- `js/suara.js`: semua suara dan musik, dibuat langsung di browser. `js/muat.js`: pemuat aset.
- `aset/`: model, tekstur, langit, dan peta tinggi. `vendor/`: three.js dan Firebase.
- `alat/`: skrip Python dan Blender buat bikin `aset/`. Bahan mentahnya (Rocketbox dan Poly Haven) nggak ikut disimpan dan harus ditaruh dulu di `alat/kerja/`. Nggak dibutuhin buat main.

Gunung dan jalurnya dibuat ulang buat game, bukan peta pendakian asli.

## Aturan

Baca [ATURAN.md](ATURAN.md) sebelum ngedit atau main di localhost.

## Kredit

- Game by JuliusB9
- Orang, kuda, dan gerakannya: [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) (MIT, lihat `vendor/LICENSE-rocketbox.txt`), diubah buat game ini
- Tekstur, langit, batu, rumput, semak, dan bahan pohon: [Poly Haven](https://polyhaven.com) (CC0)
- Mesin 3D: [three.js](https://threejs.org) (MIT, lihat `vendor/LICENSE-three.txt`)
- Koneksi online: [Firebase JS SDK](https://github.com/firebase/firebase-js-sdk) (Apache-2.0, lihat `vendor/LICENSE-firebase.txt`)
- Huruf: Inter (SIL OFL)
