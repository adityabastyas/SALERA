package handlers

import (
	"fmt"
	"net/http"
	"time"
)

// GET /api/events — staf (SSE). Token lewat header Authorization ATAU
// query ?token=, karena EventSource di browser tidak bisa set header.
//
// Contoh di JavaScript:
//
//	const es = new EventSource('/api/events?token=' + token);
//	es.addEventListener('order_created', e => console.log(JSON.parse(e.data)));
//
// Event yang dikirim: order_created, order_status, order_paid, table_cleared.
func (s *Server) Events(w http.ResponseWriter, r *http.Request) {
	// Periksa token dulu (boleh dari header atau query).
	if _, err := s.parseBearer(r); err != nil {
		writeError(w, http.StatusUnauthorized, "login dulu: token tidak ada atau tidak valid")
		return
	}
	flusher, ok := w.(http.Flusher)
	if !ok {
		writeError(w, http.StatusInternalServerError, "server tidak mendukung SSE")
		return
	}
	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache")
	w.Header().Set("Connection", "keep-alive")
	w.WriteHeader(http.StatusOK)
	_, _ = fmt.Fprintf(w, ": terhubung\n\n")
	flusher.Flush()

	ch, unsubscribe := s.Broker.Subscribe()
	defer unsubscribe()

	// Heartbeat tiap 20 detik supaya koneksi tidak dianggap mati.
	heartbeat := time.NewTicker(20 * time.Second)
	defer heartbeat.Stop()

	for {
		select {
		case <-r.Context().Done():
			return // browser menutup koneksi
		case ev := <-ch:
			_, _ = fmt.Fprintf(w, "event: %s\ndata: %s\n\n", ev.Type, string(ev.Data))
			flusher.Flush()
		case <-heartbeat.C:
			_, _ = fmt.Fprintf(w, ": ping\n\n")
			flusher.Flush()
		}
	}
}
