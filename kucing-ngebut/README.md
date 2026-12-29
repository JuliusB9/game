# Kucing Ngebut

Game balap 3D di browser. Lo nyetir Catvento, mobil sport hitam berkuping dan berekor kucing, di kota neon yang basah habis hujan. Salip mobil di depan dan jangan sampai nabrak.

- Skor naik dari jarak tempuh.
- Nyalip mepet dapat bonus 50 poin, dan berlipat kalau beruntun.
- Nyalip mepet juga ngisi NOS. Kalau udah 100%, NOS bisa dipakai: tambah 75 km/jam selama 4 detik, dan skor jaraknya dobel. Nyalip mepet pas NOS nyala nambah waktunya setengah detik.
- Ngelewatin rekor sendiri di tengah jalan langsung dapat Mode oyen gratis, sekali tiap main.
- Makin jauh makin kencang dan makin ramai, tapi selalu ada jalan: dari celah mana pun lo lewat, baris mobil berikutnya punya celah di jalur yang sama atau sebelahnya.
- Perhatiin lampu sein mobil lain: kiri berarti dia mau pindah ke kiri, kanan berarti ke kanan.

## Skill

Kardus neon berkuping kucing muncul sesekali di jalan. Tabrak buat ngambil, efeknya langsung aktif.

| Skill | Warna | Efek |
| --- | --- | --- |
| Lompat kucing | Kuning, bentuknya papan | Lompat ngelewatin mobil. +100 per mobil dan ngisi NOS |
| Kucing cair | Hijau toska | Mobil jadi ramping 5 detik, bisa nyelip di antara dua mobil |
| Mode oyen | Oranye | Kebal 5 detik, mobil yang ditabrak mental. +75 per mobil dan ngisi NOS |
| Sembilan nyawa | Pink | Nahan satu tabrakan, kesimpan sampai kepake. Nggak muncul lagi selama masih punya |

## Kontrol

| Aksi | HP | Laptop |
| --- | --- | --- |
| Belok | Geser jari | Panah kiri dan kanan, atau A dan D |
| NOS | Tombol NOS | Panah atas, W, atau Shift |
| Rem | Tombol Rem | Panah bawah, S, atau spasi |
| Jeda | Tombol Jeda | Esc atau P |

## Jalanin

**[Main langsung di browser](https://juliusb9.github.io/game/kucing-ngebut/)**, di laptop atau HP. Nggak perlu install apa-apa.

Mau jalanin dari folder sendiri? Buka `index.html` di browser. Butuh internet, karena library [three.js](https://threejs.org) 0.170.0 dan font dimuat dari CDN. Kalau dibuka langsung dari folder, suara mesinnya pakai versi cadangan, karena browser nggak ngizinin baca berkas rekaman. Buat suara lengkap, buka lewat link di atas atau server lokal.

Kalau berat, ganti **Grafis** di menu ke `hemat`. Mode `otomatis` nurunin kualitas sendiri kalau perangkatnya kewalahan. Catvento versi HD (kaca tembus pandang, serat karbon, butiran air) cuma muncul di grafis tinggi.

## Ngatur kesulitan

Semua angkanya ada di bagian `RULES` di `index.html`: kecepatan, jarak antar mobil, bonus, NOS, dan skill.

## Aturan

Mau ngedit kodenya? Wajib subscribe dulu di [youtube.com/@beone99](https://youtube.com/@beone99) buat support creator. Main di localhost di komputer bebas 5 kali, setelah itu subscribe dulu ya. Lengkapnya di [ATURAN.md](ATURAN.md).

## Kredit

| Berkas | Asal | Lisensi |
| --- | --- | --- |
| `suara/mesin-gas.wav`, `suara/mesin-lepas.wav` | [Generic Flat 6 engine sound](https://opengameart.org/content/generic-flat-6-engine-sound) oleh DerMeehdrescher. Cuma namanya yang diganti (aslinya `acc_5500.wav` dan `dec_5500.wav`) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.id) |
| `suara/tabrakan.wav` | [Crash collision](https://opengameart.org/content/crash-collision) oleh qubodup, diubah ke WAV mono | CC0 |
| `musik/autumn.mp3` | "Autumn" oleh HoliznaCC0, dari [Chill Beats](https://opengameart.org/content/chill-beats-collection) | CC0 |
| `musik/blue-skies.mp3` | "Blue Skies" oleh HoliznaCC0, dari [Happy Lo-Fi](https://opengameart.org/content/happy-lo-fi-lofi-collection) | CC0 |
| `musik/small-towns.mp3` | "Small Towns Smaller Lives" oleh HoliznaCC0, dari [Sad Lo-Fi](https://opengameart.org/content/sad-lo-fi-lofi-collectioni) | CC0 |

Musiknya dikompres ulang dan volumenya diturunin. Suara NOS, angin, hujan, dan sebagian suara tabrakan dibuat langsung oleh kode gamenya.
