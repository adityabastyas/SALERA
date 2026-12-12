import { useState } from 'react'
import { photoForMenu } from '../api/menuPhotos.js'

// Foto menu. Kalau file fotonya belum disalin ke public/menu-photos,
// tampilkan placeholder berisi huruf awal nama menu, bukan gambar rusak.
export default function MenuPhoto({ menu }) {
  const [failed, setFailed] = useState(false)
  const src = photoForMenu(menu)

  if (!src || failed) {
    return (
      <div className="menu-photo menu-photo--placeholder" aria-hidden="true">
        <span>{menu.name.charAt(0)}</span>
      </div>
    )
  }

  return (
    <img
      className="menu-photo"
      src={src}
      alt={`Foto ${menu.name}`}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  )
}
