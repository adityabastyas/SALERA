// Package handlers: semua endpoint HTTP Salira.
// Setiap handler membaca/menulis JSON dan SQL polos, tanpa ORM.
package handlers

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"crypto/subtle"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strconv"
	"strings"

	"salira-backend/internal/auth"
	"salira-backend/internal/db"
	"salira-backend/internal/sse"
)

// Server membawa semua yang dibutuhkan handler: database, broker SSE,
// secret JWT, dan alamat dasar halaman pelanggan (untuk QR meja).
type Server struct {
	DB              *sql.DB
	Broker          *sse.Broker
	JWTSecret       string
	TableLinkSecret string
	CustomerBaseURL string
	UploadDir       string // folder foto menu hasil upload (default: uploads/)
}

// userKey adalah kunci context untuk user yang sudah login.
type userKey struct{}

// AuthUser adalah user yang dibawa di context setelah token diperiksa.
type AuthUser struct {
	ID       int64
	Username string
	Role     string
}

// --- Helper JSON ---

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

func writeError(w http.ResponseWriter, status int, msg string) {
	writeJSON(w, status, map[string]string{"error": msg})
}

func decodeJSON(r *http.Request, v any) error {
	defer r.Body.Close()
	dec := json.NewDecoder(io.LimitReader(r.Body, 1<<20)) // maks 1 MB
	if err := dec.Decode(v); err != nil {
		return fmt.Errorf("body JSON tidak valid: %w", err)
	}
	return nil
}

// --- Helper auth ---

// RequireAuth memeriksa token Bearer dan, kalau roles diisi, memeriksa role.
// Dipakai sebagai pembungkus handler: RequireAuth("admin", handler).
func (s *Server) RequireAuth(roles []string, next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		claims, err := s.parseBearer(r)
		if err != nil {
			writeError(w, http.StatusUnauthorized, "login dulu: token tidak ada atau tidak valid")
			return
		}
		// Pastikan user masih ada dan aktif di database, dan pakai
		// role/username dari database, bukan dari token. Dengan begitu
		// penonaktifan atau perubahan role oleh admin langsung berlaku,
		// tanpa menunggu token 12 jam habis.
		var dbUsername, dbRole string
		var isActive int
		err = s.DB.QueryRow("SELECT username, role, is_active FROM users WHERE id = ?", claims.UserID).Scan(&dbUsername, &dbRole, &isActive)
		if err != nil {
			writeError(w, http.StatusUnauthorized, "user tidak ditemukan, login ulang")
			return
		}
		if isActive == 0 {
			writeError(w, http.StatusUnauthorized, "akun sudah dinonaktifkan, login ulang")
			return
		}
		if len(roles) > 0 {
			ok := false
			for _, role := range roles {
				if dbRole == role {
					ok = true
				}
			}
			if !ok {
				writeError(w, http.StatusForbidden, "role "+dbRole+" tidak boleh mengakses ini")
				return
			}
		}
		ctx := context.WithValue(r.Context(), userKey{}, AuthUser{ID: claims.UserID, Username: dbUsername, Role: dbRole})
		next(w, r.WithContext(ctx))
	}
}

// parseBearer mengambil token dari header Authorization: Bearer <token>,
// atau dari query ?token= (untuk SSE/EventSource yang tidak bisa set header).
func (s *Server) parseBearer(r *http.Request) (*auth.Claims, error) {
	token := ""
	if h := r.Header.Get("Authorization"); strings.HasPrefix(h, "Bearer ") {
		token = strings.TrimSpace(strings.TrimPrefix(h, "Bearer "))
	}
	if token == "" {
		token = r.URL.Query().Get("token")
	}
	if token == "" {
		return nil, fmt.Errorf("token kosong")
	}
	return auth.ParseToken(s.JWTSecret, token)
}

// currentUser mengambil user dari context (sudah pasti ada setelah RequireAuth).
func currentUser(r *http.Request) AuthUser {
	u, _ := r.Context().Value(userKey{}).(AuthUser)
	return u
}

// --- Helper data umum ---

// taxSettings membaca pengaturan Tax saat ini dari tabel settings.
func (s *Server) taxSettings() (enabled bool, percent int, label string) {
	enabled = db.GetSetting(s.DB, "tax_enabled", "1") == "1"
	percent, _ = strconv.Atoi(db.GetSetting(s.DB, "tax_percent", "10"))
	label = db.GetSetting(s.DB, "tax_label", "Tax")
	if label == "" {
		label = "Tax"
	}
	return
}

// routingMode membaca mode kirim pesanan: dapur | kasir | keduanya.
// printerSettings membaca pengaturan printer & laci dari tabel settings.
// Default-nya mengikuti hardware yang ada di meja kasir Salira (foto
// 2026-12-12): printer thermal HS-KH80UL, lebar 80mm, ESC/POS, USB,
// duduk di atas laci uang dan tersambung ke tablet kasir lewat hub USB.
// Printer dapur belum terpasang, jadi default-nya nonaktif.
// Pengaturan yang hilang (database lama) kembali ke default ini.
func (s *Server) printerSettings() PrinterSettings {
	width := func(key string) int {
		w, _ := strconv.Atoi(db.GetSetting(s.DB, key, "80"))
		if w != 58 && w != 80 {
			return 80
		}
		return w
	}
	mode := db.GetSetting(s.DB, "printer_mode", "gabung")
	if mode != "gabung" && mode != "pisah" {
		mode = "gabung"
	}
	ticketMode := db.GetSetting(s.DB, "ticket_print_mode", "gabung")
	if ticketMode != "dapur" && ticketMode != "kasir" && ticketMode != "gabung" {
		ticketMode = "gabung"
	}
	connection := func(key string) string {
		c := db.GetSetting(s.DB, key, "usb")
		if c != "usb" && c != "ethernet" && c != "bluetooth" {
			return "usb"
		}
		return c
	}
	return PrinterSettings{
		PrinterEnabled:           db.GetSetting(s.DB, "printer_enabled", "1") == "1",
		PrinterMode:              mode,
		CashierPrinterEnabled:    db.GetSetting(s.DB, "cashier_printer_enabled", "1") == "1",
		CashierPrinterModel:      db.GetSetting(s.DB, "cashier_printer_model", "HS-KH80UL"),
		CashierPrinterConnection: connection("cashier_printer_connection"),
		CashierPrinterWidthMM:    width("cashier_printer_width_mm"),
		KitchenPrinterEnabled:    db.GetSetting(s.DB, "kitchen_printer_enabled", "0") == "1",
		KitchenPrinterModel:      db.GetSetting(s.DB, "kitchen_printer_model", ""),
		KitchenPrinterConnection: connection("kitchen_printer_connection"),
		KitchenPrinterWidthMM:    width("kitchen_printer_width_mm"),
		DrawerEnabled:            db.GetSetting(s.DB, "drawer_enabled", "1") == "1",
		TicketPrintMode:          ticketMode,
	}
}

func (s *Server) routingMode() string {
	m := db.GetSetting(s.DB, "routing_mode", "keduanya")
	if m != "dapur" && m != "kasir" && m != "keduanya" {
		return "keduanya"
	}
	return m
}

// customerURL membuat URL halaman pelanggan untuk satu nomor meja.
// URL inilah yang dikodekan ke dalam QR di tiap meja. URL membawa kode
// rahasia (key) yang ditandatangani server untuk nomor meja itu, supaya
// pelanggan tidak bisa mengganti ?table=4 menjadi ?table=5: kode untuk
// meja lain tidak akan cocok dan backend menolaknya (halaman 404).
// Kodenya tidak ada masa berlakunya, karena QR dicetak dan ditempel di
// meja; kalau secret-nya diganti, semua QR harus dicetak ulang.
func (s *Server) customerURL(tableNumber int) string {
	base := strings.TrimRight(s.CustomerBaseURL, "/")
	return fmt.Sprintf("%s/order?table=%d&key=%s", base, tableNumber, s.tableLinkKey(tableNumber))
}

// tableLinkKey membuat kode HMAC-SHA256 untuk satu nomor meja.
// Hanya 32 karakter pertama yang dipakai, cukup untuk QR yang dicetak.
func (s *Server) tableLinkKey(tableNumber int) string {
	mac := hmac.New(sha256.New, []byte(s.TableLinkSecret))
	_, _ = mac.Write([]byte(fmt.Sprintf("salira-table:%d", tableNumber)))
	return hex.EncodeToString(mac.Sum(nil))[:32]
}

// validTableLinkKey memeriksa kode key untuk nomor meja, dengan
// perbandingan waktu-konstan supaya tidak bisa ditebak lewat timing.
func (s *Server) validTableLinkKey(tableNumber int, key string) bool {
	expected := s.tableLinkKey(tableNumber)
	if len(key) != len(expected) {
		return false
	}
	return subtle.ConstantTimeCompare([]byte(key), []byte(expected)) == 1
}

// pathID mengambil {id} dari pola route Go 1.22, misal /api/orders/{id}.
func pathID(r *http.Request, name string) (int64, error) {
	return strconv.ParseInt(r.PathValue(name), 10, 64)
}

// queryInt membaca query ?x= angka, atau default kalau kosong/tidak valid.
func queryInt(r *http.Request, name string, def int) int {
	v := r.URL.Query().Get(name)
	if v == "" {
		return def
	}
	n, err := strconv.Atoi(v)
	if err != nil {
		return def
	}
	return n
}
