// Semua etape Sabang - Merauke. Ubah file ini untuk menambah tempat, kendaraan, atau suasana.
//
// ruas   : [sampaiFraksi, sisiKiri, sisiKanan]
//          pilihan sisi: laut, bukit, hutan, sawit, sawah, kampung, kota, savana, teh
// lampu  : posisi lampu merah (fraksi panjang etape)
// hewan  : [fraksi, jenis]
// tempat : penanda. sisi -1 kiri, 1 kanan, 0 melintang di atas jalan
// km     : jarak perkiraan, hanya untuk tampilan

// Color grading per waktu: bayang & terang = pewarna area gelap dan terang, sat = kejenuhan, kon = kontras, emas = lapisan golden hour
const WARNA = {
  pagi : { bayang:[.95,.99,1.05], terang:[1.05,1.01,.94], sat:1.04, kon:.34, emas:.12 },
  siang: { bayang:[.95,.99,1.05], terang:[1.03,1.01,.97], sat:1.05, kon:.34, emas:0 },
  sore : { bayang:[.96,.97,1.05], terang:[1.08,1.0,.88],  sat:1.04, kon:.4,  emas:.34 },
  senja: { bayang:[.93,.95,1.1],  terang:[1.08,.98,.93],  sat:1.04, kon:.34, emas:.16 },
  hujan: { bayang:[.94,1.0,1.05], terang:[.99,1.01,1.0],  sat:.9,   kon:.24, emas:0 },
};
// Langit foto HDRI (Poly Haven, CC0). u = letak matahari di gambar, el = ketinggiannya, k = terang
export const HDRI = { siang:{ f:'siang', u:.5952, el:47.7, k:1 }, pagi:{ f:'pagi', u:.6001, el:20.2, k:1 }, sore:{ f:'sore', u:.6379, el:12.7, k:1 }, emas:{ f:'emas', u:.5999, el:7.6, k:1 }, senja:{ f:'senja', u:.6047, el:2.3, k:1 }, hujan:{ f:'mendung', u:.582, el:23.1, k:1 } };
// atas/bawah/kabut diambil dari warna rata-rata fotonya, jadi kabut di jalan menyatu dengan langit
const pagi  = { atas:0x697f9d, bawah:0xadbcce, kabut:0xc2c7c7, surya:0xffdcae, kuat:4.2, langit:0xb9cde2, tanah:0x8a7a5c, tinggi:21, arah:-55 };
const siang = { atas:0x95a6cb, bawah:0xaab6d3, kabut:0xb1b8c8, surya:0xfff2dc, kuat:4.6, langit:0xbdd2ea, tanah:0x8a8263, tinggi:46, arah:42 };
const sore  = { atas:0x6d7489, bawah:0x9baabc, kabut:0xb1b5b6, surya:0xffc588, kuat:4.8, langit:0xb4c0d2, tanah:0x8a6c48, tinggi:14, arah:-24 };
const emas  = { atas:0x65869f, bawah:0x9eacad, kabut:0xb5ad9b, surya:0xffb468, kuat:4.6, langit:0xb2c0c8, tanah:0x8a6c44, tinggi:11, arah:-30 };
const senja = { atas:0x61657c, bawah:0x867c84, kabut:0x7c7176, surya:0xff9a5e, kuat:1.9, langit:0x8f93b8, tanah:0x5b5058, tinggi:8, arah:22 };
const hujan = { atas:0xa0aaba, bawah:0x9ba2ad, kabut:0x959aa2, surya:0xdbe8e2, kuat:1.6, langit:0xb8c6cf, tanah:0x5f6a55, tinggi:50, arah:20 };

Object.assign(pagi,{warna:WARNA.pagi,hdri:HDRI.pagi}); Object.assign(siang,{warna:WARNA.siang,hdri:HDRI.siang}); Object.assign(sore,{warna:WARNA.sore,hdri:HDRI.sore}); Object.assign(emas,{warna:WARNA.sore,hdri:HDRI.emas}); Object.assign(senja,{warna:WARNA.senja,hdri:HDRI.senja}); Object.assign(hujan,{warna:WARNA.hujan,hdri:HDRI.hujan});

export const ETAPE = [
  { dari:'Sabang', ke:'Balohan', pulau:'Pulau Weh', km:30, titik:[95.22,5.9], pola:'kabut', cuaca:pagi, panjang:1700, liku:1, naik:5,
    ruas:[[.3,'laut','bukit'],[.48,'bukit','hutan'],[.75,'kampung','kampung'],[1,'laut','bukit']],
    lampu:[.62], bengkel:.54, hewan:[[.4,'kambing']], rumah:'panggung', lalin:.7, jenis:['mobil','motor','motor','pikap'],
    gunung:[[38,150,70]], seberang:'Feri Balohan ke Banda Aceh',
    tempat:[{f:.018,sisi:-1,d:15,j:'tugu',judul:'Tugu Kilometer Nol',teks:'Penanda ujung barat Indonesia, di Pulau Weh.'}] },
  { dari:'Banda Aceh', ke:'Medan', pulau:'Sumatra', km:600, titik:[95.32,5.55], pola:'lewat', cuaca:siang, panjang:2100, liku:.7, naik:2,
    ruas:[[.24,'kota','kampung'],[.45,'sawah','sawah'],[.78,'sawit','sawit'],[1,'kota','kota']],
    lampu:[.17,.85], bengkel:.5, hewan:[[.36,'sapi']], rumah:'panggung', lalin:1, jenis:['mobil','truk','motor','bus','pikap'],
    gunung:[[-40,260,90],[52,200,70]],
    tempat:[{f:.09,sisi:1,d:34,j:'baiturrahman',judul:'Masjid Raya Baiturrahman',teks:'Kubah hitamnya jadi lambang kota Banda Aceh.'}] },
  { dari:'Medan', ke:'Bukittinggi', pulau:'Sumatra', km:620, titik:[98.67,3.59], pola:'sore', cuaca:sore, panjang:2200, liku:1.15, naik:6,
    ruas:[[.14,'kota','kota'],[.3,'hutan','bukit'],[.56,'bukit','laut'],[.8,'sawah','bukit'],[1,'kampung','kampung']],
    lampu:[.1], bengkel:.66, hewan:[[.24,'ayam'],[.74,'sapi']], rumah:'gadang', lalin:.9, jenis:['truk','bus','mobil','motor'],
    gunung:[[30,300,110],[-48,240,120]],
    tempat:[{f:.4,sisi:1,d:150,j:'samosir',judul:'Danau Toba',teks:'Danau kaldera yang luas, dengan Pulau Samosir di tengahnya.'},{f:.91,sisi:-1,d:22,j:'jamgadang',judul:'Jam Gadang',teks:'Menara jam beratap gonjong di pusat Bukittinggi.'}] },
  { dari:'Bukittinggi', ke:'Bakauheni', pulau:'Sumatra', km:1000, titik:[100.37,-.3], pola:'lewat', cuaca:pagi, panjang:2200, liku:.8, naik:3,
    ruas:[[.2,'bukit','sawah'],[.38,'sawit','sawit'],[.44,'kota','kota'],[.56,'laut','laut'],[.66,'kota','kota'],[.84,'sawit','kampung'],[1,'laut','bukit']],
    lampu:[.41,.63], bengkel:.7, hewan:[[.28,'kambing'],[.78,'ayam']], rumah:'panggung', lalin:1.1, jenis:['truk','truk','bus','mobil','motor'],
    gunung:[[-26,300,120]], seberang:'Feri Bakauheni ke Merak',
    tempat:[{f:.5,sisi:0,d:0,j:'ampera',judul:'Jembatan Ampera',teks:'Jembatan merah di atas Sungai Musi, Palembang.'}] },
  { dari:'Merak', ke:'Jakarta', pulau:'Jawa', km:120, titik:[106,-5.93], pola:'kota', cuaca:senja, panjang:2000, liku:.45, naik:0, basah:.85,
    ruas:[[.12,'laut','kampung'],[.3,'sawah','kampung'],[1,'kota','kota']],
    lampu:[.38,.6,.9], bengkel:.48, hewan:[], rumah:'kampung', lalin:1.6, jenis:['mobil','motor','motor','buskota','angkot','motor','mobil'], megah:true,
    gunung:[],
    tempat:[{f:.77,sisi:1,d:46,j:'monas',judul:'Monas',teks:'Tugu setinggi 132 meter dengan lidah api berlapis emas.'}] },
  { dari:'Jakarta', ke:'Semarang', pulau:'Jawa', km:680, titik:[106.83,-6.18], pola:'lewat', cuaca:pagi, panjang:2300, liku:1.1, naik:5,
    ruas:[[.1,'kota','kota'],[.34,'teh','teh'],[.46,'kampung','sawah'],[.66,'sawah','sawah'],[.84,'kampung','kampung'],[1,'kota','laut']],
    lampu:[.075,.87], bengkel:.42, hewan:[[.5,'ayam'],[.72,'kambing']], rumah:'joglo', lalin:1.1, jenis:['mobil','motor','bus','truk','angkot'],
    gunung:[[16,340,190],[-34,300,150]], seberang:'Kapal Semarang ke Kumai',
    tempat:[{f:.59,sisi:1,d:48,j:'borobudur',judul:'Candi Borobudur',teks:'Candi Buddha terbesar di dunia, di Magelang.'}] },
  { dari:'Kumai', ke:'Banjarmasin', pulau:'Kalimantan', km:600, titik:[111.72,-2.74], pola:'tropis', cuaca:hujan, panjang:2000, liku:.8, naik:2, hujan:true, basah:1,
    ruas:[[.12,'laut','kampung'],[.46,'hutan','hutan'],[.6,'laut','laut'],[.82,'hutan','hutan'],[1,'kampung','laut']],
    lampu:[.88], bengkel:.68, hewan:[[.32,'kambing']], rumah:'panggung', lalin:.7, jenis:['truk','pikap','motor','mobil'],
    gunung:[], seberang:'Kapal Banjarmasin ke Surabaya',
    tempat:[{f:.24,sisi:-1,d:26,j:'betang',judul:'Rumah betang',teks:'Rumah panjang suku Dayak yang dihuni banyak keluarga.'},{f:.53,sisi:0,d:0,j:'jembatan',judul:'Sungai Barito',teks:'Salah satu sungai terpanjang di Indonesia.'}] },
  { dari:'Surabaya', ke:'Banyuwangi', pulau:'Jawa', km:290, titik:[112.74,-7.25], pola:'sore', cuaca:emas, panjang:2100, liku:.85, naik:4,
    ruas:[[.18,'kota','kota'],[.42,'sawah','bukit'],[.56,'kampung','kampung'],[.8,'savana','savana'],[1,'laut','kampung']],
    lampu:[.13,.5], bengkel:.6, hewan:[[.36,'ayam'],[.7,'sapi']], rumah:'joglo', lalin:1.1, jenis:['truk','bus','mobil','motor','pikap'],
    gunung:[[22,420,130],[40,220,190]], seberang:'Feri Ketapang ke Gilimanuk',
    tempat:[{f:.3,sisi:1,d:0,j:'',judul:'Gunung Bromo',teks:'Gunung api di tengah lautan pasir Tengger.'},{f:.68,sisi:-1,d:0,j:'',judul:'Baluran',teks:'Padang savana di ujung timur Jawa.'}] },
  { dari:'Gilimanuk', ke:'Padangbai', pulau:'Bali', km:135, titik:[114.44,-8.16], pola:'lewat', cuaca:pagi, panjang:2000, liku:1, naik:4,
    ruas:[[.16,'hutan','laut'],[.4,'sawah','sawah'],[.6,'kampung','kampung'],[.82,'sawah','bukit'],[1,'kampung','laut']],
    lampu:[.55], bengkel:.45, hewan:[[.3,'ayam'],[.72,'sapi']], rumah:'bali', lalin:1, jenis:['motor','motor','mobil','pikap','bus'], penjor:true,
    gunung:[[-24,340,170]], seberang:'Feri Padangbai ke Lembar',
    tempat:[{f:.41,sisi:0,d:0,j:'bentar',judul:'Candi bentar',teks:'Gerbang terbelah, ciri khas pintu masuk di Bali.'},{f:.5,sisi:1,d:24,j:'meru',judul:'Pura dan meru',teks:'Menara meru beratap ijuk yang bertingkat ganjil.'}] },
  { dari:'Lombok', ke:'Labuan Bajo', pulau:'Nusa Tenggara', km:480, titik:[116.07,-8.73], pola:'lewat', cuaca:siang, panjang:2200, liku:1.2, naik:6,
    ruas:[[.16,'kampung','kampung'],[.38,'laut','bukit'],[.62,'savana','savana'],[.8,'savana','laut'],[1,'bukit','laut']],
    lampu:[.12], bengkel:.44, hewan:[[.33,'kambing'],[.55,'sapi'],[.74,'komodo']], rumah:'panggung', lalin:.65, jenis:['truk','pikap','motor','mobil'],
    gunung:[[-30,360,210],[28,220,90]], seberang:'Kapal Labuan Bajo ke Makassar',
    tempat:[{f:.7,sisi:1,d:0,j:'',judul:'Tanah komodo',teks:'Kadal terbesar di dunia hidup liar di sekitar sini.'},{f:.9,sisi:1,d:70,j:'pinisi',judul:'Kapal pinisi',teks:'Kapal layar tradisional buatan pelaut Sulawesi Selatan.'}] },
  { dari:'Makassar', ke:'Tana Toraja', pulau:'Sulawesi', km:310, titik:[119.42,-5.14], pola:'sore', cuaca:sore, panjang:2200, liku:1.15, naik:7,
    ruas:[[.1,'laut','kota'],[.2,'kota','kota'],[.42,'sawah','sawah'],[.7,'bukit','hutan'],[.84,'sawah','bukit'],[1,'kampung','kampung']],
    lampu:[.16], bengkel:.48, hewan:[[.35,'sapi'],[.78,'ayam']], rumah:'tongkonan', lalin:.85, jenis:['truk','bus','mobil','motor','pikap'],
    gunung:[[34,280,150],[-28,320,130]], seberang:'Balik ke Makassar, lalu kapal ke Ambon',
    tempat:[{f:.93,sisi:-1,d:24,j:'tongkonan',judul:'Tongkonan',teks:'Rumah adat Toraja dengan atap melengkung seperti perahu.'}] },
  { dari:'Ambon', ke:'Liang', pulau:'Maluku', km:40, titik:[128.18,-3.69], pola:'lewat', cuaca:siang, panjang:1900, liku:1.15, naik:4,
    ruas:[[.18,'kota','kota'],[.32,'laut','laut'],[.5,'kampung','bukit'],[.8,'laut','bukit'],[1,'laut','hutan']],
    lampu:[.12,.42], bengkel:.46, hewan:[[.66,'ayam']], rumah:'kampung', lalin:.9, jenis:['angkot','motor','mobil','angkot'],
    gunung:[[30,240,120]], seberang:'Kapal Ambon ke Merauke',
    tempat:[{f:.25,sisi:0,d:0,j:'merahputih',judul:'Jembatan Merah Putih',teks:'Jembatan kabel yang melintasi Teluk Ambon.'}] },
  { dari:'Merauke', ke:'Sota', pulau:'Papua', km:80, titik:[140.4,-8.5], pola:'cerah', cuaca:emas, panjang:2100, liku:.6, naik:1,
    ruas:[[.18,'kota','kampung'],[.5,'savana','savana'],[.68,'hutan','savana'],[.9,'savana','savana'],[1,'savana','savana']],
    lampu:[.13], bengkel:.3, hewan:[[.4,'kasuari'],[.62,'sapi'],[.8,'kasuari']], rumah:'panggung', lalin:.55, jenis:['pikap','motor','mobil','truk'], musamus:true,
    gunung:[], tamat:true,
    tempat:[{f:.46,sisi:-1,d:13,j:'musamus',judul:'Musamus',teks:'Sarang rayap raksasa di Taman Nasional Wasur, bisa lebih tinggi dari orang.'},{f:.985,sisi:-1,d:13,j:'tugu',judul:'Tugu Kilometer Nol Sota',teks:'Ujung timur perjalanan, dekat batas Papua Nugini.'}] },
];
export const AKHIR = [140.99,-8.43];
export const CAT = [['Merah',0xd3271f],['Kuning',0xf5b50a],['Biru',0x1668c7],['Hitam',0x23262b]];

// Radio: lagu lofi berlisensi CC0 dari OpenGameArt. hujan:1 = diputar duluan saat hujan
export const LAGU = [
  { f:'midnight-cruiser', j:'Midnight Cruiser', o:'Zane Little Music' },
  { f:'countryside', j:'Countryside', o:'TAD' },
  { f:'morning-rain', j:'Morning Rain', o:'TAD', hujan:1 },
  { f:'oceanside', j:'Oceanside', o:'TAD' },
  { f:'rainy-forest', j:'Rainy Forest', o:'TAD', hujan:1 },
  { f:'a-cup-of-tea', j:'A Cup of Tea', o:'TAD' },
];
