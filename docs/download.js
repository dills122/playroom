// A store-only ZIP writer shared by the reference and Layout Lab.
function downloadZip(files, filename) {
  const encoder = new TextEncoder()
  const headers = [],
    body = []
  let offset = 0,
    total = 0
  const binary = (...parts) =>
    new Uint8Array(
      parts.flatMap(([x, n]) => Array.from({ length: n }, (_, i) => (x >>> (8 * i)) & 255))
    )
  for (const [key, bytes] of Object.entries(files)) {
    const name = encoder.encode(key)
    let crc = -1
    for (const value of bytes) {
      crc ^= value
      for (let n = 0; n < 8; n++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1
    }
    const shared = [
      [20, 2],
      [0x800, 2],
      [0, 2],
      [0, 2],
      [33, 2],
      [~crc, 4],
      [bytes.length, 4],
      [bytes.length, 4],
      [name.length, 2],
      [0, 2],
    ]
    const local = binary([0x04034b50, 4], ...shared)
    const header = binary(
      [0x02014b50, 4],
      [20, 2],
      ...shared,
      [0, 2],
      [0, 2],
      [0, 2],
      [0, 4],
      [offset, 4]
    )
    body.push(local, name, bytes)
    headers.push(header, name)
    offset += local.length + name.length + bytes.length
    total += header.length + name.length
  }
  const n = Object.keys(files).length
  const end = binary([0x06054b50, 4], [0, 4], [n, 2], [n, 2], [total, 4], [offset, 4], [0, 2])
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([...body, ...headers, end], { type: 'application/zip' }))
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 4000)
}
