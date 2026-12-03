# Portofolio — Wahyu Pratomo

Dibangun **bertahap**. Saat ini **Tahap 1–7: Beranda + About + Mata Kuliah + Project + Skill + Organisasi + Contact**.

## Status tahap

| Tahap | Bagian | Status |
| --- | --- | --- |
| 1 | **Beranda** (animasi masuk nama + header) | ✅ selesai |
| 2 | **About** (foto + profil ringkas) | ✅ selesai |
| 3 | **Mata Kuliah** (roadmap scroll-driven + 11 mata kuliah) | ✅ selesai |
| 4 | **Project** (kartu bertumpuk + galeri foto) | ✅ selesai |
| 5 | **Skill** (dek kartu orbit di tengah + legenda 3 × 3) | ✅ selesai |
| 6 | **Organisasi** (IPB Robotic Club + Himavo Micro IT, galeri foto) | ✅ selesai |
| 7 | **Contact** (email, LinkedIn, telepon) | ✅ selesai |

Versi penuh lama disimpan di `backup-v1-full/`.

## Cara menjalankan

Buka `index.html` langsung di browser (double-click).

## Struktur

```
index.html              Header, Beranda, About, Mata Kuliah, Project, Skill, Organisasi, Contact, lightbox
css/style.css           Tema, layout, animasi masuk Beranda, about, roadmap mata kuliah, project, skill, organisasi, contact, responsif
js/main.js              Animasi masuk, kursor, auto-fit nama,
                        parallax, animasi masuk antar bagian, nav aktif,
                        gambar roadmap mata kuliah (garis + 11 titik),
                        galeri + lightbox,
                        status tumpukan kartu, orbit + sebaran kartu skill,
                        animasi keluar organisasi
assets/wahyu-portrait.jpg  Foto About (1500 × 2666, sudah diputar & dikompres)
assets/projects/<slug>/    Foto tiap project (01.jpg, 02.jpg, ...)\
assets/org/<slug>/         Foto tiap organisasi (01.jpg, 02.jpg, ...)
```

## Urutan masuk website

**Tidak ada layar loading.** Halaman langsung terbuka dan langsung bisa dipakai;
yang tersisa hanya animasi masuk Beranda:

1. **Beranda tampil seketika.** `WAHYU` dan `PRATOMO` terangkat dari balik
   garis (baris kedua menyusul ~0,14 detik kemudian).
2. Menyusul halus: baris meta atas, lalu tombol + deskripsi, lalu `SCROLL,
   GENTLY`. Header ikut turun pelan dari atas.
3. Bagian lain (About, Class, Project, Skill, Organization, Contact) beranimasi
   masuk saat masuk viewport (`IntersectionObserver`).

**Animasi masuk dijamin terlihat, termasuk pada kunjungan pertama.** Ini
masalah nyata pada versi yang memakai loader: animasinya baru dipicu setelah
event `load`, sehingga pada kunjungan pertama (cache kosong, font/gambar
belum siap) browser sudah sempat menggambar nama dalam keadaan diam lebih
dulu — animasinya terlewat, dan baru terlihat setelah refresh ketika semuanya
sudah di cache. Sekarang:

- Skrip kecil di **awal `<body>`** memasang kelas `js-entrance` pada `<html>`
  **sebelum pelukisan pertama**, jadi nama sudah beranimasi dari keadaan
  tersembunyi (`animation-fill-mode: backwards`). Tidak ada kedipan "muncul
  dulu, baru beranimasi".
- Tidak ada penantian font, gambar, atau `load` sama sekali.
- Kalau JS mati/terblokir, `js-entrance` tidak terpasang dan halaman tampil
  normal tanpa animasi — tidak ada nama atau bagian yang tertinggal tak
  terlihat.
- Pada `prefers-reduced-motion: reduce`, `js-entrance` tidak dipasang sama
  sekali sehingga nama langsung tampil diam.


## Isi Beranda

- Header: logo `WAHYU PRATOMO` (dua kata kapital, satu font & warna) di kiri,
  nav `BERANDA · ABOUT · CLASS · PROJECT · SKILL · ORGANIZATION · CONTACT` di kanan.
  Tidak ada label tengah. Tombol "MULAI PROYEK" sudah dihapus.
- Baris meta beranda: `(PORTOFOLIO / ©2026)` · `HARDWARE & ELECTRONICS` ·
  `BOGOR, INDONESIA` — kiri/tengah/kanan presisi (diverifikasi pada 1600px:
  32px / 800px / 1568px).
- Nama besar **WAHYU** (kiri) dan **PRATOMO** (kanan), otomatis mengisi lebar
  layar, dengan animasi masuk + parallax mouse/scroll.
- Deskripsi singkat, `↓ SCROLL, GENTLY`, tombol `LIHAT PROYEK →`.
- Kursor kustom **cincin + titik**. Cincin 30px dengan garis tipis; saat pointer
  di atas elemen interaktif cincin membesar ke **52px**, latarnya berisi biru
  tipis, dan garisnya menyala biru. Titik biru 4px tetap di tengah.

> Tab biru vertikal `W. / ELEKTRONIKA` sudah dihapus. Semua bagian sekarang
> memakai padding kiri-kanan `var(--pad)` yang sama, jadi kolom kiri dan kanan
> simetris (tidak lagi tergeser oleh ruang tab).

## Header tiap bagian

Setiap bagian punya pembuka yang **berbeda bentuk** — tidak lagi memakai baris
meta seragam `(BAGIAN / 0X) · … · …`:

| Bagian | Bentuk header | Ciri |
| --- | --- | --- |
| About | `.hd--about` | Judul editorial: nomor `01` kecil berwarna aksen, judul + garis tipis penuh selebar konten, tanggal rata kanan — tanpa bingkai atau label tempelan |
| Mata Kuliah | `.hd--kuliah` | Nomor `02` kecil berwarna aksen + garis tipis, dengan jejak gelombang SVG kecil di kanan sebagai penanda jalur |
| Project | `.hd--project` | Pita dengan nomor `03` besar berongga (`-webkit-text-stroke`), garis aksen biru di bawah, lima tick bar abu-abu bertingkat di kanan |
| Skill | `.hd--skill` | Nomor `04` besar mengapung abu-abu + matriks 3 × 3 kotak kecil (tiga kotak memakai aksen biru halaman) |
| Organisasi | `.hd--org` | Nomor `05` dalam cincin tipis netral + skala tahun `2024 → 2025 → 2026` bertitik |
| Contact | `.hd--contact` | Baris bergaris bawah dengan pil `● Terbuka untuk kolaborasi` — titik hijau berdenyut (`@keyframes ping`) |

Semua varian memakai kerangka `.hd` + `.hd__body` / `.hd__k` / `.hd__s` dan tetap
ikut animasi `.reveal`. Pada `prefers-reduced-motion`, denyut titik Contact
dimatikan.

### Pembuka bagian — tiga tata letak berbeda

Pembuka (judul besar + paragraf) juga tidak seragam. Project dan Mata Kuliah
memakai pola dua kolom (judul kiri, keterangan kanan), sedangkan tiga bagian
sesudahnya dibedakan bentuknya:

| Bagian | Tata letak pembuka |
| --- | --- |
| **Skill** | **Di tengah.** Judul maksimal 21ch di tengah halaman, di bawahnya garis pendek 48px lalu paragraf maksimal 60ch — mengikuti dek kartu yang juga berpusat. |
| **Organisasi** | **Cermin.** Paragraf pendukung pindah ke kiri dengan garis tegak 1px, judul besar rata kanan. Kebalikan dari Project. |
| **Contact** | **Masthead.** Judul selebar halaman (hingga 92px), lalu paragraf + status menjadi satu strip di bawah yang dipisah garis tipis. |

Di ≤900px ketiganya kembali satu kolom dengan urutan alami (judul lalu
keterangan), dan garis tegak Organisasi tetap dipertahankan sebagai penanda.

## Latar — satu warna

Seluruh halaman memakai **satu warna latar** (`--bg: #121110`), seperti versi
awal:

- `body` dan lapisan tetap `body::before` sama-sama memakai `var(--bg)`.
  Lapisan tetap hanya mencegah pita warna saat digulir.
- Semua bagian (`.home`, `.about`, `.kuliah`, `.project`, `.skill`, `.org`,
  `.contact`) dibuat `background: transparent`, jadi tidak ada blok warna berbeda
  per bagian dan tidak ada gradien yang saling mencampur.
- Kontras teks di atas latar tunggal ini: `--fg` 15.2, `--fg-dim` 7.4,
  `--fg-faint` 5.0, `--blue` 8.1 — semuanya lolos ambang keterbacaan.
- Header saat menempel (`is-stuck`) memakai `rgba(16,17,16,0.9)` + blur supaya
  teks bagian di bawahnya tidak tembus.

## Tipografi — satu keluarga huruf

Hanya dipakai **satu keluarga font**, yaitu sans-serif:

- `--sans: "Inter Tight", "Segoe UI", system-ui, sans-serif` untuk seluruh teks.
- `--mono` sengaja diarahkan ke `var(--sans)`; label teknis tetap terasa
  berbeda lewat huruf kapital + tracking lebar, bukan lewat rupa huruf baru.
- Google Fonts hanya memuat Inter Tight (satu keluarga, bobot 400–900).
  JetBrains Mono tidak lagi diunduh.
- **Font tidak memblokir render.** Stylesheet Google Fonts dipasang dengan
  `media="print" onload="this.media='all'"` (+ fallback `<noscript>`), jadi ia
  tidak masuk jalur kritis. Di ponsel berjaringan lambat stylesheet font bisa
  tertahan beberapa detik; kalau memblokir render, **seluruh halaman** tidak
  dilukis sampai font datang. Dengan pola ini halaman langsung tampil memakai
  `system-ui`/`Segoe UI`, lalu berganti ke Inter Tight begitu siap
  (`display=swap`) — tidak ada teks yang tak terlihat.
- `button { font-family: inherit }` supaya tombol tidak jatuh ke font bawaan
  browser (Arial).

Ukuran teks kecil juga dinaikkan agar nyaman dibaca: label/meta 12–12.5px,
isi kartu 12–18.5px (deskripsi project diskalakan sampai 18.5px), keterangan
daftar skill 12–13.5px (sebelumnya banyak yang 8–10px).

## Isi About

- **Header khas About** (`.hd--about`): judul editorial — nomor `01` kecil
  berwarna aksen sebagai penanda, judul `Profil & lintasan`, tanggal rata kanan,
  ditutup satu garis tipis selebar konten. Tidak ada kembali baris meta seragam
  `(ABOUT / 01)`, tidak ada kotak bingkai atau label `Dossier` tempelan.
- Foto portrait di kolom kiri, rasio **4:5** (desktop ±598×747px), `object-fit:
  cover` dengan fokus 58% horizontal / 22% vertikal supaya wajah tidak terpotong.
  Di desktop foto **sticky** sehingga ikut menemani teks saat digulir.
  Foto asli sudah diputar otomatis sesuai EXIF (orientasi 8) lalu dikompres ke
  1500×2666, ±289 KB.
- Kolom kanan: label `(TENTANG SAYA)`, judul besar, paragraf pembuka, dua
  paragraf penjelas, lalu tabel data singkat (nama, pendidikan, IPK, fokus,
  lokasi), dan tautan `LANJUT KE MATA KULIAH ↓`.
- Semua elemen punya animasi masuk **bergilir** saat bagiannya masuk layar
  (`.reveal` + `IntersectionObserver`, delay bertingkat 0–500ms).
- **Animasi masuk About**: bingkai foto muncul lewat *wipe* `clip-path` dari
  atas ke bawah; di dalamnya foto mulai agak besar + blur lalu mengecil dan
  tajam. Garis di samping label `(TENTANG SAYA)` tumbuh di kiri **dan** kanan,
  judul keluar dari blur sambil kerapatan hurufnya mengencang.
- **Animasi keluar About**: sambil digulir menuju Mata Kuliah, foto dan teks naik
  perlahan lalu memudar (`--out` 0 → 1), jadi perpindahan ke bagian berikutnya
  terasa menyatu, bukan potongan mendadak.

## Isi Mata Kuliah

Sebelas mata kuliah disusun sebagai **roadmap zig-zag yang digambar mengikuti
gulir**: satu garis tebal berjalan mendatar ke kanan, berbelok 180° (belokan U),
lalu mendatar ke kiri, berbelok lagi, dan seterusnya. Setiap mata kuliah hanya
ditampilkan sebagai **nama + semester** — tanpa kartu penjelasan.

| No | Mata kuliah | Semester |
| --- | --- | --- |
| 01 | Elektronika | 1 |
| 02 | Rangkaian Logika & Teknik Digital | 2 |
| 03 | Sinyal dan Sistem Kontrol Elektronik | 3 |
| 04 | Teknologi Sensor dan Aktuator | 3 |
| 05 | Sistem PLC | 4 |
| 06 | Teknologi Bengkel dan Elektromekanik | 4 |
| 07 | Perancangan Sistem Digital | 4 |
| 08 | Proyek Sistem IoT | 5 |
| 09 | Teknologi Robotik | 5 |
| 10 | Machine Learning | 5 |
| 11 | Embedded System | 5 |

- Garis punya **dua lapis**: jalur bayangan redup (`.roadmap__path--soft`) yang
  selalu terlihat penuh sebagai panduan, dan jalur aksen biru
  (`.roadmap__path--main`) yang **digambar bertahap** mengikuti gulir lewat
  `stroke-dasharray`/`stroke-dashoffset`.
- **Kepala garis** (`.roadmap__head`, pil kecil bercahaya) menempel di ujung
  garis dan ikut berputar mengikuti arah garis. Posisinya dihitung dari
  geometri jalur (`tipAt()`), bukan `getPointAtLength()` per frame.
- Tiap mata kuliah terdiri dari lingkaran bernomor + label **nama** dan
  **semester** (huruf kecil redup). Urutan animasinya: ikon memantul naik, lalu
  judul, lalu semester.
- **Bentuk jalur**: baris mendatar bolak-balik, dan tiap ujung disambung
  `A` (busur 180°) yang radiusnya **tepat setengah jarak baris**. Dengan begitu
  tidak ada sisa garis lurus vertikal di ujung, semua sambungannya singgung
  (tangent), dan tidak ada sudut patah.
- Label diletakkan di **sisi luar belokan**: baris yang bergerak ke kanan →
  label di atas garis, baris yang bergerak ke kiri → label di bawah garis. Jadi
  label tidak pernah menabrak baris berikutnya.
- Lebar label dihitung per baris (`--label-w` = lebar kolom dikurangi napas)
  supaya beberapa label dalam satu baris tidak bertabrakan; tingginya diukur
  dari hasil render nyata (`measureLabelH()`), bukan ditebak dari ukuran font.
- Jumlah kolom per baris dipilih **otomatis dari lebar segmen yang tersedia**,
  bukan dipatok per breakpoint: JS mencoba 3 → 2 → 1 kolom dan memakai yang
  segmennya masih ≥ `labelFloor + napas` (±160px). Di 390–600px hasilnya 1
  kolom (dua kolom di lebar itu membuat label 140px meluber ke kolom
  sebelahnya), 768px ke atas 2 kolom, ≥1280px 3 kolom.
- **Tinggi panggung dihitung dari kebutuhan isi**, bukan `vh × jumlah baris`:
  `--roadmap-stage-h` = `capPad × 2 + rowGap × (rows − 1)`, dan `rowGap`
  sendiri = tinggi label berhadapan + penanda + napas. Dulu panggung dipatok
  `46vh × 11 = 4271px` padahal jalurnya hanya butuh ±2100px, sehingga sisa
  ±1470px terbagi rata menjadi 725px ruang kosong di atas baris pertama dan
  746px di bawah baris terakhir — itu penyebab jarak menganga di ponsel.
  Sekarang sisa ruang atas/bawah hanya ±90–110px (setinggi label terluar).
- **Kecepatan gulir diselaraskan dengan titik**: satu sumbu `t` (0..1) dipakai
  bersama oleh `progressRaw()` dan tabel `lengthMap` (`mapLength()`). Semua
  baris dipetakan pada rentang yang sama — dari **baris pertama** sampai
  **baris terakhir** — sehingga `t = 0` tepat ketika baris pertama menyentuh
  dasar layar dan `t = 1` saat baris terakhir menyentuh dasar layar. Garis baca
  ada di **dasar layar** (`READ_LINE = 1.0`), jadi animasi mulai bergerak
  segera setelah baris pertama terlihat (tidak menunggu baris naik ke tengah
  layar). Di dalam satu baris, ujung masuk/keluar diberi `t` berbeda (8%
  jarak baris) sehingga belokan U juga memakan gulir dan garis tidak melompat.
  Nilai `at` tiap baris diambil dari ujung baris yang **diurutkan menurut
  urutan gambar** (bukan urutan x), supaya baris ke kiri tidak memberi `at`
  menurun dan ujung jalur selalu tercapai. Karena satu baris memuat beberapa
  mata kuliah, beberapa titik bisa menyala bersamaan; di ponsel (1 per baris)
  tiap titik menyala tepat satu per satu.
- Menambah/mengganti mata kuliah cukup mengubah satu entri array `steps` di
  `js/main.js` (`title` = nama mata kuliah, `meta` = semester). Jumlah baris,
  belokan, posisi titik, dan tinggi panggung dihitung ulang otomatis — tidak ada
  koordinat manual.
- `prefers-reduced-motion: reduce` → garis langsung penuh dan semua mata kuliah
  tampil tanpa animasi.
- Setelah roadmap selesai, tautan `LANJUT KE PROYEK ↓` membawa ke bagian Project.

## Isi Project

Lima kartu berpanel kertas terang dengan **tab warna di atasnya**, ditumpuk
seperti dek kartu: saat digulir, kartu berikutnya naik menutupi kartu sebelumnya
dan hanya menyisakan **tab berwarnanya** di atas.

| No | Project | Aksen | Gambar |
| --- | --- | --- | --- |
| 01 | SMILE — Smart Soil Monitoring & Automatic Irrigation | `#8ea6ff` | 3 |
| 02 | DREAMPALM — Drone Pertanian Semi-Otonom | `#7fd7a8` | 3 |
| 03 | ANTRAC — Robot Tank Berbasis PLD | `#f2a65a` | 3 |
| 04 | WTP — Water Treatment Plant Control | `#6ec8d8` | 3 |
| 05 | BUGBUSTER — Eco UV Pest Trap | `#e2c96a` | 2 |

- Setiap kartu lebih lebar dari kolom teks halaman (maksimal 1640px, menyisakan
  margin kiri-kanan) dan tingginya mengikuti isi, bukan tinggi layar, sehingga
  tidak memanjang di monitor besar.
- Bilah atas hanya memuat alamat proyek (`~/proyek/...`) dan tahun; titik-titik
  jendela palsu sudah dihapus agar terasa seperti lembar studi kasus.
- Panel kiri berisi kategori, judul, deskripsi, tag, peran, dan tombol
  **BUKA GALERI**. Panel kanan berisi foto dengan bingkai warna aksen dan sudut
  membulat; tinggi foto `clamp(300px, 24vw, 430px)`.
- Teks panel kiri: judul `clamp(36px, 4vw, 72px)`, deskripsi `clamp(15.5px,
  1.02vw, 17px)` dengan lebar baris 48ch, subjudul 15-17.5px, tag 12px, peran 12px.
- Galeri per kartu: tombol **← / →**, penghitung `01 / 03`, titik navigasi, dan
  **swipe** di area gambar.
- Klik gambar atau tombol **BUKA GALERI** membuka **lightbox** layar penuh
  (panah kiri/kanan, `Esc` untuk menutup, swipe, dan scroll halaman terkunci).
- Kartu diberi animasi isi bertingkat saat mulai masuk layar, dan bilah atas
  kartu yang sudah tertutup disembunyikan agar stripnya tetap bersih.
- Kartu yang **sedang tampil tampil paling besar**. Begitu terlewati, kartunya
  mengecil bertahap (sampai ±0.78) dan masuk ke bawah kartu berikutnya, jadi
  strip tab lama terlihat seperti tumpukan kartu yang sudah lewat.
- Di layar kecil, panel gambar pindah ke atas teks dan tumpukan tetap berjalan
  dengan tab yang lebih pendek.

### Mengganti / menambah foto project

1. Siapkan foto, simpan sebagai `assets/projects/<slug>/01.jpg`, `02.jpg`, dst.
   (`<slug>`: `smile`, `dreampalm`, `antrac`, `wtp`, `bugbuster`).
2. Kalau jumlah foto berubah, tambah/hapus satu baris
   `<img class="pcard__shot" ...>` di dalam `div.pcard__slides` pada kartu yang
   bersangkutan, lalu sesuaikan angka `src` dan `alt`.
3. Penghitung `01 / 03`, titik navigasi, dan daftar lightbox **dibuat otomatis**
   oleh `js/main.js` — tidak perlu mengubah JS.
4. Foto ideal berasio **16:10**; galeri memakai `object-fit: cover`, jadi bagian
   tepi bisa terpotong di layar sempit. Ukuran aman ±1600×1000 px.

## Isi Skill

Sembilan **keterampilan** yang diambil persis dari kolom *Keterampilan* di CV
(urutannya dipertahankan) ditampilkan dua kali: sebagai **sembilan kartu** di
tengah panggung, dan sebagai **legenda 3 × 3** di bawahnya.

| No | Keterampilan (sesuai CV) | Warna kartu | Ringkasan |
| --- | --- | --- | --- |
| 1 | Skematik Rangkaian | `#8ea6ff` | Rancang & gambar skematik secara terstruktur |
| 2 | Pemilihan Komponen | `#f2a65a` | Pilih komponen efisien, andal & hemat biaya |
| 3 | Pemrograman Firmware | `#7fd7a8` | Tulis & unggah firmware mikrokontroler via Arduino IDE |
| 4 | Troubleshooting | `#e8a5c8` | Identifikasi, analisis & atasi masalah rangkaian |
| 5 | Menyolder | `#6ec8d8` | Solder presisi, koneksi kuat & sesuai standar |
| 6 | Mendesain PCB | `#e2c96a` | Rancang tata letak sirkuit tercetak dengan DipTrace |
| 7 | Kerjasama Tim | `#e88a8a` | Bekerja efektif dalam tim di setiap proyek |
| 8 | Kepemimpinan | `#9ecb6a` | Koordinasi tim teknis secara terencana & tepat waktu |
| 9 | Komunikasi | `#b79cf0` | Sampaikan ide & informasi jelas, terstruktur, efektif |

- **Kartu bergaya UNO asli**: bingkai **putih tebal** (latar `.scard__face`
  putih, bidang warna aksen digambar `::before` dengan `inset: var(--frame)`),
  lalu **oval putih berupa BIDANG PENUH** (bukan garis) dari
  `.scard__crest::before`: `background: #fff`, `border-radius: 50%`,
  `width: 115%` area dalam, `aspect-ratio: 1.10 / 1`, diputar **−20°**.
  Karena lebih lebar dari kartu, **kedua ujung oval terpotong tepi kiri &
  kanan** — persis kartu Uno aslinya; warna aksen hanya tersisa di keempat
  sudut.
- **Tengah kartu hanya logo keahlian**, bukan angka (angka besar `.scard__big`
  sudah dihapus dari markup dan CSS). Angka hanya ada di **dua sudut
  berlawanan**: kiri-atas (`.scard__num--tl`) dan salinan yang **diputar 180°**
  di kanan-bawah (`.scard__num--br`). **Tidak ada teks apa pun** di dalam
  kartu — nama & deskripsi skill ada di daftar **Keterangan** di bawah dek.
- **Penomoran `1`–`9` tanpa nol di depan** (bukan `01`), konsisten di kartu
  maupun di daftar keterangan.
- Semua ukuran kartu diturunkan dari lebar kartu (`--cw`, ditulis JS):
  `--num-size`, `--frame`, `--radius`, `--corner`. Jadi proporsi Uno tetap sama
  dari 320px sampai 2560px dan tetap seimbang saat dek mengecil di jendela
  pendek. Rasio kartu tetap **3 : 4** (`aspect-ratio`); kotak pembatas oval yang
  terlihat terukur **100% lebar × 73–75% tinggi** kartu di semua lebar
  (320–2560px).
- Tidak ada lagi elemen kaki kartu (`.scard__foot` / `.scard__name` /
  `.scard__note`) maupun aturan CSS-nya — kartu murni angka + logo.
- **Animasi seperti video referensi**: sembilan kartu duduk pada satu **lingkaran
  3D (orbit)** di tengah panggung dan berputar. Sambil digulir, orbit berputar
  satu putaran penuh, lingkaran lalu **mengerut menjadi tumpukan rapi di tengah**,
  baru kemudian kartu-kartu **dibagikan satu per satu** ke grid 3 × 3 dengan
  easing yang melambat. Urutan ini membuat tidak ada kartu yang melayang
  menembus kartu lain.
- **Kecepatan putaran**: profil kecepatannya trapesium halus (mulai dari diam →
  konstan di tengah → berhenti pelan), dan ruang gulirnya panjang
  (`min-height: calc(100svh + 620px)`), jadi satu putaran penuh tidak terasa
  cepat dan kartu benar-benar tenang sebelum mulai menyebar.
- Saat belum digulir, dek juga **berputar pelan sendiri** (gerak *idle*) supaya
  terasa hidup; gerak ini memudar begitu kartu mulai menyebar.
- Di layar lebar, `.deckbox` (panggung dek) **dipin tepat di tengah** selama
  kartu berputar dan menyebar, jadi seluruh animasi terlihat di satu layar.
  Daftar penjelasan ada di bawah panggung, bukan di sampingnya.
- **Legenda di bawah**: sembilan keterangan disusun sebagai grid **3 × 3** dengan
  pembatas 1 px; tiap sel berisi titik warna aksen, nomor, nama, dan deskripsi.
  Di ponsel legenda menjadi 2 kolom.
- **Hover kartu** mengangkat dan memiringkan kartu ke arah kursor; baris legenda
  yang cocok ikut tersorot warna aksennya (dan sebaliknya, hover baris menyorot
  kartunya). Fokus keyboard juga menandai pasangan kartu ↔ baris yang sama.
- Di tablet/ponsel, dek mengalir biasa (tidak dipin); orbit serta sebaran tetap
  berjalan mengikuti gulir.

### Kesejajaran legenda dengan kartu

Legenda sekarang berada di bawah panggung, jadi **tidak** lagi dipaksa sejajar
baris demi baris dengan kartu. Karena itu `.slist__group` dihapus, begitu pula
variabel `--card-h`, `--deck-gap`, `--deck-h`, dan `--deck-offset` yang dulu
dipakai untuk menyamakan tinggi daftar dengan dek. `measureSkill()` kini hanya
menghitung `--pin-top` dan `travel`.

Karena kartu kini **tidak berisi teks** (hanya angka + logo), tidak ada lagi
yang perlu disejajarkan di dalam kartu: `.scard__foot`, `.scard__name`, dan
`.scard__note` beserta aturan tinggi minimumnya sudah dihapus. Nama dan
deskripsi skill sepenuhnya ada di daftar **Keterangan**.

## Isi Organisasi

Dua organisasi yang diambil dari CV, masing-masing berupa kartu kertas terang
dengan panel foto di bawahnya. Headernya **nomor `04` di dalam cincin tipis**
warna netral (bukan cap amber), plus skala tahun `2024 → 2025 → 2026` bertitik.

| No | Organisasi | Peran | Periode | Aksen |
| --- | --- | --- | --- | --- |
| 01 | **IPB Robotic Club** | Anggota Divisi Elektronika VTOL | Jan 2026 – Sekarang | `#8ea6ff` |
| 02 | **Himavo Micro IT** | Anggota — Humas Micro Techno Education | Nov 2024 – Nov 2025 | `#f2a65a` |

- IPB Robotic Club: mengembangkan dan merancang sistem kelistrikan drone yang
  efisien, dengan kinerja optimal dan sesuai standar keselamatan industri.
- Himavo Micro IT: humas program *Micro Techno Education (MTE)* di SMKN 2 Kota
  Bogor — koordinasi komunikasi publik dan hubungan dengan pihak eksternal.
- Tiap kartu punya **galeri foto sendiri**: tombol ← / →, penghitung `01 / 02`,
  titik navigasi, swipe, dan **lightbox** layar penuh saat gambar diklik.
- **Animasi masuk**: kartu muncul bergilir (`data-reveal`, delay 0 / 120 ms).
- **Animasi keluar**: sambil menuju Contact, tiap kartu naik dan memudar
  (`--out` 0 → 1) berdasarkan posisinya sendiri, jadi kartu atas memudar lebih
  dulu daripada kartu bawah — bukan seluruh bagian sekaligus.

### Mengganti / menambah foto organisasi

1. Siapkan foto, simpan sebagai `assets/org/ipb-robotic-club/01.jpg`, `02.jpg`,
   dst. — atau `assets/org/himavo-micro-it/01.jpg`, dst.
2. Kalau jumlah foto berubah, tambah/hapus satu baris `<img class="pcard__shot"
   ...>` di dalam `div.pcard__slides` kartu yang bersangkutan.
3. Penghitung, titik navigasi, dan isi lightbox dibuat otomatis oleh
   `js/main.js`; tidak perlu mengubah JS.
4. Foto ideal berasio **16:10** (±1600×1000 px). Saat ini masih berupa gambar
   placeholder bertuliskan `FOTO 01` / `FOTO 02`.

## Isi Contact

- Header khas Contact: label `KONTAK` dengan garis bawah + aksen biru pendek,
  dan nomor bagian `05` berongga di kanan. Tidak ada lagi baris
  `BOGOR, INDONESIA · WIB` (lokasi sudah ada di footer).
- Judul besar *"Butuh tangan teknis untuk urusan hardware dan otomasi?"*,
  paragraf pembuka, dan status `● MENCARI KESEMPATAN MAGANG · 2026` dengan
  titik hijau berdenyut.
- Empat kanal kontak berupa baris besar yang bisa diklik. Baris pertama
  **Unduh CV** sengaja dibedakan (garis biru kiri + latar biru tipis + ikon
  unduh) supaya langsung terlihat:

  | No | Kanal | Teks tampil | Tautan |
  | --- | --- | --- | --- |
  | 01 | **Unduh CV** | `Wahyu-Pratomo-CV.pdf` | `assets/Wahyu-Pratomo-CV.pdf` (`download`) |
  | 02 | Email | `wahyupratomo221@gmail.com` | `mailto:` |
  | 03 | LinkedIn | `/in/wahyu-pratomo` | `linkedin.com/in/wahyu-pratomo-bb3544325` |
  | 04 | Telepon | `+62 895-2412-8626` | `tel:+6289524128626` |

- Berkas CV disimpan di `assets/Wahyu-Pratomo-CV.pdf`. Untuk menggantinya,
  timpa berkas itu (nama sama) atau ubah `href` pada baris 01.
- Hover/fokus memunculkan garis biru di kiri, menggeser baris, dan memindahkan
  panah `↗` (khusus CV: ikon unduh ⤓). Di ponsel, label kanal dan nilainya
  bertumpuk dua baris.
- Footer kecil `© 2026 Wahyu Pratomo — Bogor, Indonesia` dan tautan
  **Kembali ke atas ↑**.

## Tambahan lintas bagian

- **Header** otomatis berlatar blur setelah halaman digulir (`is-stuck`), dan
  memberi garis bawah biru pada bagian yang sedang aktif (`is-active`).
- Navigasi memakai *smooth scroll* dan sudah memperhitungkan tinggi header
  (`scroll-margin-top`). Ada tujuh item nav; di bawah 900px nav bisa digeser
  mendatar, lalu di ≤470px dibungkus menjadi dua baris yang seimbang — lima item
  di baris pertama, `ORGANIZATION · CONTACT` di baris kedua (`.head__break`).
- **URL selalu bersih, tanpa `#bagian`.** Klik logo atau item nav tetap melompat
  ke bagiannya (smooth scroll), tetapi address bar tidak pernah ditulisi hash:
  alamatnya tetap `pratomo.site` saja. Bila halaman dibuka dengan hash lama
  (mis. tautan `#project` yang sudah terlanjur dibagikan), hash itu dibersihkan
  setelah `load` — jadi lompatan awalnya tetap terjadi, lalu URL kembali bersih.

## Catatan teknis

- **Kode bersih tanpa komentar.** `index.html`, `css/style.css`, dan
  `js/main.js` sengaja dikirim **tanpa komentar sama sekali** — baik `<!-- -->`,
  `/* */`, maupun `//`. Semua penjelasan cara kerja dipindahkan ke README ini,
  jadi berkas yang di-inspect lewat DevTools hanya berisi kode yang benar-benar
  dijalankan. Penghapusan dilakukan dengan parser yang menghormati string,
  template literal, dan `url("data:...")`, sehingga tidak ada karakter di dalam
  nilai yang ikut terpotong; isi kode sebelum dan sesudah pembersihan
  diverifikasi **identik** karakter per karakter.
- **Tidak ada layar loading.** Seluruh blok `.loader*` (markup, CSS, dan
  `discharge()`/`whenReady()` di `js/main.js`) sudah dihapus; `html.is-loading`
  juga hilang sehingga halaman tidak lagi dikunci `overflow: hidden` di awal.
- **Animasi masuk Beranda** dipicu kelas `js-entrance` yang dipasang skrip
  paling awal di `<body>`, bukan setelah `load`. Lihat bagian "Urutan masuk
  website" untuk alasannya (animasi yang dulu kadang tidak terlihat pada
  kunjungan pertama).
- **Kursor kustom = cincin + titik.** Cincin 30px bergaris tipis, membesar ke
  52px dengan latar biru tipis saat di atas elemen interaktif
  (`body.is-hover`). Titik biru 4px tetap di tengah.
- **Satu pola hover.** Semua elemen interaktif memakai durasi dan kurva yang
  sama, yaitu `--hov: 0.18s` + `--hov-ease`, **tanpa `transition-delay`**.
  Sebelumnya tiap elemen punya durasi berbeda (0.25s–0.55s) dan beberapa memakai
  delay, sehingga satu kali hover terasa seperti dua efek yang datang
  bergantian. Hover yang dipakai hanya perubahan **satu bidang**:
  - tombol & nav: `background`/`color` + sedikit angkat/garis bawah
  - baris legenda skill: hanya `background`
  - kartu skill 3D: angkat + bayangan
  Detail angka ada di tabel "Catatan teknis" bagian hover.
- **State kursor** dijaga `sync()` di `js/main.js`. Selain `pointerover`/
  `pointerout`, `sync()` juga dipanggil pada setiap `pointermove` sebagai jaring
  pengaman: `pointerout` tidak selalu datang (pointer keluar jendela, atau
  elemen dipindah animasi), sehingga hover bisa "menempel" padahal pointer sudah
  di area kosong. Yang disimpan hanya `is-hover`, `is-press`, dan `is-text`.
- Nama Beranda naik dengan `nameReveal` (delay `0.05s`, baris 2 `0.19s`),
  lalu tombol/deskripsi menyusul di `0.5s` dan `SCROLL, GENTLY` di `0.62s`.
- Kartu project memakai `position: sticky` dengan offset `--stick` + `--i ×
  --tabh`, jadi tiap kartu berhenti berurutan dan tab lama tetap terlihat.
- `padding-bottom` `.pstack` hanya disisakan sedikit di layar kecil
  (`clamp(0px, 6svh, 64px)`) karena tinggi kartu kini mengikuti isi; tidak ada
  lagi ruang ekstra berbasis tinggi layar.
- Skala kartu project dihitung dari progres kartu-kartu setelahnya: tiap kartu
  yang sudah lewat menambah kedalaman, lalu `--shrink = 1 − depth × 0.055`
  (maksimal 5 tingkat). Skala diterapkan pada `.pcard__win` dengan
  `transform-origin: top center`, jadi badan kartu mengecil ke tengah
  sementara tab berwarnanya tetap rapi di atas.
- **Tab menyatu dengan kartu tanpa garis.** `.pcard__win` memakai
  `border-radius: 0 18px 18px 18px` — sudut kiri-atas sengaja **siku** karena
  di situlah tab menempel. Sebelumnya keempat sudut 18px, sehingga lengkungan
  kiri-atas kartu menyembul di bawah tab yang bersudut siku (`8px 8px 0 0`)
  dan terbaca sebagai garis terputus. Ketiga sudut lain tetap melengkung.
- Kartu skill tidak lagi memakai `--p` dan tidak memakai `opacity`. `js/main.js`
  menghitung variabel per kartu setiap frame: `--tx`/`--ty` (geser dari tempat
  duduknya di grid), `--tz` (kedalaman 3D), `--sc` (skala), `--lift` (kartu
  yang sedang dibagikan terangkat), `--rot` (putaran bidang), `--ax`/`--ay`
  (kemiringan 3D), serta `--veil` (0–1, lapisan gelap).
- **Kartu tidak transparan** — itulah yang membuat kartu tampak "menembus".
  Kartu di belakang orbit digelapkan lewat overlay `.scard__face::after`
  (`background: #14120e`, `opacity: calc(var(--veil) × 0.72)`), bukan dengan
  menurunkan `opacity` kartunya. Tepi kartu tetap padat.
- Angka dasar orbit: `baseAng[i] = (i / N) × 2π − π/2`, lalu
  `ox = orbitR × sin(ang)` dan `oy = orbitR × orbitKY × cos(ang)`.
  Radius menyusut saat fase *gather*: `liveR = orbitR × (1 − gatherE × 0.96)`,
  dan tiap kartu diberi geseran `fan` supaya tumpukan terlihat seperti dek
  yang ditumpuk rapi, bukan menumpuk tepat di satu titik.
- `depth = (cos + 1) / 2` menentukan skala (`0.76 + 0.22 × depth`, dikali
  `orbitK` saat mengorbit lalu dinaikkan ke `0.9 + 0.06 × depth` saat menjadi
  tumpukan), kedalaman `--tz`, penggelapan `--veil`, dan `z-index`
  (`6 + depth × 8`; kartu yang sedang terbang memakai `34` agar di atas grid).
- `orbitR` mengikuti lebar kartu, lalu dibatasi jarak **nyata** pusat dek ke tepi
  viewport terdekat dikurangi setengah lebar kartu:
  `orbitR = clamp(min(cw × 2.6, room − halfFit), cw × 0.9, cw × 3.2)`. Dengan
  `room = min(pusatX, lebar layar − pusatX) − 12`, lingkaran bisa lebar seperti
  video referensi tanpa kartu terpotong di tepi layar.
- `orbitKY = clamp(0.74 + (1.7 − orbitR / cw) × 0.48, 0.74, 1.06)` — makin
  sempit dek, lingkaran makin bulat agar kartu atas/bawah tidak berdesakan.
  `orbitK = clamp((orbitR / cw − 0.55) / 1.15, 0.5, 1)` mengecilkan kartu saat
  cincin rapat (mobile), jadi tidak ada kartu yang saling menimpa.
- Di layar ≥ 901px, `.skill__grid` dibuat `min-height: calc(100svh + 620px)` dan
  `.deckbox` memakai `position: sticky` pada `--pin-top`. Progres dibaca dari
  gulir grid: `p = (pinTop − grid.top) / travel`, dengan
  `travel = tinggi grid − tinggi panggung`. `--pin-top` (tengah vertikal
  panggung) dihitung di JS saat resize.
- Fase animasi: `SPIN_END = 0.54` (satu putaran penuh), `GATHER_END = 0.66`
  (lingkaran mengerut jadi tumpukan), lalu kartu dibagikan mulai
  `SPREAD_FIRST = 0.66` dengan jeda `SPREAD_STEP = 0.02` dan durasi
  `SPREAD_WIN = 0.18` per kartu. Easing pelepasan `1 − (1 − t)³`.
- Putaran memakai `trapEase(t, 0.24)` (profil kecepatan trapesium: akselerasi →
  konstan → deselerasi) supaya tidak ada hentakan di awal maupun akhir.
- Gerak *idle*: `idleAng` bertambah `dt × 0.00028` per frame dan dimatikan
  perlahan saat `p` naik (`1 − clamp(p / 0.35, 0, 1)`). Loop-nya dijalankan oleh
  `IntersectionObserver` pada `.deckbox` (threshold 0.05), jadi berhenti saat
  bagian Skill tidak terlihat, dan tidak aktif pada `prefers-reduced-motion`.
- `.deckbox` **tidak boleh** diberi `position: relative`; aturan itu menimpa
  `sticky` karena urutan tulisnya lebih akhir.
- Di layar sempit progres dibaca dari titik tengah panggung:
  `p = (0.72 × tinggi layar − tengah panggung) / (0.3 × tinggi layar)`.
- Lebar dek dibatasi juga oleh tinggi layar — desktop
  `calc((100svh − 210px) × 0.75)`, tablet `calc((100svh − 240px) × 0.78)` —
  jadi pada jendela lebar-tapi-pendek seluruh 3 × 3 tetap muat saat dipin.
- `prefers-reduced-motion`: animasi masuk & kursor dimatikan (nama langsung
  tampil karena `js-entrance` tidak dipasang), panggung skill tidak dipin dan
  semua kartu langsung tampil 3 × 3
  (`--tx`/`--ty`/`--tz`/`--lift` = 0, `--sc` = 1, `--veil` = 0). Kursor kustom
  tidak dipasang, jadi `cursor: auto` bawaan sistem yang dipakai.
- Tidak ada lagi penantian aset: karena tidak ada layar loading, halaman tidak
  pernah menahan diri menunggu font/gambar. Animasi masuk nama berjalan
  seketika, sisa gambar tetap memakai `loading="lazy"`.
- Roadmap mata kuliah digambar di `js/main.js` (bagian 8b). SVG memakai
  `viewBox` seukuran panggung (`.roadmap__stage`) dalam **piksel**, jadi tidak ada
  pelar skala: tebal garis dan ukuran kepala garis tetap seperti di CSS.
  (`preserveAspectRatio="none"` beserta `vector-effect` sempat dicoba, tetapi
  `vector-effect` membuat Chrome mengabaikan `preserveAspectRatio`, sehingga garis
  ter-render di kotak 100×100 dan mengecil jadi 0,1px — kombinasi itu dihindari.)
- Jalur dibangun sebagai **zig-zag U**: tiap baris (`r`) menggambar satu segmen
  mendatar (`L`), lalu — kalau bukan baris terakhir — satu busur 180°
  (`A R R 0 0 sweep`) yang langsung menyambung ke baris berikutnya. **Radius
  belokan `R` = tepat setengah jarak baris**, jadi busur itu memenuhi seluruh
  jarak antar baris: tidak ada sisa garis lurus vertikal di ujung yang dulu
  tampak seperti patahan, dan sambungannya selalu singgung (tangent).
  `sweep` = 1 untuk baris ke kanan, 0 untuk baris ke kiri.
- Ujung baris disisakan selebar `max(edge, R)` di tiap sisi panggung, sehingga
  busur U menonjol keluar baris tapi tetap di dalam panggung. `R` juga dibatasi
  `(lebar − 2·edge) / 4` supaya baris mendatar tidak menyusut jadi dua garis
  tegak yang berdempet.
- `R` diberi lantai (`rowGapMin = ruangLabel + node + 24`) agar dua label yang
  saling berhadapan antar baris (label di bawah baris atas + label di atas
  baris bawah) tidak bertabrakan, terutama di ponsel.
- Titik tiap mata kuliah diletakkan di **tengah masing-masing segmen kolom**
  (`xs + seg·(k+0.5)`), bukan dari pecahan panjang busur, jadi tidak pernah
  jatuh di dalam belokan. `x`-nya di-clamp ke `[labelW/2 + 6, W − labelW/2 − 6]`
  supaya label di ujung baris tidak terpotong tepi panggung.
- Untuk tiap titik, nilai `at` (fraksi panjang busur) dihitung **analitis**,
  bukan lewat sampling SVG. Jalurnya hanya segmen mendatar (panjang sama tiap
  baris) yang disambung busur setengah elips (`rx = R`, `ry = dy/2`), jadi
  panjang kumulatifnya bisa dijumlahkan langsung — `O(jumlah baris)` tanpa
  menyentuh DOM. Panjang busur elips diintegrasikan dengan **Simpson 64 pias**
  (akurat < 0,01 px). Hasil yang sama juga memberi `atStart`/`atEnd` tiap baris
  (fraksi busur di ujung baris `xs`/`xe`), yang dipakai `lengthMap`.

  > **Kenapa bukan sampling lagi?** Versi lama memanggil
  > `pathBase.getPointAtLength()` **2001 kali** lalu memindai 2001 titik per
  > titik. Satu panggilan butuh ±0,5 ms (3–5× lebih lambat di ponsel), jadi
  > satu `layout()` memakan **6–16 detik** dan membekukan main thread: browser
  > tidak sempat melukis apa pun sehingga di HP hanya nama di Beranda yang
  > terlihat. Karena `layout()` sempat dipanggil tiga kali (awal,
  > `fonts.ready`, dan ResizeObserver), totalnya bisa puluhan detik.
  > Setelah diganti analitis: **4 long task / 6.292 ms → 1 long task / 256 ms**.
- **Posisi kepala garis** juga dihitung sendiri (`tipAt()`), bukan lewat
  `getPointAtLength()` dua kali setiap frame. Untuk busur dipakai parameter
  sudut `th` dengan panjang busur dari 0 ke `th` (Simpson), jadi fraksinya
  konsisten dengan `at` tiap titik. Selisih terhadap SVG asli **< 0,05 px**.
- **`layout()` dijaga `layoutOnce()`**: hanya dijalankan ulang kalau ukuran
  panggung / tinggi jendela / breakpoint benar-benar berubah. Tanpa guard ini
  `layout()` terpicu tiga kali berturut-turut saat halaman dibuka (yang ketiga
  berasal dari ResizeObserver yang bereaksi terhadap perubahan
  `--roadmap-stage-h` hasil layout pertama itu sendiri).
- Penanda (lingkaran bernomor) dipindah ke lapisan sendiri `.roadmap__z` di atas
  garis, supaya tidak tertutup sapuan `stroke-dashoffset`. Karena itu keadaannya
  ditandai dengan kelas `.is-in` **pada elemen ikonnya**, bukan lewat
  `.ritem.is-in .ritem__icon` (ikon sudah bukan anak `.ritem`).
- **Pemetaan gulir ↔ garis** memakai satu sumbu `t` (0..1):
  - `progressRaw()` menghitung posisi garis baca (`READ_LINE = 1.0` → **dasar
    layar**) di koordinat panggung, lalu menormalkannya pada rentang **baris
    pertama → baris terakhir**:
    `t = (readY − rowY[0]) / (rowY[last] − rowY[0])`, di-clamp 0..1. Jadi
    `t = 0` tepat saat baris pertama menyentuh dasar layar dan `t = 1` saat
    baris terakhir menyentuh dasar layar. Satu rumus lurus, tanpa cabang —
    progres tidak pernah melonjak atau mundur.
  - `buildLengthMap()` memakai rumus skala yang **sama** (baris pertama →
    baris terakhir), lalu ujung masuk/keluar tiap baris diberi `t` berbeda
    (8% jarak baris), jadi belokan U di antara baris juga memakan gulir
    (tidak melompat). Ujung baris diurutkan **menurut urutan gambar**
    (`Math.min`/`Math.max` dari `atStart`/`atEnd`), bukan menurut `x` — kalau
    tidak, baris ke kiri (menggambar dari x besar ke x kecil) memberi `at`
    menurun dan ujung jalur (`at = 1`) tidak pernah tercapai, sehingga bar
    berhenti di ±0.82.
  - `mapLength(t)` menginterpolasi tabel itu, jadi garis bergerak saat barisnya
    dibaca dan melambat di belokan. Progresnya dihaluskan dengan interpolasi
    0.16 per frame lewat `requestAnimationFrame`, lalu
    `strokeDashoffset = totalLength × (1 − progress)`.
  - Kalau garis baca dinaikkan (mis. 0.55 = tengah layar), animasi baru mulai
    setelah baris pertama naik jauh ke atas layar — terasa "menunggu". Karena
    itu `READ_LINE` sengaja 1.0.
- **Tinggi panggung harus diset sebelum `stage.clientHeight` dibaca** di
  `layout()`, karena `H` dipakai untuk `viewBox` SVG. `layout()` menulis
  `--roadmap-stage-h` lebih dulu, baru membaca `clientHeight`. Kalau urutannya
  dibalik, `H` terbaca dari tinggi lama dan seluruh geometri meleset.
- Langkah yang belum tercapai diberi kelas `.is-ahead` (`visibility: hidden`),
  jadi tidak ada judul yang "menggantung" menunggu garis datang.
- Lebar zig-zag diatur variabel CSS `--roadmap-rope` (semua breakpoint = 1,
  artinya selebar panggung). `--roadmap-row-h` dan `--roadmap-stage-h` **tidak
  ditulis di CSS** — keduanya diisi JS dari tinggi label nyata, supaya tidak
  ada dua sumber kebenaran yang bisa berbeda. Jumlah kolom juga dipilih JS
  (lihat `solve(perRowTry)`), bukan dipatok per breakpoint.
- Garis digambar ulang pada `resize` (debounce 150ms), perubahan breakpoint
  (`matchMedia`), `ResizeObserver` pada panggung, dan setelah
  `document.fonts.ready` (font mengubah tinggi baris).
- `prefers-reduced-motion`: garis utama langsung penuh (`strokeDashoffset = 0`)
  dan semua mata kuliah langsung tampil tanpa animasi.

## Tahap berikutnya

Ketujuh bagian nav (Beranda, About, Class, Project, Skill, Organization,
Contact) sudah lengkap — termasuk bagian **Mata Kuliah** di antara About dan
Project. Langkah berikutnya tinggal penyempurnaan: mengganti foto placeholder di
`assets/projects/<slug>/` dan `assets/org/<slug>/` dengan foto asli, dan
menambah isi bila ada project atau organisasi baru.

