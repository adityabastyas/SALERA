// Upload foto menu (Batch C): admin mengunggah file gambar, backend
// menyimpannya di folder lokal (default: uploads/ di folder backend) dan
// mengembalikan path /uploads/<nama-acak>. Path itu disimpan di kolom
// image_url menu. Folder uploads TIDAK masuk Git, sama seperti database:
// saat pindah ke VPS, folder ini ikut dipindah/dibackup bersama salera.db.
// Foto hanya bisa diakses publik lewat GET /uploads/{nama} — pelanggan
// perlu melihat foto menu tanpa login, seperti foto bawaan di frontend.
package handlers

import (
	"crypto/rand"
	"encoding/hex"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"
)

// Batas upload foto menu: 2 MB, sesuai keputusan Batch C.
const maxUploadBytes = 2 << 20

var uploadContentTypes = map[string]string{
	"image/jpeg": ".jpg",
	"image/png":  ".png",
	"image/webp": ".webp",
}

// POST /api/uploads — admin. Form multipart dengan field "file".
// Menolak file bukan gambar, tipe di luar JPG/PNG/WebP, dan ukuran > 2 MB.
func (s *Server) UploadPhoto(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, maxUploadBytes+1<<20)
	if err := r.ParseMultipartForm(maxUploadBytes + 1<<20); err != nil {
		writeError(w, http.StatusBadRequest, "file foto terlalu besar, maksimal 2 MB")
		return
	}
	file, _, err := r.FormFile("file")
	if err != nil {
		writeError(w, http.StatusBadRequest, "file foto wajib diisi")
		return
	}
	defer file.Close()

	// Baca isi file sambil membatasi 2 MB, lalu kenali tipenya dari
	// isi file (bukan dari nama/ekstensi yang dikirim browser).
	limited := io.LimitReader(file, maxUploadBytes+1)
	data, err := io.ReadAll(limited)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal membaca file foto")
		return
	}
	if len(data) == 0 {
		writeError(w, http.StatusBadRequest, "file foto kosong")
		return
	}
	if len(data) > maxUploadBytes {
		writeError(w, http.StatusBadRequest, "file foto terlalu besar, maksimal 2 MB")
		return
	}
	ct := http.DetectContentType(data)
	ext, ok := uploadContentTypes[ct]
	if !ok {
		writeError(w, http.StatusBadRequest, "foto harus JPG, PNG, atau WebP")
		return
	}

	// Nama file acak supaya tidak bisa ditebak/ditimpa dari luar.
	nameBytes := make([]byte, 16)
	if _, err := rand.Read(nameBytes); err != nil {
		writeError(w, http.StatusInternalServerError, "gagal menyimpan foto")
		return
	}
	name := hex.EncodeToString(nameBytes) + ext
	if err := os.MkdirAll(s.UploadDir, 0o755); err != nil {
		writeError(w, http.StatusInternalServerError, "gagal menyimpan foto")
		return
	}
	dst, err := os.Create(filepath.Join(s.UploadDir, name))
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal menyimpan foto")
		return
	}
	if _, err := dst.Write(data); err != nil {
		dst.Close()
		_ = os.Remove(filepath.Join(s.UploadDir, name))
		writeError(w, http.StatusInternalServerError, "gagal menyimpan foto")
		return
	}
	_ = dst.Close()
	writeJSON(w, http.StatusCreated, map[string]string{"image_url": "/uploads/" + name})
}

// GET /uploads/{filename} — publik. Menyajikan satu file foto yang
// di-upload. Nama file dibersihkan supaya tidak bisa keluar dari folder
// uploads (mis. ../../.env) — hanya basename yang dipakai.
func (s *Server) ServeUpload(w http.ResponseWriter, r *http.Request) {
	name := filepath.Base(r.PathValue("filename"))
	if name == "." || name == "/" || strings.Contains(name, "..") {
		writeError(w, http.StatusNotFound, "foto tidak ditemukan")
		return
	}
	f, err := os.Open(filepath.Join(s.UploadDir, name))
	if err != nil {
		writeError(w, http.StatusNotFound, "foto tidak ditemukan")
		return
	}
	defer f.Close()
	info, err := f.Stat()
	if err != nil || info.IsDir() {
		writeError(w, http.StatusNotFound, "foto tidak ditemukan")
		return
	}
	w.Header().Set("Cache-Control", "public, max-age=86400")
	http.ServeContent(w, r, name, info.ModTime(), f)
}

// isUploadedURL: true kalau image_url menunjuk ke file upload backend
// (bukan foto bawaan /menu-photos/ atau URL luar).
func isUploadedURL(imageURL string) bool {
	return strings.HasPrefix(imageURL, "/uploads/")
}

// deleteUploadedFile menghapus file upload lama dari disk. Dipakai saat
// foto menu diganti atau dihapus di Admin, supaya folder uploads tidak
// menumpuk file yatim. Foto bawaan prototype tidak pernah dihapus.
func (s *Server) deleteUploadedFile(imageURL string) {
	if !isUploadedURL(imageURL) {
		return
	}
	name := filepath.Base(strings.TrimPrefix(imageURL, "/uploads/"))
	if name == "." || name == "/" || strings.Contains(name, "..") {
		return
	}
	_ = os.Remove(filepath.Join(s.UploadDir, name))
}
