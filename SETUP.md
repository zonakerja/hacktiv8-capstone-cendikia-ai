# 🛠️ Panduan Setup — Cendekia AI

Panduan langkah demi langkah untuk menjalankan **Cendekia AI** di komputer lokal, mulai dari nol hingga aplikasi bisa diakses di browser. Untuk gambaran fitur, lihat [README.md](README.md); untuk dokumentasi visual lengkap, lihat [docs/Dokumentasi-Aplikasi-Cendekia-AI.docx](docs/Dokumentasi-Aplikasi-Cendekia-AI.docx).

---

## 1. Prasyarat

Pastikan perangkat lunak berikut sudah terpasang sebelum mulai:

| Kebutuhan | Versi Minimum | Cek dengan | Unduh |
|---|---|---|---|
| **Node.js** | 20.x | `node -v` | https://nodejs.org |
| **npm** | 10.x (ikut Node.js) | `npm -v` | — |
| **Docker Desktop** | terbaru | `docker --version` | https://www.docker.com/products/docker-desktop |
| **Git** | terbaru | `git --version` | https://git-scm.com |

> 💡 Docker Desktop **harus dalam keadaan menyala** (bukan hanya terpasang) sebelum menjalankan `docker compose up`. Buka aplikasinya dan tunggu ikon paus di system tray berhenti berkedip.

Anda juga memerlukan **Gemini API Key** gratis dari [Google AI Studio](https://aistudio.google.com/apikey) — proses mendapatkannya dijelaskan di Langkah 4.

---

## 2. Clone Repository

```bash
git clone https://github.com/zonakerja/hacktiv8-capstone-cendikia-ai.git
cd hacktiv8-capstone-cendikia-ai
```

Struktur folder utama:

```
├── backend/          # NestJS API (Prisma, Better Auth, Gemini)
├── frontend/          # React + Vite UI
├── docker-compose.yml # PostgreSQL (pgvector) + Redis
└── docs/               # Dokumentasi
```

---

## 3. Menjalankan Database & Cache (Docker)

Proyek ini memakai dua service via Docker Compose:

| Service | Image | Port di Host | Kegunaan |
|---|---|---|---|
| `postgres` | `pgvector/pgvector:pg16` | **5433** → 5432 | Database utama + pencarian vektor RAG |
| `redis` | `redis:7-alpine` | 6379 | Cache riwayat chat & rate limiting |

> ⚠️ **Kenapa port 5433, bukan 5432?** Agar tidak bentrok dengan instalasi PostgreSQL lokal yang mungkin sudah berjalan di komputer Anda (yang biasanya memakai port default 5432). Jika port 5433 di komputer Anda ternyata juga terpakai, ubah pemetaan port pada `docker-compose.yml` (baris `"5433:5432"`) dan sesuaikan `DATABASE_URL` di `backend/.env` pada langkah berikutnya.

Jalankan dari root folder proyek:

```bash
docker compose up -d
```

Perintah ini akan mengunduh image (hanya di percobaan pertama, mungkin memakan waktu beberapa menit) lalu menjalankan kedua container di background. Verifikasi keduanya sehat:

```bash
docker compose ps
```

Pastikan status kedua container adalah `Up ... (healthy)`. Jika belum sehat setelah ±30 detik, cek log dengan `docker compose logs postgres` atau `docker compose logs redis`.

**Perintah Docker Compose yang berguna:**

```bash
docker compose stop        # Hentikan container tanpa menghapus data
docker compose up -d       # Nyalakan kembali (data tetap ada)
docker compose down        # Hentikan & hapus container (volume data TETAP disimpan)
docker compose down -v     # Hentikan & hapus SEMUA termasuk data (reset total — hati-hati!)
```

---

## 4. Mendapatkan Gemini API Key

1. Buka https://aistudio.google.com/apikey
2. Masuk dengan akun Google Anda
3. Klik **"Create API Key"**, pilih atau buat sebuah Google Cloud project
4. Salin API key yang dihasilkan (diawali `AIzaSy...`)

API key ini **gratis** untuk penggunaan dalam kuota tertentu dan cukup untuk keperluan pengembangan/demo. Simpan baik-baik — Anda akan membutuhkannya pada langkah berikutnya, dan sekali lagi saat login pertama kali di aplikasi (lewat halaman "Atur API Key").

---

## 5. Setup Backend (NestJS)

```bash
cd backend
npm install
```

### 5.1 Buat file `.env`

Salin file contoh lalu edit:

```bash
# macOS / Linux
cp .env.example .env

# Windows (PowerShell)
Copy-Item .env.example .env
```

Buka `backend/.env` dan lengkapi nilai berikut:

```ini
# PostgreSQL — biarkan default bila mengikuti docker-compose.yml bawaan
DATABASE_URL="postgresql://cendekia:cendekia@localhost:5433/cendekia?schema=public"

# Redis — biarkan default
REDIS_URL="redis://localhost:6379"

# Better Auth — GANTI dengan string acak yang panjang (jangan pakai contoh ini di produksi)
BETTER_AUTH_SECRET="ganti-dengan-secret-acak-yang-panjang"
BETTER_AUTH_URL="http://localhost:3000"

# Gemini API Key dari Langkah 4
GEMINI_API_KEY="AIzaSy...isi-dengan-key-anda"

# Model Gemini (opsional, boleh dibiarkan default)
GEMINI_MODEL="gemini-2.5-flash"
GEMINI_EMBEDDING_MODEL="gemini-embedding-001"

# Server
PORT=3000
CORS_ORIGIN="http://localhost:5173"
```

> 🔑 **Cara menghasilkan `BETTER_AUTH_SECRET` yang aman**, jalankan salah satu:
> ```bash
> # Node.js
> node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
> # atau OpenSSL
> openssl rand -hex 32
> ```

> ⚠️ **`GEMINI_API_KEY` di `.env` ini bersifat fallback/global.** Aplikasi juga mendukung API key **per akun pengguna** yang diisi lewat UI setelah login (lihat README bagian "Akun Demo Default"). Anda tetap bisa mengisi key global di sini agar akun demo langsung bisa memakai fitur AI tanpa perlu mengisi key masing-masing.

### 5.2 Migrasi database (Prisma)

Perintah ini membuat seluruh tabel, mengaktifkan ekstensi `pgvector`, dan men-generate Prisma Client:

```bash
npx prisma migrate dev
```

Jika berhasil, Anda akan melihat daftar migrasi yang diterapkan diakhiri dengan `Your database is now in sync with your schema.`

> 🧪 **Ingin memeriksa isi database secara visual?** Jalankan `npx prisma studio` untuk membuka GUI berbasis browser di `http://localhost:5555`.

### 5.3 Jalankan backend

```bash
npm run start:dev
```

Backend berjalan di **http://localhost:3000/api**. Saat pertama kali dijalankan, sistem otomatis membuat **akun demo**:

| Email | Password |
|---|---|
| `demo@cendekia.ai` | `cendekia123` |

Verifikasi backend hidup dengan membuka `http://localhost:3000/api/health` di browser — responsnya harus `{"status":"ok", ...}`.

---

## 6. Setup Frontend (React + Vite)

Buka terminal **baru** (biarkan backend tetap berjalan di terminal sebelumnya):

```bash
cd frontend
npm install
npm run dev
```

Frontend berjalan di **http://localhost:5173**. Vite secara otomatis meneruskan (proxy) semua request `/api/*` ke backend di port 3000 (lihat `frontend/vite.config.ts`), jadi tidak perlu konfigurasi CORS tambahan saat development.

---

## 7. Verifikasi & Login Pertama

1. Buka **http://localhost:5173**
2. Masuk dengan akun demo (kredensial sudah tertulis otomatis di halaman login):
   - Email: `demo@cendekia.ai`
   - Password: `cendekia123`
3. Jika `GEMINI_API_KEY` belum diisi di `backend/.env`, Anda akan diarahkan ke halaman **"Atur API Key"** — isi dengan key dari Langkah 4, atau klik **"Lewati dulu"** untuk mengisinya nanti lewat sidebar.
4. Coba kirim pesan di halaman Chat, atau jelajahi **Learning Manager** dan **Notebook RAG**.

Jika semua langkah di atas berhasil, setup selesai! 🎉

---

## 8. Ringkasan Perintah (Quick Reference)

```bash
# Sekali di awal (atau setelah reboot komputer)
docker compose up -d

# Terminal 1 — backend
cd backend && npm run start:dev

# Terminal 2 — frontend
cd frontend && npm run dev
```

Untuk build produksi:

```bash
cd backend && npm run build && npm run start:prod
cd frontend && npm run build   # hasil di frontend/dist, sajikan dengan web server statis
```

---

## 9. Troubleshooting

### ❌ `Port 5173 is in use` / `Port 3000 is in use`
Ada proses lama yang masih menempati port tersebut (biasanya sisa proses dev server sebelumnya yang belum tertutup sempurna).

**Windows (PowerShell):**
```powershell
Get-NetTCPConnection -LocalPort 5173 -State Listen | Select-Object OwningProcess
Stop-Process -Id <PID_DARI_ATAS> -Force
```

**macOS / Linux:**
```bash
lsof -i :5173
kill -9 <PID_DARI_ATAS>
```

Lalu jalankan ulang `npm run dev` / `npm run start:dev`.

### ❌ `Authentication failed against database server` saat migrasi Prisma
Biasanya berarti port yang dipakai `DATABASE_URL` sebenarnya milik **PostgreSQL lokal** Anda (bukan container Docker), sehingga kredensial `cendekia/cendekia` ditolak. Pastikan:
- `docker compose ps` menunjukkan container `cendekia-postgres` **Up (healthy)**
- Port di `DATABASE_URL` (`backend/.env`) sama persis dengan port host di `docker-compose.yml` (default **5433**)

### ❌ Docker Desktop error `failed to connect to the docker API`
Docker Desktop belum menyala. Buka aplikasi Docker Desktop, tunggu sampai statusnya "Running" (ikon paus di system tray berhenti berkedip), lalu ulangi `docker compose up -d`.

### ❌ Fitur AI (chat/Notebook/aksi materi) error "Gemini API Key belum diatur"
Isi `GEMINI_API_KEY` di `backend/.env` lalu restart backend, **atau** login ke aplikasi dan isi API Key pribadi lewat menu **API Key** di sidebar / halaman "Atur API Key".

### ⚠️ Redis tidak menyala
Aplikasi didesain tetap berjalan tanpa Redis (fitur cache & rate-limit otomatis nonaktif sementara, tidak menyebabkan error ke pengguna) — namun performa riwayat chat akan sedikit lebih lambat. Jalankan `docker compose up -d redis` untuk mengaktifkannya kembali.

### 🔄 Ingin reset total database (hapus semua data)
```bash
docker compose down -v   # menghapus volume data Postgres — SEMUA DATA HILANG
docker compose up -d
cd backend && npx prisma migrate dev
```

---

## 10. Keamanan: Variabel Rahasia

File **`backend/.env`** berisi data sensitif dan **tidak boleh pernah di-commit ke Git**:

- `GEMINI_API_KEY` — kunci API Google Gemini milik Anda
- `BETTER_AUTH_SECRET` — kunci rahasia untuk menandatangani sesi login
- `DATABASE_URL` — memuat kredensial database

File ini **sudah** masuk daftar `.gitignore` di level root maupun `backend/.gitignore`, jadi selama Anda hanya mengedit `backend/.env` (bukan `.env.example`), file tersebut tidak akan ikut ter-commit. Sebelum melakukan `git push`, biasakan menjalankan `git status` untuk memastikan tidak ada file `.env` yang muncul di daftar perubahan.

Untuk deployment ke produksi, jangan gunakan nilai contoh (`ganti-dengan-secret-acak-yang-panjang`, password database `cendekia`) — ganti dengan nilai yang kuat dan unik, dan pertimbangkan menyimpannya lewat secret manager platform hosting Anda (bukan file `.env` biasa).
