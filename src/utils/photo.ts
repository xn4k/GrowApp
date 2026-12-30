export const photoLimit = 280_000
export function isPhoto(data: unknown): data is string {
  return (
    typeof data === 'string' &&
    data.length <= photoLimit &&
    /^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+={0,2}$/.test(data)
  )
}

export async function compressPhoto(file: File) {
  if (!['image/jpeg', 'image/webp', 'image/png'].includes(file.type) || file.size > 12 * 1024 ** 2)
    throw new Error('Bitte wähle ein JPEG, PNG oder WebP bis 12 MB.')
  const bitmap = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error()
    for (const edge of [1280, 960, 720, 480]) {
      const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height))
      canvas.width = Math.max(1, Math.round(bitmap.width * scale))
      canvas.height = Math.max(1, Math.round(bitmap.height * scale))
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      const data = canvas.toDataURL('image/jpeg', 0.8)
      if (isPhoto(data)) return data
    }
    throw new Error('Das Foto ist zu groß.')
  } finally {
    bitmap.close()
  }
}

export async function verifyPhoto(data: unknown) {
  if (!isPhoto(data)) throw new Error('Ungültige Fotodaten.')
  const img = new Image()
  img.src = data
  await img.decode()
  if (
    !img.naturalWidth ||
    !img.naturalHeight ||
    Math.max(img.naturalWidth, img.naturalHeight) > 1280
  )
    throw new Error('Ungültiges Fotoformat.')
  return data
}
