import type { Program, Testimonial, FAQItem, Stat, MethodStep } from "@/types";

// ─── Stats ───────────────────────────────────────────────────────────────────
export const stats: Stat[] = [
  { label: "Siswa Aktif", value: "150+", icon: "👦", description: "Anak belajar bersama kami" },
  { label: "Tahun Pengalaman", value: "10+", icon: "🏆", description: "Mendidik generasi membaca" },
  { label: "Tingkat Keberhasilan", value: "95%", icon: "✨", description: "Siswa berhasil membaca" },
  { label: "Tenaga Pengajar", value: "8", icon: "👩‍🏫", description: "Guru berpengalaman" },
];

// ─── Programs ────────────────────────────────────────────────────────────────
export const programs: Program[] = [
  {
    id: "pra-membaca",
    title: "Pra Membaca",
    level: "Level 0",
    description: "Fondasi awal sebelum membaca. Anak dikenalkan huruf, angka, dan motorik halus melalui aktivitas menyenangkan.",
    targets: ["Mengenal 26 huruf alfabet", "Koordinasi tangan dan mata", "Motorik halus dasar", "Persiapan menulis"],
    duration: "1–2 bulan",
    ageRange: "3–4 tahun",
    icon: "🌱",
    color: "text-violet-600",
    bgColor: "bg-violet-50",
  },
  {
    id: "level-1",
    title: "Membaca Level 1",
    level: "Level 1",
    description: "Tahap pengenalan suku kata. Anak belajar menggabungkan huruf menjadi suku kata dengan metode fonik.",
    targets: ["Membaca suku kata KV", "Mengenal bunyi huruf", "Menggabungkan huruf vokal", "Membaca 50+ suku kata"],
    duration: "2–3 bulan",
    ageRange: "4–5 tahun",
    icon: "📚",
    color: "text-fuchsia-600",
    bgColor: "bg-fuchsia-50",
  },
  {
    id: "level-2",
    title: "Membaca Level 2",
    level: "Level 2",
    description: "Membaca kata utuh. Siswa mulai merangkai suku kata menjadi kata sederhana yang bermakna.",
    targets: ["Membaca kata 2 suku kata", "Mengenal 100+ kosakata", "Memahami arti kata", "Membaca dengan lancar"],
    duration: "2–3 bulan",
    ageRange: "4–6 tahun",
    icon: "🔤",
    color: "text-purple-700",
    bgColor: "bg-purple-50",
  },
  {
    id: "level-3",
    title: "Membaca Level 3",
    level: "Level 3",
    description: "Membaca kalimat sederhana. Anak mampu membaca dan memahami kalimat pendek dengan intonasi tepat.",
    targets: ["Membaca kalimat 3–5 kata", "Memahami makna kalimat", "Membaca dengan intonasi", "Menjawab pertanyaan"],
    duration: "2–3 bulan",
    ageRange: "5–6 tahun",
    icon: "📖",
    color: "text-orange-600",
    bgColor: "bg-orange-50",
  },
  {
    id: "lanjutan",
    title: "Membaca Lanjutan",
    level: "Level 4",
    description: "Membaca cerita lengkap. Siswa dapat membaca paragraf dan cerita pendek dengan pemahaman yang baik.",
    targets: ["Membaca cerita pendek", "Memahami isi bacaan", "Menceritakan kembali", "Membaca mandiri"],
    duration: "3–4 bulan",
    ageRange: "5–7 tahun",
    icon: "🦋",
    color: "text-rose-600",
    bgColor: "bg-rose-50",
  },
];

// ─── Method Steps ─────────────────────────────────────────────────────────────
export const methodSteps: MethodStep[] = [
  {
    step: 1,
    title: "Senam Otak",
    description: "Aktivitas fisik ringan untuk merangsang konsentrasi dan kesiapan otak, seperti gerakan menyilang atau menggambar angka delapan tidur.",
    icon: "🧠",
    color: "bg-indigo-500",
  },
  {
    step: 2,
    title: "Remidi (Evaluasi / Mengulang)",
    description: "Mengevaluasi atau mengulang materi pelajaran yang diberikan pada pertemuan sebelumnya untuk memastikan pemahaman anak benar-benar kuat.",
    icon: "🔄",
    color: "bg-amber-500",
  },
  {
    step: 3,
    title: "Membaca Modul",
    description: "Sesi utama di mana anak membaca modul atau buku pelajaran AHE yang disesuaikan dengan tingkat kemampuan mereka.",
    icon: "📚",
    color: "bg-violet-500",
  },
  {
    step: 4,
    title: "Pengayaan",
    description: "Memberikan latihan tambahan atau materi baru untuk memperluas kosakata dan kemampuan membaca anak.",
    icon: "✨",
    color: "bg-fuchsia-500",
  },
  {
    step: 5,
    title: "Menulis",
    description: "Melatih motorik halus dan pengenalan kata dengan cara menuliskan kembali huruf atau kata yang telah dipelajari.",
    icon: "📝",
    color: "bg-sky-500",
  },
  {
    step: 6,
    title: "Permainan",
    description: "Ditutup dengan games edukatif interaktif agar proses belajar tetap menyenangkan, menghilangkan kebosanan, dan memotivasi anak untuk terus belajar.",
    icon: "🎮",
    color: "bg-emerald-500",
  },
];

// ─── Testimonials ─────────────────────────────────────────────────────────────
export const testimonials: Testimonial[] = [
  {
    id: "1",
    parentName: "Ibu Sari Dewi",
    childName: "Bintang (5 tahun)",
    childAge: "5 tahun",
    review: "Luar biasa! Dalam 3 bulan, Bintang sudah bisa membaca buku cerita sendiri. Metode AHE sangat menyenangkan, anak tidak merasa terpaksa belajar sama sekali.",
    rating: 5,
    avatar: "SD",
    program: "Membaca Level 2",
  },
  {
    id: "2",
    parentName: "Bapak Ahmad Fauzi",
    childName: "Zahra (4 tahun)",
    childAge: "4 tahun",
    review: "Zahra dulunya susah sekali diajak belajar, tapi sejak ikut AHE dia jadi semangat. Guru-gurunya sabar dan kreatif. Sangat recommended untuk orang tua!",
    rating: 5,
    avatar: "AF",
    program: "Membaca Level 1",
  },
  {
    id: "3",
    parentName: "Ibu Rina Pratiwi",
    childName: "Arjuna (6 tahun)",
    childAge: "6 tahun",
    review: "Arjuna masuk AHE belum bisa baca sama sekali. Sekarang sudah Level 3 dan bisa baca kalimat panjang! Progress reportnya juga membantu saya pantau perkembangan.",
    rating: 5,
    avatar: "RP",
    program: "Membaca Level 3",
  },
  {
    id: "4",
    parentName: "Ibu Marlina",
    childName: "Dika (5 tahun)",
    childAge: "5 tahun",
    review: "Biaya sangat terjangkau tapi kualitasnya tidak kalah dengan lembaga besar. Dika senang karena belajarnya sambil bermain. Terima kasih AHE Karangjoang!",
    rating: 5,
    avatar: "ML",
    program: "Membaca Level 1",
  },
  {
    id: "5",
    parentName: "Bapak Hendra Wijaya",
    childName: "Kirana (4 tahun)",
    childAge: "4 tahun",
    review: "Kirana baru masuk Pra Membaca tapi sudah hafal semua huruf hanya dalam 6 minggu. Metode visual dan lagu-lagunya sangat efektif untuk anak usia dini.",
    rating: 5,
    avatar: "HW",
    program: "Pra Membaca",
  },
  {
    id: "6",
    parentName: "Ibu Dewi Susanti",
    childName: "Raffa (6 tahun)",
    childAge: "6 tahun",
    review: "Raffa sekarang sudah bisa membaca cerita sendiri sebelum tidur! Ini mimpi saya sebagai orang tua. AHE benar-benar mengubah kehidupan kami.",
    rating: 5,
    avatar: "DS",
    program: "Membaca Lanjutan",
  },
];

// ─── FAQ ─────────────────────────────────────────────────────────────────────
export const faqs: FAQItem[] = [
  {
    id: "1",
    question: "Berapa usia minimal untuk mendaftar di AHE Karangjoang?",
    answer: "Usia minimal adalah 3 tahun untuk program Pra Membaca. Untuk program Level 1 ke atas, usia minimal 4 tahun. Kami menyesuaikan kurikulum dengan tahap perkembangan setiap anak.",
  },
  {
    id: "2",
    question: "Berapa lama program belajar di AHE?",
    answer: "Setiap level membutuhkan waktu 1–4 bulan tergantung kemampuan anak. Rata-rata anak dapat menyelesaikan seluruh program (dari Pra Membaca hingga Lanjutan) dalam 12–18 bulan. Namun kami tidak terburu-buru — setiap anak punya kecepatan belajarnya sendiri.",
  },
  {
    id: "3",
    question: "Berapa biaya program di AHE Karangjoang?",
    answer: "Biaya bervariasi per program dan sangat terjangkau. Silakan hubungi kami via WhatsApp untuk informasi biaya terkini. Kami juga menyediakan opsi cicilan dan subsidi untuk keluarga yang membutuhkan.",
  },
  {
    id: "4",
    question: "Apakah tersedia kelas trial/percobaan?",
    answer: "Ya! Kami menyediakan 1 kelas trial GRATIS untuk setiap pendaftar baru. Kelas trial berlangsung 60 menit dan mencakup sesi pengenalan metode AHE, asesmen awal kemampuan anak, serta konsultasi dengan guru.",
  },
  {
    id: "5",
    question: "Berapa banyak siswa dalam satu kelas?",
    answer: "Maksimal 2 siswa per guru (sistem semi-private) untuk memastikan setiap anak mendapat perhatian penuh dari guru. Rasio guru-siswa yang sangat kecil (maksimal 2 anak) adalah kunci keberhasilan metode fonik AHE.",
  },
  {
    id: "6",
    question: "Apakah ada laporan perkembangan untuk orang tua?",
    answer: "Ya! Kami menyediakan laporan perkembangan mingguan via WhatsApp, laporan bulanan tertulis, dan akses dashboard digital untuk memantau progress anak secara real-time.",
  },
];
