// Package sse: Server-Sent Events untuk realtime.
// Dapur dan kasir membuka GET /api/events dan tetap terhubung; setiap ada
// pesanan baru / perubahan status / pembayaran, server mengirim event ke
// semua yang sedang terhubung. Satu arah saja (server -> browser), jadi
// lebih sederhana daripada WebSocket untuk kebutuhan ini.
package sse

import (
	"encoding/json"
	"sync"
)

// Event adalah satu pesan SSE: tipe + data JSON.
type Event struct {
	Type string          `json:"type"`
	Data json.RawMessage `json:"data"`
}

// Broker menyimpan daftar pelanggan (subscriber) yang sedang terhubung.
type Broker struct {
	mu   sync.Mutex
	subs map[chan Event]struct{}
}

// NewBroker membuat broker kosong.
func NewBroker() *Broker {
	return &Broker{subs: map[chan Event]struct{}{}}
}

// Publish mengirim event ke semua subscriber. Payload diubah ke JSON di sini.
func (b *Broker) Publish(eventType string, payload any) {
	data, err := json.Marshal(payload)
	if err != nil {
		return
	}
	b.mu.Lock()
	defer b.mu.Unlock()
	for ch := range b.subs {
		// Jangan sampai satu subscriber yang lambat menghambat yang lain:
		// kirim tanpa blokir, lewati kalau channel-nya penuh.
		select {
		case ch <- Event{Type: eventType, Data: data}:
		default:
		}
	}
}

// Subscribe mendaftarkan channel baru dan mengembalikan fungsi unsubscribe.
func (b *Broker) Subscribe() (chan Event, func()) {
	ch := make(chan Event, 16)
	b.mu.Lock()
	b.subs[ch] = struct{}{}
	b.mu.Unlock()
	return ch, func() {
		b.mu.Lock()
		delete(b.subs, ch)
		b.mu.Unlock()
		close(ch)
	}
}
