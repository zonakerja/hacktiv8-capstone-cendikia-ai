# 🎓 Cendekia AI — Education Chatbot dengan RAG

> **Sahabat Belajar Cerdas** — chatbot edukasi berbasis **Google Gemini AI** dengan sistem **RAG (Retrieval-Augmented Generation)**, dibangun untuk tugas *Pembuatan Proyek AI Chatbot* Hacktiv8.

![NestJS](https://img.shields.io/badge/NestJS-10-E0234E?logo=nestjs&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16%20%2B%20pgvector-4169E1?logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-7-DC382D?logo=redis&logoColor=white)
![Gemini](https://img.shields.io/badge/Google%20Gemini-2.5%20Flash-4285F4?logo=google&logoColor=white)

📄 **[Dokumentasi lengkap aplikasi (dengan screenshot UI)](docs/Dokumentasi-Aplikasi-Cendekia-AI.docx)** · 🛠️ **[Panduan setup lengkap (database, Docker, dll.)](SETUP.md)**

---

## ✨ Fitur Utama

| Fitur | Deskripsi |
|---|---|
| 🔐 **Autentikasi (Better Auth)** | Login email + password dengan session cookie. Semua data (percakapan, dokumen, learning manager) ter-scoping per user |
| 🔑 **Gemini API Key per User** | Setelah login, halaman perantara meminta API key (boleh di-skip). Key tersimpan per akun; fallback ke key global di `.env` |
| 🤖 **Tutor AI "Cendekia"** | Persona tutor yang sabar & menyenangkan, ditenagai **Gemini 2.5 Flash** — chat murni tanpa campuran dokumen. Mendukung **lampiran multimodal** (gambar/PDF/teks, maks 3 file @ 4 MB) — foto soal langsung bisa dibahas |
| 🎓 **Batasan Edukasi (System Instruction)** | Chatbot & Notebook **hanya melayani topik pembelajaran** — konsultasi percintaan, hukum pribadi, curhat, atau olok-olok ditolak sopan dengan kalimat baku; namun topik apa pun yang masih menyangkut pendidikan tetap dijawab |
| 🌗 **Dark Mode** | Toggle tema terang/gelap dari sidebar, mengikuti preferensi sistem saat pertama kali & tersimpan di perangkat |
| ↔️ **Sidebar Collapsible** | Sidebar bisa diciutkan ke mode ikon-saja untuk ruang layar lebih luas; pilihan tersimpan |
| 🔔 **Pusat Notifikasi Pengingat** | Lonceng notifikasi mengumpulkan deadline tugas/praktikum/ujian (≤ 7 hari & yang terlambat) plus jadwal kuliah & aktivitas hari ini, dengan badge jumlah belum dibaca |
| 🗑️ **Modal Konfirmasi Hapus** | Semua aksi hapus (percakapan chat & Notebook, sumber RAG, mata kuliah, aktivitas, tugas, kehadiran, materi, jenjang pendidikan) menampilkan modal konfirmasi yang jelas sebelum benar-benar menghapus data |
| 📓 **Notebook RAG (ala NotebookLM)** | Halaman terpisah dari chat: unggah sumber (.pdf / .txt / .md) → chunking → embedding **gemini-embedding-001** → **PostgreSQL + pgvector**. Chat notebook menjawab **hanya dari sumber** lengkap dengan kutipan & skor kemiripan |
| ⚡ **Streaming SSE** | Jawaban mengalir kata-per-kata secara real-time seperti ChatGPT |
| 🎨 **Parameter Kreatif** | **Gaya bahasa** (santai/formal) dan **jenjang pendidikan** (SD/SMP/SMA/Kuliah/Umum) — system prompt beradaptasi otomatis |
| 🧠 **Memory Percakapan** | Riwayat multi-percakapan tersimpan permanen di PostgreSQL |
| 🚀 **Redis Cache** | Cache riwayat chat & metadata RAG untuk respons lebih cepat |
| 🛡️ **Rate Limiting** | Pembatasan 20 request/menit per IP berbasis Redis |
| 📝 **Markdown Penuh** | Jawaban mendukung heading, tabel, daftar, dan blok kode |
| 🎯 **Mode Kuis** | Minta Cendekia membuat soal pilihan ganda + kunci jawaban & pembahasan |
| 🎓 **Learning Manager** | Modul manajemen belajar lengkap — lihat bagian di bawah |

### 🎓 Learning Manager

| Fitur | Deskripsi |
|---|---|
| 👤 **Profil & Multi-Jenjang** | Halaman profil tersendiri (`/profile`, diakses dari sidebar): data diri + kelola banyak **jenjang pendidikan** (SMA → kuliah, bahkan 2 kampus sekaligus). Selector jenjang memfilter jadwal, matkul, aktivitas, dan IPK per jenjang |
| 📊 **Dashboard + Kalender** | Ringkasan IPK, tugas pending, kehadiran, agenda hari ini (kuliah + aktivitas), plus kalender bulanan dengan penanda deadline & badge urgensi (Terlambat / Hari ini / Besok / H-x) |
| 📅 **Jadwal Kuliah & Non-Akademik** | CRUD mata kuliah (SKS maks 24, dosen, ruang, warna) dengan sesi mingguan kuliah/praktikum + **aktivitas non-akademik** (organisasi, olahraga, kerja, les, ibadah, komunitas) dalam satu grid mingguan. **Validasi anti-bentrok**: jadwal yang beririsan dengan matkul/aktivitas lain otomatis ditolak |
| ✅ **Pengingat Tugas, Praktikum & Ujian** | Kelola tugas/praktikum/kuis/proyek/ujian dengan deadline, status, dan nilai |
| 🕐 **Kehadiran** | Catat hadir/izin/sakit/alpa per pertemuan — terhubung otomatis ke komponen nilai |
| 📚 **Materi Terfolder + AI** | Kartu folder terisolasi per mata kuliah, plus **Catatan Umum** dan **folder custom** (mis. Beasiswa, TOEFL). Ketik manual atau **upload dokumen** .pdf/.txt/.md, lalu perkaya dengan AI: **Ringkas**, **Buat Kuis**, **Flashcard**. Jawaban dari **Chat maupun Notebook** bisa disimpan ke Materi lewat tombol **Simpan ke Materi** |
| 📈 **IPK Tracker** | Komponen penilaian per matkul (bobot %) — nilai manual atau **otomatis** dari kehadiran / tugas / praktikum / ujian → nilai akhir, huruf mutu, dan IPK tertimbang SKS. **Skala nilai bisa diatur sendiri** (rentang angka, huruf, dan bobot 0–4) |

## 🔐 Akun Demo Default

Akun ini dibuat otomatis saat backend pertama kali dijalankan (kredensial juga tertera di halaman login):

| Email | Password |
|---|---|
| `demo@cendekia.ai` | `cendekia123` |

## 🖼️ Screenshot

> _Tambahkan screenshot UI di sini setelah aplikasi berjalan._

| Halaman Utama | Percakapan + Sumber RAG |
|---|---|
| ![Empty state](docs/screenshot-home.png) | ![Chat](docs/screenshot-chat.png) |

## 🏗️ Arsitektur

```
┌─────────────────┐         ┌──────────────────────────────────────────┐
│  React + Vite   │  HTTP/  │              NestJS API                  │
│  TailwindCSS    │──SSE───▶│  ┌────────┐ ┌──────────┐ ┌────────────┐  │
│  (frontend)     │         │  │  Chat  │ │Documents │ │Conversation│  │
└─────────────────┘         │  │ Module │ │ (RAG)    │ │   Module   │  │
                            │  └───┬────┘ └────┬─────┘ └─────┬──────┘  │
                            └──────┼───────────┼─────────────┼─────────┘
                                   │           │             │
                     ┌─────────────┼───────────┼─────────────┘
                     ▼             ▼           ▼
              ┌────────────┐ ┌──────────┐ ┌─────────────────────┐
              │   Redis    │ │  Gemini  │ │ PostgreSQL+pgvector │
              │ cache +    │ │ chat +   │ │ Prisma ORM          │
              │ rate limit │ │ embedding│ │ (vector search)     │
              └────────────┘ └──────────┘ └─────────────────────┘
```

**Alur RAG:**
1. **Ingestion** — dokumen diunggah → teks diekstrak → dipotong per ±1200 karakter (overlap 200) → setiap chunk di-embed (768 dimensi) → disimpan sebagai `vector(768)` di pgvector.
2. **Retrieval** — setiap pertanyaan di-embed → *cosine similarity search* (`<=>`) mengambil 4 chunk paling relevan (threshold 0.35).
3. **Augmentation** — chunk relevan disuntikkan ke system prompt → Gemini menjawab **berdasarkan sumber** → UI menampilkan chip sumber + skor kemiripan.

## ⚙️ Konfigurasi Parameter Gemini

Parameter generasi disetel **per use-case** (temperature mengontrol keacakan; top-K/top-P membatasi kandidat token):

| Use-case | temperature | top_p | top_k | Alasan |
|---|---|---|---|---|
| Chat tutor umum | **0.7** | 0.95 | 40 | Penjelasan variatif & luwes, tetap terarah |
| Notebook RAG (tanya-jawab faktual) | **0.2** | 0.9 | 20 | Presisi tinggi — jawaban harus setia pada isi sumber |
| Materi: Ringkas AI | **0.3** | — | — | Ringkasan harus faktual terhadap materi |
| Materi: Buat Kuis | **0.7** | — | — | Soal butuh variasi & kreativitas |
| Materi: Flashcard | **0.5** | — | — | Seimbang antara akurasi dan variasi |

**System Instruction** menetapkan persona (tutor "Cendekia" / asisten Notebook), nada bicara (santai/formal mengikuti pengaturan percakapan), batasan (khusus edukasi + notebook hanya menjawab dari sumber), dan format output (Markdown + kutipan sumber).

## 🧰 Tech Stack

| Layer | Teknologi |
|---|---|
| Frontend | React 18, Vite 5, TailwindCSS 3, React Router 6, react-markdown, lucide-react |
| Backend | NestJS 10, TypeScript |
| Autentikasi | Better Auth (email & password, session cookie, Prisma adapter) |
| ORM & Database | Prisma 6, PostgreSQL 16 + ekstensi pgvector |
| Cache | Redis 7 (ioredis) |
| AI | Google Gemini API (`@google/genai`) — `gemini-2.5-flash` (chat) + `gemini-embedding-001` (embedding RAG) |
| Infra Dev | Docker Compose (PostgreSQL + Redis) |

## 🚀 Cara Menjalankan

### Prasyarat
- Node.js ≥ 20, Docker Desktop
- **Gemini API Key** — buat gratis di [Google AI Studio](https://aistudio.google.com/apikey)

### 1. Jalankan database & cache

```bash
docker compose up -d
```

### 2. Setup backend

```bash
cd backend
npm install
copy .env.example .env      # macOS/Linux: cp .env.example .env
# ✏️  Edit .env → isi GEMINI_API_KEY dengan API key Anda

npx prisma migrate dev --name init   # buat tabel + ekstensi pgvector
npm run start:dev                    # API berjalan di http://localhost:3000/api
```

### 3. Setup frontend

```bash
cd frontend
npm install
npm run dev                          # UI berjalan di http://localhost:5173
```

Buka **http://localhost:5173** 🎉

## 📡 API Endpoints

Semua endpoint (kecuali `/api/health` dan `/api/auth/*`) membutuhkan session login.

| Method | Endpoint | Deskripsi |
|---|---|---|
| `GET` | `/api/health` | Health check |
| `ALL` | `/api/auth/*` | Endpoint Better Auth (sign-in, sign-up, sign-out, session) |
| `GET/PUT/DELETE` | `/api/settings/api-key` | Status (masked) / simpan / hapus Gemini API key per user |
| `GET` | `/api/conversations` | Daftar percakapan milik user |
| `POST` | `/api/conversations` | Buat percakapan (`languageStyle`, `eduLevel`) |
| `GET` | `/api/conversations/:id` | Detail + seluruh pesan |
| `PATCH` | `/api/conversations/:id` | Ubah judul/parameter kreatif |
| `DELETE` | `/api/conversations/:id` | Hapus percakapan |
| `POST` | `/api/chat` | Kirim pesan (non-streaming) |
| `POST` | `/api/chat/stream` | Kirim pesan (streaming SSE) ⚡ |
| `GET` | `/api/documents` | Daftar sumber Notebook RAG |
| `POST` | `/api/documents/upload` | Unggah sumber Notebook (multipart, maks 10 MB) |
| `POST` | `/api/learning/materials/upload` | Upload dokumen menjadi materi (ekstrak teks) |
| `DELETE` | `/api/documents/:id` | Hapus dokumen |
| `GET/PUT` | `/api/profile` | Data diri siswa/mahasiswa |
| `POST/PATCH/DELETE` | `/api/profile/enrollments[/:id]` | Kelola jenjang pendidikan (multi-jenjang/kampus) |
| `POST` | `/api/profile/enrollments/:id/activate` | Jadikan jenjang sebagai konteks aktif |
| `GET/PUT/DELETE` | `/api/settings/grade-scale` | Skala nilai kustom (huruf + rentang angka + bobot) |
| `GET/POST/PATCH/DELETE` | `/api/learning/activities[/:id]` | Aktivitas non-akademik mingguan |
| `GET` | `/api/learning/dashboard?enrollmentId=` | Agenda hari ini, deadline terdekat, statistik |
| `GET` | `/api/learning/gpa?enrollmentId=` | Kalkulasi IPK + rincian komponen per matkul |
| `GET/POST/PATCH/DELETE` | `/api/learning/courses[/:id]` | CRUD mata kuliah + jadwal mingguan |
| `PUT` | `/api/learning/courses/:id/components` | Atur komponen penilaian |
| `GET/POST/PATCH/DELETE` | `/api/learning/tasks[/:id]` | CRUD tugas/praktikum/kuis/proyek/ujian |
| `GET/POST/DELETE` | `/api/learning/attendance[/:id]` | Catat kehadiran (upsert per matkul per tanggal) |
| `GET/POST/PATCH/DELETE` | `/api/learning/materials[/:id]` | CRUD materi kuliah |
| `POST` | `/api/learning/materials/:id/enrich` | AI: `ringkas` / `kuis` / `flashcard` |
| `POST` | `/api/learning/materials/:id/to-knowledge` | Embed materi ke basis pengetahuan RAG |

## 📁 Struktur Proyek

```
├── backend/
│   ├── prisma/schema.prisma       # User/Session (Better Auth), Conversation, Message,
│   │                              # Document, Chunk (vector 768), Course, Task,
│   │                              # Attendance, GradeComponent, Material
│   └── src/
│       ├── auth/                  # Better Auth: instance, guard, seed akun demo
│       ├── settings/              # Gemini API key per user
│       ├── chat/                  # Chat + SSE streaming + rate-limit guard
│       ├── conversations/         # CRUD percakapan (per user)
│       ├── documents/             # RAG: upload, chunking, embedding, vector search
│       ├── learning/              # Learning Manager: courses, tasks, attendance,
│       │                          # materials (+AI), kalkulasi IPK, dashboard
│       ├── gemini/                # Wrapper Google Gemini (multi-client per API key)
│       ├── prisma/                # Prisma service
│       └── redis/                 # Redis service (cache + rate limit, graceful fallback)
├── frontend/
│   └── src/
│       ├── auth.ts                # Better Auth client + kredensial demo
│       ├── pages/
│       │   ├── LoginPage.tsx      # Login (kredensial demo tertulis)
│       │   ├── SetupKeyPage.tsx   # Halaman perantara API key (bisa di-skip)
│       │   ├── ChatPage.tsx       # Chatbot tutor (tanpa RAG)
│       │   ├── NotebookPage.tsx   # Notebook RAG ala NotebookLM (sumber + chat)
│       │   └── learning/          # Dashboard, Kalender, Jadwal, Tugas & Ujian,
│       │                          # Kehadiran, Materi (+AI), IPK Tracker
│       ├── components/            # Sidebar, MessageBubble, EmptyState, TypingIndicator
│       ├── api.ts                 # HTTP client + parser SSE
│       └── App.tsx                # Router + gate auth & API key
├── docker-compose.yml             # PostgreSQL (pgvector) + Redis
└── README.md
```

## 🔐 Keamanan

- Autentikasi session-cookie via **Better Auth**; semua endpoint data dilindungi guard.
- Data ter-scoping per user — termasuk pencarian vektor RAG.
- API key Gemini per user tidak pernah dikirim utuh ke frontend (hanya versi masked).
- `.env` (berisi API key & auth secret) **tidak pernah** di-commit — sudah masuk `.gitignore`.
- Validasi input dengan `class-validator` di seluruh endpoint.
- Rate limiting 20 req/menit per IP untuk endpoint chat.

---

Dibuat dengan ❤️ untuk tugas **Hacktiv8 — AI for Professional**.
