/* =========================================================
   DATA SIMULASI MEDILINK
   Ubah angka/teks di file ini untuk memperbarui isi website.
   ========================================================= */

const USERS = [
  { email: "admin@medilink.id", password: "pmik2026", nama: "Admin" }
];

/* Komponen KLPCM (Kuantitatif Lembar Pemeriksaan Catatan Medis) */
const KLPCM = {
  Umum: ["Identitas pasien","Anamnesis","Pemeriksaan fisik","Diagnosis ICD-10","Tindakan ICD-9 CM","Terapi","Informed consent","Resume medis","Nama & TTD DPJP","Autentikasi tanggal/jam"],
  Kebidanan: ["Partograf","Catatan nifas","Informed consent SC"],
  Perinatal: ["Skor APGAR","Identitas bayi (gelang ibu–bayi)","Berat & panjang lahir","Catatan resusitasi"],
  "Kelainan Kongenital": ["Kode ICD-10 bab Q (Q00–Q99)","Deskripsi kelainan","Edukasi keluarga","Rujukan lanjutan"]
};

const POLI = ["Poli Umum","Poli KIA","Poli Obgyn","Poli Penyakit Dalam","Poli Anak","Poli Urologi","Poli Bedah","Perinatologi (Rawat Inap)","Ruang Bersalin (Rawat Inap)","Bangsal Umum (Rawat Inap)"];

/* Kecamatan + titik tengah perkiraan (Kota Yogyakarta, sesuai peta di desain) */
const KECAMATAN = [
  { nama:"Tegalrejo",    lat:-7.7815, lng:110.3545 },
  { nama:"Jetis",        lat:-7.7775, lng:110.3660 },
  { nama:"Gondokusuman", lat:-7.7835, lng:110.3855 },
  { nama:"Danurejan",    lat:-7.7890, lng:110.3725 },
  { nama:"Gedongtengen", lat:-7.7910, lng:110.3600 },
  { nama:"Ngampilan",    lat:-7.7980, lng:110.3555 },
  { nama:"Wirobrajan",   lat:-7.8010, lng:110.3465 },
  { nama:"Gondomanan",   lat:-7.8010, lng:110.3700 },
  { nama:"Pakualaman",   lat:-7.7990, lng:110.3780 },
  { nama:"Kraton",       lat:-7.8100, lng:110.3640 },
  { nama:"Mantrijeron",  lat:-7.8180, lng:110.3580 },
  { nama:"Mergangsan",   lat:-7.8110, lng:110.3760 },
  { nama:"Umbulharjo",   lat:-7.8150, lng:110.3920 },
  { nama:"Kotagede",     lat:-7.8260, lng:110.3980 }
];

/* Jumlah pasien per kecamatan untuk tiap kategori peta */
const SEBARAN = {
  semua: { Tegalrejo:62, Jetis:48, Gondokusuman:55, Danurejan:31, Gedongtengen:70, Ngampilan:29, Wirobrajan:38, Gondomanan:66, Pakualaman:18, Kraton:41, Mantrijeron:35, Mergangsan:44, Umbulharjo:58, Kotagede:22 },
  keb:   { Tegalrejo:14, Jetis:9,  Gondokusuman:11, Danurejan:6, Gedongtengen:21, Ngampilan:7, Wirobrajan:8, Gondomanan:18, Pakualaman:3, Kraton:10, Mantrijeron:7, Mergangsan:9, Umbulharjo:12, Kotagede:4 },
  isk:   { Tegalrejo:9,  Jetis:7,  Gondokusuman:6, Danurejan:3, Gedongtengen:16, Ngampilan:4, Wirobrajan:3, Gondomanan:14, Pakualaman:2, Kraton:3, Mantrijeron:2, Mergangsan:3, Umbulharjo:4, Kotagede:1 },
  dbd:   { Tegalrejo:6,  Jetis:4,  Gondokusuman:8, Danurejan:2, Gedongtengen:5, Ngampilan:3, Wirobrajan:7, Gondomanan:4, Pakualaman:1, Kraton:3, Mantrijeron:9, Mergangsan:6, Umbulharjo:11, Kotagede:5 }
};

/* Pasien & kunjungan (mengikuti desain RME) */
const PATIENTS = [
  { rm:"216128", nama:"Rita Saputri", umur:"21 th", umurPanjang:"21 Tahun 2 Bulan 5 Hari", jk:"Perempuan", poli:"Poli Umum", kasus:"Umum", layanan:"Rawat jalan",
    tgl:"2026-10-30", jam:"08:40", idKunj:"KJG-2026-02531", dokter:"dr. Andi Pratama", bayar:"BPJS", kec:"Gedongtengen", kunjungan:"Lama",
    anamnesis:"Demam 2 hari, nyeri tenggorokan, batuk ringan. Tidak sesak.",
    fisik:{ "Suhu":"38,1°C","Tekanan Darah":"110/70","Nadi":"92/menit","Berat Badan":"52 kg","Kesadaran":"Compos mentis","Tinggi Badan":"158 cm" },
    icd10:[["Acute pharyngitis, unspecified","J02.9"]], icd9:[], terapi:[["Paracetamol","500 mg, 3x1"],["Amoksisilin","500 mg, 3x1"]],
    missing:["Tindakan ICD-9 CM","Informed consent","Resume medis","Nama & TTD DPJP"], kembaliJam:30 },
  { rm:"216123", nama:"By.Ny. Supri Sari", umur:"28 hr", umurPanjang:"0 Tahun 0 Bulan 28 Hari", jk:"Perempuan", poli:"Poli KIA", kasus:"Perinatal", layanan:"Rawat jalan",
    tgl:"2026-10-30", jam:"09:10", idKunj:"KJG-2026-02533", dokter:"dr. Deandra Cesa, Sp.A", bayar:"BPJS", kec:"Gondomanan", kunjungan:"Lama",
    anamnesis:"Kontrol bayi usia 28 hari, riwayat BBLR 2.300 g, minum ASI kuat.",
    fisik:{ "Suhu":"36,7°C","Lingkar Kepala":"34 cm","Nadi":"138/menit","Berat Badan":"3.050 gr","Kesadaran":"Aktif","Panjang Badan":"49 cm" },
    icd10:[["Other low birth weight","P07.1"]], icd9:[], terapi:[["Vitamin K (riwayat)","–"]],
    missing:["Tindakan ICD-9 CM","Resume medis","Skor APGAR","Catatan resusitasi"], kembaliJam:52 },
  { rm:"216124", nama:"Rina Handayani", umur:"26 th", umurPanjang:"26 Tahun 7 Bulan 1 Hari", jk:"Perempuan", poli:"Poli Penyakit Dalam", kasus:"Umum", layanan:"Rawat jalan",
    tgl:"2026-10-30", jam:"10:05", idKunj:"KJG-2026-02536", dokter:"dr. Wahyu Hidayat, Sp.PD", bayar:"Umum", kec:"Tegalrejo", kunjungan:"Baru",
    anamnesis:"Nyeri ulu hati 1 minggu, mual, makan tidak teratur.",
    fisik:{ "Suhu":"36,6°C","Tekanan Darah":"120/80","Nadi":"84/menit","Berat Badan":"55 kg","Kesadaran":"Compos mentis","Tinggi Badan":"160 cm" },
    icd10:[["Dyspepsia","K30"]], icd9:[], terapi:[["Omeprazole","20 mg, 1x1"],["Antasida","3x1 C"]],
    missing:["Tindakan ICD-9 CM","Informed consent","Resume medis"], kembaliJam:20 },
  { rm:"216125", nama:"Gibran Putra Prabowo", umur:"0 th", umurPanjang:"0 Tahun 9 Bulan 0 Hari", jk:"Laki-laki", poli:"Poli KIA", kasus:"Umum", layanan:"Rawat jalan",
    tgl:"2026-10-30", jam:"10:00", idKunj:"KJG-2026-025879", dokter:"dr. Deandra Cesa, Sp.A", bayar:"Umum", kec:"Jetis", kunjungan:"Lama",
    anamnesis:"An. laki-laki usia 9 bulan dibawa ibunya untuk imunisasi rutin MR dosis 1. Saat ini anak dalam keadaan sehat. Tidak demam, tidak batuk/pilek, tidak diare, tidak ada ruam. Makan dan minum baik, mendapat ASI dan MPASI sesuai usia. BAB dan BAK normal.",
    fisik:{ "Suhu":"36,8°C","Lingkar Kepala":"34 cm","Nadi":"140/menit","Berat Badan":"3100 gr","Kesadaran":"Aktif, tangis kuat","Tinggi Badan":"49 cm" },
    icd10:[["Need for immunization against measles and rubella","Z27.8"]], icd9:[["Imunisasi Rubella","99.47"],["Imunisasi Campak","99.45"]], terapi:[["Vaksin MR","0,5 mL subkutan"]],
    missing:[], kembaliJam:6 },
  { rm:"198342", nama:"Ayu Permata", umur:"27 th", umurPanjang:"27 Tahun 3 Bulan 24 Hari", jk:"Perempuan", poli:"Poli Obgyn", kasus:"Kebidanan", layanan:"Rawat jalan",
    tgl:"2026-10-30", jam:"09:50", idKunj:"KJG-2026-02547", dokter:"dr. Ratna Dewi, Sp.OG", bayar:"BPJS", kec:"Gedongtengen", kunjungan:"Baru",
    anamnesis:"Kontrol rutin kehamilan pertama, tidak ada keluhan.",
    fisik:{ "Suhu":"36,8°C","Tekanan Darah":"118/76","Nadi":"84/menit","Berat Badan":"65 kg","Kesadaran":"Alerts/Sadar baik","Tinggi Badan":"163 cm" },
    icd10:[["Supervision of normal first pregnancy","Z34.0"]], icd9:[["Diagnostic ultrasound of gravid uterus","88.78"]], terapi:[["Asam Folat","500 mg, 3x1"]],
    missing:[], kembaliJam:4 },
  { rm:"123866", nama:"Tri Lestari", umur:"49 th", umurPanjang:"49 Tahun 1 Bulan 10 Hari", jk:"Perempuan", poli:"Poli Umum", kasus:"Umum", layanan:"Rawat jalan",
    tgl:"2026-11-01", jam:"08:15", idKunj:"KJG-2026-02581", dokter:"dr. Andi Pratama", bayar:"BPJS", kec:"Umbulharjo", kunjungan:"Lama",
    anamnesis:"Kontrol hipertensi, pusing kadang-kadang, obat rutin diminum.",
    fisik:{ "Suhu":"36,5°C","Tekanan Darah":"150/90","Nadi":"80/menit","Berat Badan":"68 kg","Kesadaran":"Compos mentis","Tinggi Badan":"155 cm" },
    icd10:[["Essential (primary) hypertension","I10"]], icd9:[], terapi:[["Amlodipin","10 mg, 1x1"]],
    missing:[], kembaliJam:10 },
  { rm:"216129", nama:"Joko Budi", umur:"42 th", umurPanjang:"42 Tahun 5 Bulan 24 Hari", jk:"Laki-laki", poli:"Poli Urologi", kasus:"Umum", layanan:"Rawat jalan",
    tgl:"2026-11-02", jam:"09:50", idKunj:"KJG-2026-02567", dokter:"dr. Wati Maryati, Sp.U", bayar:"BPJS", kec:"Gondomanan", kunjungan:"Baru",
    anamnesis:"Nyeri pinggang kanan sejak 3 hari, hilang timbul (kolik), menjalar ke perut bawah dan lipat paha kanan. Mual (+), hematuria (+), anyang-anyangan (+), demam (-), muntah (-). Kurang minum air putih (+). Riwayat keluhan serupa (-), HT (-), DM (-).",
    fisik:{ "Suhu":"36,8°C","Tekanan Darah":"130/85","Nadi":"92/menit","Berat Badan":"72 kg","Kesadaran":"Compos mentis","Tinggi Badan":"168 cm" },
    icd10:[["Calculus of kidney","N20.0"]], icd9:[["Diagnostic ultrasound of urinary system","88.75"]], terapi:[["Natrium Diklofenak","50 mg, 2x1"],["Tamsulosin","0,4 mg, 1x1 (malam)"],["Omeprazole","20 mg, 1x1"]],
    missing:[], kembaliJam:12 },
  { rm:"215760", nama:"Rina Kusuma", umur:"27 th", umurPanjang:"27 Tahun 9 Bulan 2 Hari", jk:"Perempuan", poli:"Ruang Bersalin (Rawat Inap)", kasus:"Kebidanan", layanan:"Rawat inap",
    tgl:"2026-12-12", jam:"02:30", idKunj:"KJG-2026-02720", dokter:"dr. Ratna Dewi, Sp.OG", bayar:"BPJS", kec:"Tegalrejo", kunjungan:"Lama",
    anamnesis:"G2P1A0 hamil 39 minggu, kenceng-kenceng teratur sejak 6 jam, keluar lendir darah.",
    fisik:{ "Suhu":"36,9°C","Tekanan Darah":"120/80","Nadi":"88/menit","Berat Badan":"70 kg","Kesadaran":"Compos mentis","DJJ":"142/menit" },
    icd10:[["Single spontaneous delivery","O80"]], icd9:[["Other manually assisted delivery","73.59"]], terapi:[["Oksitosin","10 IU IM"],["Asam Mefenamat","500 mg, 3x1"]],
    missing:["Partograf","Nama & TTD DPJP","Resume medis","Catatan nifas"], kembaliJam:60 },
  { rm:"216126", nama:"Tiara Ningsih", umur:"26 th", umurPanjang:"26 Tahun 0 Bulan 12 Hari", jk:"Perempuan", poli:"Poli KIA", kasus:"Kebidanan", layanan:"Rawat jalan",
    tgl:"2026-12-15", jam:"10:20", idKunj:"KJG-2026-02751", dokter:"Bidan Sri Wahyuni, S.Tr.Keb", bayar:"BPJS", kec:"Kraton", kunjungan:"Lama",
    anamnesis:"ANC trimester II, usia kehamilan 22 minggu, tidak ada keluhan.",
    fisik:{ "Suhu":"36,6°C","Tekanan Darah":"110/70","Nadi":"82/menit","Berat Badan":"58 kg","Kesadaran":"Compos mentis","TFU":"21 cm" },
    icd10:[["Supervision of other normal pregnancy","Z34.8"]], icd9:[], terapi:[["Tablet Fe","60 mg, 1x1"]],
    missing:[], kembaliJam:8 },
  { rm:"216127", nama:"By.Ny. Nur Lestari", umur:"8 hr", umurPanjang:"0 Tahun 0 Bulan 8 Hari", jk:"Laki-laki", poli:"Poli KIA", kasus:"Kelainan Kongenital", layanan:"Rawat jalan",
    tgl:"2026-12-20", jam:"09:00", idKunj:"KJG-2026-02788", dokter:"dr. Deandra Cesa, Sp.A", bayar:"BPJS", kec:"Mergangsan", kunjungan:"Baru",
    anamnesis:"Kontrol bayi 8 hari, terdengar bising jantung saat pemeriksaan neonatus, minum kuat.",
    fisik:{ "Suhu":"36,7°C","Lingkar Kepala":"33 cm","Nadi":"148/menit","Berat Badan":"2.900 gr","Kesadaran":"Aktif","Panjang Badan":"48 cm" },
    icd10:[["Ventricular septal defect","Q21.0"]], icd9:[["Diagnostic ultrasound of heart","88.72"]], terapi:[],
    missing:[], kembaliJam:14 }
];

/* 10 besar penyakit tingkat RS (data simulasi) */
const TOP_PENYAKIT = [
  ["Infeksi saluran pernapasan akut (J06.9)",48],["Hipertensi esensial (I10)",41],["Diabetes melitus tipe 2 (E11)",33],
  ["Dispepsia (K30)",30],["Infeksi saluran kemih (N39.0)",27],["Gastroenteritis (A09)",24],["Demam berdarah (A91)",20],
  ["Faringitis akut (J02.9)",18],["Batu ginjal (N20.0)",12],["BBLR (P07.1)",9]
];

/* Rekap audit per unit */
const AUDIT_UNIT = [
  { unit:"Ruang Bersalin", pulang:188, diaudit:61, lengkap:58, item:"Partograf", tgl:"2026-11-27" },
  { unit:"Perinatologi/NICU", pulang:159, diaudit:52, lengkap:71, item:"Skor APGAR", tgl:"2026-11-26" },
  { unit:"Nifas", pulang:100, diaudit:30, lengkap:69, item:"Resume medis", tgl:"2026-11-25" },
  { unit:"Bedah", pulang:222, diaudit:74, lengkap:82, item:"Laporan operasi", tgl:"2026-11-26" },
  { unit:"Anak", pulang:131, diaudit:40, lengkap:84, item:"Assessment awal", tgl:"2026-11-24" },
  { unit:"Penyakit Dalam", pulang:322, diaudit:105, lengkap:86, item:"Nama & TTD DPJP", tgl:"2026-11-27" },
  { unit:"Rawat Jalan", pulang:480, diaudit:50, lengkap:90, item:"Resume medis", tgl:"2026-11-27" }
];

/* Mutu & akreditasi */
const KASUS_TIDAK_LENGKAP = [["Kelainan Kongenital",41,true],["Kebidanan",34,true],["Perinatal",29,true],["Bedah",18],["Anak",16],["Penyakit Dalam",14],["Saraf",10]];
const TREN = { bulan:["Mei","Jun","Jul","Agu","Sep","Okt"], semua:[68.1,70.4,71.2,74.0,76.3,78.2], obs:[55.0,57.3,58.6,61.9,63.4,66.0] };
const KOMPONEN_KOSONG = {
  keb:[["Partograf",38],["Nama & TTD DPJP",31],["Resume medis",27],["Informed consent SC",22],["Assessment awal",15],["Catatan nifas",12]],
  per:[["Skor APGAR",19],["Identitas bayi",17],["Berat & panjang lahir",11],["Nama & TTD DPJP",10],["Resume medis",9],["Catatan resusitasi",7]],
  kon:[["Kode ICD-10 bab Q",9],["Deskripsi kelainan",7],["Hasil penunjang",6],["Edukasi keluarga",5],["Nama & TTD DPJP",4],["Rujukan lanjutan",3]]
};
const IKP = [["KTC",11,"Kondisi berpotensi cedera"],["KNC",7,"Nyaris cedera, belum sampai ke pasien"],["KPC",5,"Kejadian potensial cedera"],["KTD",3,"Mengakibatkan cedera pada pasien"],["Sentinel",0,"Kematian/cedera berat tak terduga"]];
const RISKS = [
  { kode:"R-01", risiko:"Partograf tidak terisi → partus lama terlambat dideteksi", unit:"Ruang Bersalin", k:4, d:5, kendali:"Partograf elektronik wajib sebelum serah terima shift", pj:"Kepala Ruang VK" },
  { kode:"R-02", risiko:"Identitas bayi tidak lengkap → salah identifikasi", unit:"Perinatologi", k:3, d:5, kendali:"Gelang identitas ibu–bayi, verifikasi 2 identitas", pj:"Kepala Ruang Perinatologi" },
  { kode:"R-03", risiko:"Informed consent SC tidak ditandatangani", unit:"Ruang Bersalin", k:3, d:4, kendali:"Ceklis pra-operasi terkunci di sistem", pj:"DPJP Obgyn" },
  { kode:"R-04", risiko:"Kode bab Q tidak dicatat → data surveilans kongenital hilang", unit:"Rekam Medis", k:4, d:3, kendali:"Validasi koding mingguan oleh koder", pj:"Koordinator Koding" },
  { kode:"R-05", risiko:"Instruksi obat lisan tanpa read-back", unit:"Semua unit", k:2, d:4, kendali:"Formulir TBaK (tulis, baca kembali, konfirmasi)", pj:"Komite Keperawatan" },
  { kode:"R-06", risiko:"Resume medis >24 jam → klaim BPJS tertunda", unit:"Semua unit", k:4, d:2, kendali:"Notifikasi otomatis ke DPJP H+1", pj:"Kepala Instalasi RM" }
];

/* SKM – Surat Keterangan Medis */
const SKM_JENIS = {
  "Surat Keterangan Sehat":       { kode:"SKS", butuh:"Hasil pemeriksaan fisik" },
  "Surat Keterangan Sakit":       { kode:"SKT", butuh:"Diagnosis & lama istirahat" },
  "Surat Keterangan Lahir":       { kode:"SKL", butuh:"Partograf, identitas bayi, berat & panjang lahir" },
  "Surat Keterangan Kematian":    { kode:"SKK", butuh:"Sebab kematian (ICD-10)" },
  "Resume Medis untuk Asuransi":  { kode:"RMA", butuh:"Resume medis lengkap" },
  "Surat Keterangan Rujukan":     { kode:"SKR", butuh:"Diagnosis & alasan rujukan" }
};
const SKM_STATUS = ["Diajukan","Diverifikasi","Ditandatangani","Diserahkan"];
const SKM_LIST = [
  { no:"SKS/001/RM/XI/2026", tgl:"2026-11-03", rm:"216124", jenis:"Surat Keterangan Sehat", keperluan:"Melamar pekerjaan", istirahat:0, status:"Diserahkan", pemohon:"Pasien sendiri" },
  { no:"SKT/002/RM/XI/2026", tgl:"2026-11-04", rm:"216128", jenis:"Surat Keterangan Sakit", keperluan:"Izin kuliah", istirahat:3, status:"Ditandatangani", pemohon:"Pasien sendiri" },
  { no:"SKL/003/RM/XII/2026", tgl:"2026-12-13", rm:"215760", jenis:"Surat Keterangan Lahir", keperluan:"Pengurusan akta kelahiran", istirahat:0, status:"Diajukan", pemohon:"Suami pasien" },
  { no:"RMA/004/RM/XI/2026", tgl:"2026-11-05", rm:"216129", jenis:"Resume Medis untuk Asuransi", keperluan:"Klaim asuransi swasta", istirahat:0, status:"Diverifikasi", pemohon:"Pasien sendiri" },
  { no:"SKR/005/RM/XII/2026", tgl:"2026-12-21", rm:"216127", jenis:"Surat Keterangan Rujukan", keperluan:"Rujukan ke RS jantung anak", istirahat:0, status:"Diajukan", pemohon:"Ibu pasien" }
];
const RS_NAMA = "RSUD MEDILINK";
const RS_ALAMAT = "Jl. Kesehatan No. 1, Kota Yogyakarta · Telp. (0274) 000000";
