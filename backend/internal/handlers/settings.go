package handlers

import (
	"net/http"
	"strconv"

	"salera-backend/internal/db"
)

// GET /api/settings — staf. Mengembalikan mode + Tax saat ini.
func (s *Server) GetSettings(w http.ResponseWriter, r *http.Request) {
	enabled, percent, label := s.taxSettings()
	writeJSON(w, http.StatusOK, map[string]any{
		"routing_mode": s.routingMode(),
		"tax_enabled":  enabled,
		"tax_percent":  percent,
		"tax_label":    label,
	})
}

// PUT /api/settings — admin. Hanya field yang dikirim yang diubah.
// routing_mode: dapur | kasir | keduanya
// tax_percent: 0-100, tax_enabled: true/false, tax_label: misal "Tax"
func (s *Server) UpdateSettings(w http.ResponseWriter, r *http.Request) {
	var body struct {
		RoutingMode *string `json:"routing_mode"`
		TaxEnabled  *bool   `json:"tax_enabled"`
		TaxPercent  *int    `json:"tax_percent"`
		TaxLabel    *string `json:"tax_label"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	if body.RoutingMode != nil {
		if *body.RoutingMode != "dapur" && *body.RoutingMode != "kasir" && *body.RoutingMode != "keduanya" {
			writeError(w, http.StatusBadRequest, "routing_mode harus dapur, kasir, atau keduanya")
			return
		}
		if err := db.SetSetting(s.DB, "routing_mode", *body.RoutingMode); err != nil {
			writeError(w, http.StatusInternalServerError, "gagal menyimpan pengaturan")
			return
		}
	}
	if body.TaxEnabled != nil {
		v := "0"
		if *body.TaxEnabled {
			v = "1"
		}
		if err := db.SetSetting(s.DB, "tax_enabled", v); err != nil {
			writeError(w, http.StatusInternalServerError, "gagal menyimpan pengaturan")
			return
		}
	}
	if body.TaxPercent != nil {
		if *body.TaxPercent < 0 || *body.TaxPercent > 100 {
			writeError(w, http.StatusBadRequest, "tax_percent harus 0-100")
			return
		}
		if err := db.SetSetting(s.DB, "tax_percent", strconv.Itoa(*body.TaxPercent)); err != nil {
			writeError(w, http.StatusInternalServerError, "gagal menyimpan pengaturan")
			return
		}
	}
	if body.TaxLabel != nil {
		if *body.TaxLabel == "" {
			writeError(w, http.StatusBadRequest, "tax_label tidak boleh kosong")
			return
		}
		if err := db.SetSetting(s.DB, "tax_label", *body.TaxLabel); err != nil {
			writeError(w, http.StatusInternalServerError, "gagal menyimpan pengaturan")
			return
		}
	}
	s.GetSettings(w, r)
}

// Health: GET /api/health — publik, untuk cek server hidup.
func (s *Server) Health(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, map[string]string{
		"status": "ok", "service": "salera-backend", "version": "0.1.0",
	})
}
