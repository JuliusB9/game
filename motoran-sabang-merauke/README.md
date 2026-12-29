# Motoran Sabang Merauke

**[Main langsung di browser](https://juliusb9.github.io/game/motoran-sabang-merauke/)**, di laptop atau HP. Nggak perlu install apa-apa.

Game motor 3D santai: 13 etape dari Sabang sampai Merauke. Gas otomatis, pemain belok, ngerem, menyalakan sein, dan menyalip.

## Kontrol

| Aksi | Laptop | HP |
|---|---|---|
| Belok | A / D atau panah | tombol panah besar |
| Rem | Spasi, S, atau panah bawah | REM |
| Sein kiri / kanan | Q / E | tombol panah kecil |
| Klakson (tahan biar panjang) | H | Tin! |
| Ganti kamera | C | menu jeda |
| Jeda | P | tombol jeda |

## Pilihan pemain

- **Cuaca** (menu dan jeda): Berubah-ubah, Hujan, Gerimis, Cerah, Berkabut. Cuaca hanya mengubah tampilan dan suara, bukan pegangan motor.
- **Lagu** (jeda): enam lagu lofi atau mati. Saat hujan, radio mendahulukan lagu bertema hujan.
- **Grafis** (jeda): Otomatis, Hemat, Sedang, Bagus. Otomatis menurunkan kualitas sendiri kalau perangkat kewalahan.

## Jalanin

Game ini harus dibuka lewat server, bukan klik dua kali `index.html`.

```
cd motoran-sabang-merauke
python3 -m http.server 8000
```

Lalu buka http://localhost:8000.

## Isi folder

- `js/data.js`: semua etape, tempat, pola cuaca, warna, langit, daftar lagu, dan kepadatan lalu lintas. Mulai dari sini kalau mau menambah isi.
- `js/main.js`: aturan main, lalu lintas, kamera, dan tampilan.
- `js/dunia.js`: jalan, tanah, bangunan, rumput, dan gunung.
- `js/kebun.js`: pohon dan bangunan yang rinci di dekat pemain dan ringkas di kejauhan.
- `js/muat.js`: memuat model dari `aset/3d`.
- `js/armada.js`: kendaraan, pengendara, orang, dan motor pemain. `js/satwa.js`: langkah kaki hewan. `js/tulang.js`: hitungan sendi.
- `js/percik.js`: cipratan genangan, percik ban, dan tetes di lensa.
- `js/efek.js`: langit, air, pantulan, bayangan, bloom, dan gradasi warna. `js/tekstur.js`: tekstur foto-scan.
- `js/cuaca.js`: hujan, kabut, petir, dan pelangi.
- `js/model.js`: rumah adat dan penanda tempat.
- `js/hiasan.js`: ornamen lukisan bak truk. `js/suara.js`: mesin, klakson, hujan, dan radio.
- `js/peta.js`: garis pantai dari Natural Earth (domain publik).
- `aset/`: model, tekstur, foto langit, dan lagu. `vendor/`: three.js (lisensi MIT).
- `alat/`: skrip untuk memasak model dan tekstur dari berkas aslinya. Tidak dibutuhkan saat bermain.

## Aturan

Baca [ATURAN.md](ATURAN.md) sebelum ngedit atau main di localhost.

## Kredit

- Game by JuliusB9
- Kendaraan, bangunan, pohon, dan perabot jalan: "Asia 3D Assets" oleh PandhuWibowo, https://github.com/PandhuWibowo/asia-3d-assets, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Disederhanakan, diwarnai ulang, dan diberi bayangan sudut.
- Orang: Microsoft Rocketbox (MIT, lihat `aset/LICENSE-rocketbox.txt`).
- Gerak jalan: CMU Graphics Lab Motion Capture Database, mocap.cs.cmu.edu, didanai NSF EIA-0196217.
- Tekstur dan langit HDRI: Poly Haven (CC0).
- Hewan dari OpenGameArt (CC0): sapi oleh Lyndon Daniels, ayam oleh Čestmír Dammer.
- Lagu (CC0, dari OpenGameArt): "Midnight Cruiser" oleh Zane Little Music; "Countryside", "Morning Rain", "Oceanside", "Rainy Forest", dan "A Cup of Tea" oleh TAD.
