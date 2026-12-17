package handlers

import (
	"database/sql"
	"net/http"

	"salira-backend/internal/auth"
)

// POST /api/auth/login — publik. Body: {username, password}.
// Mengembalikan token JWT + data user. Token dipakai di header:
// Authorization: Bearer <token>
func (s *Server) Login(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Username string `json:"username"`
		Password string `json:"password"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	if body.Username == "" || body.Password == "" {
		writeError(w, http.StatusBadRequest, "username dan password wajib diisi")
		return
	}

	var user struct {
		ID           int64
		PasswordHash string
		Role         string
		IsActive     int
	}
	err := s.DB.QueryRow(
		"SELECT id, password_hash, role, is_active FROM users WHERE username = ?", body.Username,
	).Scan(&user.ID, &user.PasswordHash, &user.Role, &user.IsActive)
	if err == sql.ErrNoRows || !auth.CheckPassword(body.Password, user.PasswordHash) {
		// Pesan sengaja sama untuk username salah / password salah,
		// supaya tidak bocor username mana yang terdaftar.
		writeError(w, http.StatusUnauthorized, "username atau password salah")
		return
	}
	if user.IsActive == 0 {
		writeError(w, http.StatusUnauthorized, "akun sudah dinonaktifkan, hubungi admin")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal membaca user")
		return
	}

	token, err := auth.GenerateToken(s.JWTSecret, user.ID, body.Username, user.Role)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal membuat token")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"token": token,
		"user": map[string]any{
			"id": user.ID, "username": body.Username, "role": user.Role,
		},
	})
}

// GET /api/me — butuh login. Mengembalikan user dari token.
func (s *Server) Me(w http.ResponseWriter, r *http.Request) {
	u := currentUser(r)
	writeJSON(w, http.StatusOK, map[string]any{
		"id": u.ID, "username": u.Username, "role": u.Role,
	})
}

// POST /api/auth/refresh — butuh login. Sesi geser: token yang masih
// berlaku ditukar token baru 30 hari, jadi perangkat yang dipakai
// tiap hari tidak pernah diminta login lagi. Tidak aktif 30 hari
// berarti token habis dan wajib login ulang.
func (s *Server) Refresh(w http.ResponseWriter, r *http.Request) {
	u := currentUser(r)
	var isActive int
	err := s.DB.QueryRow("SELECT is_active FROM users WHERE id = ?", u.ID).Scan(&isActive)
	if err != nil || isActive == 0 {
		writeError(w, http.StatusUnauthorized, "akun sudah dinonaktifkan, hubungi admin")
		return
	}
	token, err := auth.GenerateToken(s.JWTSecret, u.ID, u.Username, u.Role)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal membuat token")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"token": token,
		"user":  map[string]any{"id": u.ID, "username": u.Username, "role": u.Role},
	})
}
