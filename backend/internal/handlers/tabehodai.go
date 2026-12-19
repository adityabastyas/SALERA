package handlers

import (
	"fmt"
	"net/http"
	"time"
)

// Tabehodai: ¥2.000 per orang, 90 menit, tanpa meja, tanpa Tax,
// bayar tunai di awal. Kode SLR-H-001 dan seterusnya.

const tabehodaiPrice = 2000
const tabehodaiMinutes = 90

type TabehodaiSale struct {
	ID             int64  `json:"id"`
	Code           string `json:"code"`
	People         int    `json:"people"`
	PricePerPerson int    `json:"price_per_person"`
	Total          int    `json:"total"`
	AmountPaid     int    `json:"amount_paid"`
	Change         int    `json:"change"`
	StartedAt      string `json:"started_at"`
	EndsAt         string `json:"ends_at"`
	CreatedAt      string `json:"created_at"`
}

// POST /api/tabehodai — staf. Daftar + bayar di awal.
func (s *Server) CreateTabehodai(w http.ResponseWriter, r *http.Request) {
	var body struct {
		People     int `json:"people"`
		AmountPaid int `json:"amount_paid"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	if body.People < 1 || body.People > 100 {
		writeError(w, http.StatusBadRequest, "jumlah orang harus 1-100")
		return
	}
	total := body.People * tabehodaiPrice
	if body.AmountPaid < total {
		writeJSON(w, http.StatusBadRequest, map[string]any{
			"error": "uang kurang", "total": total, "shortfall": total - body.AmountPaid,
		})
		return
	}
	now := time.Now()
	started := now.Format(time.RFC3339)
	ends := now.Add(tabehodaiMinutes * time.Minute).Format(time.RFC3339)
	var count int
	_ = s.DB.QueryRow("SELECT COUNT(*) FROM tabehodai_sales").Scan(&count)
	code := fmt.Sprintf("SLR-H-%03d", count+1)
	res, err := s.DB.Exec(
		`INSERT INTO tabehodai_sales(code, people, price_per_person, total, amount_paid, change_amount, cashier_id, started_at, ends_at, created_at)
		 VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
		code, body.People, tabehodaiPrice, total, body.AmountPaid, body.AmountPaid-total,
		currentUser(r).ID, started, ends, nowStr())
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal menyimpan tabehodai")
		return
	}
	id, _ := res.LastInsertId()
	sale := TabehodaiSale{ID: id, Code: code, People: body.People, PricePerPerson: tabehodaiPrice,
		Total: total, AmountPaid: body.AmountPaid, Change: body.AmountPaid - total,
		StartedAt: started, EndsAt: ends, CreatedAt: nowStr()}
	s.Broker.Publish("tabehodai_created", sale)
	writeJSON(w, http.StatusCreated, sale)
}

// GET /api/tabehodai/active — staf. Yang masih berjalan (belum lewat
// jam selesai), untuk daftar sisa waktu di tab Kasir.
func (s *Server) ListActiveTabehodai(w http.ResponseWriter, r *http.Request) {
	rows, err := s.DB.Query(
		`SELECT id, code, people, price_per_person, total, amount_paid, change_amount, started_at, ends_at, created_at
		 FROM tabehodai_sales WHERE ends_at > ? ORDER BY ends_at`, time.Now().Format(time.RFC3339))
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal membaca tabehodai")
		return
	}
	defer rows.Close()
	out := []TabehodaiSale{}
	for rows.Next() {
		var t TabehodaiSale
		if err := rows.Scan(&t.ID, &t.Code, &t.People, &t.PricePerPerson, &t.Total, &t.AmountPaid, &t.Change, &t.StartedAt, &t.EndsAt, &t.CreatedAt); err == nil {
			out = append(out, t)
		}
	}
	writeJSON(w, http.StatusOK, out)
}
