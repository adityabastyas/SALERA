package handlers

import (
	"database/sql"
	"net/http"
	"strings"

	"salera-backend/internal/auth"
)

// Kelola user — admin saja, kecuali ganti password sendiri (staf).
// Tidak ada hapus permanen: user dinonaktifkan (is_active=0) supaya
// history pembayaran yang merujuk ke user itu tetap utuh. User nonaktif
// tidak bisa login dan token lamanya ditolak di RequireAuth, karena
// role/status selalu dibaca ulang dari database (lihat helpers.go).
// Password tidak pernah dikirim ke frontend, hanya hash-nya yang disimpan.

// UserResponse adalah data user yang aman dikirim sebagai JSON.
type UserResponse struct {
	ID        int64  `json:"id"`
	Username  string `json:"username"`
	Role      string `json:"role"`
	IsActive  bool   `json:"is_active"`
	CreatedAt string `json:"created_at"`
}

func userResponse(id int64, username, role string, active int, createdAt string) UserResponse {
	return UserResponse{ID: id, Username: username, Role: role, IsActive: active == 1, CreatedAt: createdAt}
}

// getUserByID membaca satu user. Mengembalikan false kalau tidak ada.
func (s *Server) getUserByID(id int64) (UserResponse, bool) {
	var u UserResponse
	var active int
	err := s.DB.QueryRow(
		"SELECT id, username, role, is_active, created_at FROM users WHERE id = ?",
		id).Scan(&u.ID, &u.Username, &u.Role, &active, &u.CreatedAt)
	if err == sql.ErrNoRows {
		return u, false
	}
	if err != nil {
		return u, false
	}
	u.IsActive = active == 1
	return u, true
}

// countOtherActiveAdmins menghitung admin aktif selain user id yang
// dikecualikan. Dipakai pengaman admin aktif terakhir.
func (s *Server) countOtherActiveAdmins(excludeID int64) int {
	var n int
	_ = s.DB.QueryRow(
		"SELECT COUNT(*) FROM users WHERE role = 'admin' AND is_active = 1 AND id != ?",
		excludeID).Scan(&n)
	return n
}

// GET /api/users — admin. Daftar semua user, urut berdasarkan id.
func (s *Server) ListUsers(w http.ResponseWriter, r *http.Request) {
	rows, err := s.DB.Query(
		"SELECT id, username, role, is_active, created_at FROM users ORDER BY id")
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal membaca user")
		return
	}
	defer rows.Close()
	users := []UserResponse{}
	for rows.Next() {
		var u UserResponse
		var active int
		if err := rows.Scan(&u.ID, &u.Username, &u.Role, &active, &u.CreatedAt); err != nil {
			writeError(w, http.StatusInternalServerError, "gagal membaca user")
			return
		}
		u.IsActive = active == 1
		users = append(users, u)
	}
	writeJSON(w, http.StatusOK, users)
}

// POST /api/users — admin. Body: {username, password, role}.
// Password minimal 6 karakter, username minimal 3 karakter dan unik.
func (s *Server) CreateUser(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Username string `json:"username"`
		Password string `json:"password"`
		Role     string `json:"role"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	body.Username = strings.TrimSpace(body.Username)
	if len(body.Username) < 3 {
		writeError(w, http.StatusBadRequest, "username minimal 3 karakter")
		return
	}
	if len(body.Password) < 6 {
		writeError(w, http.StatusBadRequest, "password minimal 6 karakter")
		return
	}
	if body.Role != "admin" && body.Role != "kasir" {
		writeError(w, http.StatusBadRequest, "role harus admin atau kasir")
		return
	}
	hash, err := auth.HashPassword(body.Password)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal membuat password")
		return
	}
	now := nowStr()
	res, err := s.DB.Exec(
		"INSERT INTO users(username, password_hash, role, is_active, created_at) VALUES(?, ?, ?, 1, ?)",
		body.Username, hash, body.Role, now)
	if err != nil {
		if strings.Contains(err.Error(), "UNIQUE") {
			writeError(w, http.StatusConflict, "username sudah ada")
			return
		}
		writeError(w, http.StatusInternalServerError, "gagal menambah user")
		return
	}
	id, _ := res.LastInsertId()
	writeJSON(w, http.StatusCreated, userResponse(id, body.Username, body.Role, 1, now))
}

// PATCH /api/users/{id} — admin. Body: {role?, is_active?}.
// Hanya field yang dikirim yang diubah. Pengaman yang disepakati:
// admin tidak boleh mengubah role/status akunnya sendiri, dan tidak
// boleh menonaktifkan atau menurunkan role admin aktif terakhir.
func (s *Server) UpdateUser(w http.ResponseWriter, r *http.Request) {
	id, err := pathID(r, "id")
	if err != nil {
		writeError(w, http.StatusBadRequest, "id user tidak valid")
		return
	}
	var body struct {
		Role     *string `json:"role"`
		IsActive *bool   `json:"is_active"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	target, ok := s.getUserByID(id)
	if !ok {
		writeError(w, http.StatusNotFound, "user tidak ditemukan")
		return
	}
	me := currentUser(r)
	if id == me.ID && (body.Role != nil || body.IsActive != nil) {
		writeError(w, http.StatusForbidden, "tidak bisa mengubah role atau status akun sendiri")
		return
	}
	if body.Role != nil && *body.Role != "admin" && *body.Role != "kasir" {
		writeError(w, http.StatusBadRequest, "role harus admin atau kasir")
		return
	}
	// Pengaman admin terakhir: target adalah admin aktif, dan perubahan
	// akan membuatnya bukan admin aktif lagi (diturunkan atau dinonaktifkan).
	wouldLoseActiveAdmin := target.Role == "admin" && target.IsActive &&
		((body.Role != nil && *body.Role != "admin") ||
			(body.IsActive != nil && !*body.IsActive))
	if wouldLoseActiveAdmin && s.countOtherActiveAdmins(id) == 0 {
		writeError(w, http.StatusForbidden, "tidak bisa menonaktifkan atau mengubah admin aktif terakhir")
		return
	}
	if body.Role != nil {
		if _, err := s.DB.Exec("UPDATE users SET role = ? WHERE id = ?", *body.Role, id); err != nil {
			writeError(w, http.StatusInternalServerError, "gagal mengubah role")
			return
		}
	}
	if body.IsActive != nil {
		active := 0
		if *body.IsActive {
			active = 1
		}
		if _, err := s.DB.Exec("UPDATE users SET is_active = ? WHERE id = ?", active, id); err != nil {
			writeError(w, http.StatusInternalServerError, "gagal mengubah status user")
			return
		}
	}
	updated, _ := s.getUserByID(id)
	writeJSON(w, http.StatusOK, updated)
}

// PATCH /api/users/{id}/password — admin. Body: {password}.
// Reset password user lain tanpa password lama. Minimal 6 karakter.
// Admin boleh mereset passwordnya sendiri lewat sini; ganti password
// sendiri dengan password lama ada di POST /api/auth/change-password.
func (s *Server) ResetUserPassword(w http.ResponseWriter, r *http.Request) {
	id, err := pathID(r, "id")
	if err != nil {
		writeError(w, http.StatusBadRequest, "id user tidak valid")
		return
	}
	var body struct {
		Password string `json:"password"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	if len(body.Password) < 6 {
		writeError(w, http.StatusBadRequest, "password minimal 6 karakter")
		return
	}
	if _, ok := s.getUserByID(id); !ok {
		writeError(w, http.StatusNotFound, "user tidak ditemukan")
		return
	}
	hash, err := auth.HashPassword(body.Password)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal membuat password")
		return
	}
	if _, err := s.DB.Exec("UPDATE users SET password_hash = ? WHERE id = ?", hash, id); err != nil {
		writeError(w, http.StatusInternalServerError, "gagal mengubah password")
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

// POST /api/auth/change-password — staf (admin/kasir). Body:
// {current_password, new_password}. Password lama harus benar, password
// baru minimal 6 karakter.
func (s *Server) ChangeOwnPassword(w http.ResponseWriter, r *http.Request) {
	var body struct {
		CurrentPassword string `json:"current_password"`
		NewPassword     string `json:"new_password"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	if len(body.NewPassword) < 6 {
		writeError(w, http.StatusBadRequest, "password baru minimal 6 karakter")
		return
	}
	me := currentUser(r)
	var hash string
	var active int
	err := s.DB.QueryRow(
		"SELECT password_hash, is_active FROM users WHERE id = ?", me.ID).Scan(&hash, &active)
	if err == sql.ErrNoRows || active == 0 {
		writeError(w, http.StatusUnauthorized, "user tidak ditemukan atau nonaktif, login ulang")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal membaca user")
		return
	}
	if !auth.CheckPassword(body.CurrentPassword, hash) {
		writeError(w, http.StatusUnauthorized, "password lama salah")
		return
	}
	newHash, err := auth.HashPassword(body.NewPassword)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal membuat password")
		return
	}
	if _, err := s.DB.Exec("UPDATE users SET password_hash = ? WHERE id = ?", newHash, me.ID); err != nil {
		writeError(w, http.StatusInternalServerError, "gagal mengubah password")
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
}
