import { toDataURL } from 'qrcode'

type QrInput = {
  seller: string
  vat: string
  time: string
  total: string
  vatTotal: string
}

function tlv(tag: number, value: string) {
  const bytes = new TextEncoder().encode(value)
  const size = Math.min(bytes.length, 255)
  const out = new Uint8Array(2 + size)
  out[0] = tag
  out[1] = size
  out.set(bytes.subarray(0, size), 2)
  return out
}

/** Public ZATCA Phase 1 TLV payload: seller, VAT, time, total, VAT amount. */
export function zatcaTlvBase64(input: QrInput) {
  const parts = [
    tlv(1, input.seller),
    tlv(2, input.vat.replace(/\s/g, '')),
    tlv(3, input.time),
    tlv(4, input.total),
    tlv(5, input.vatTotal),
  ]
  const merged = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0))
  let offset = 0
  for (const part of parts) {
    merged.set(part, offset)
    offset += part.length
  }
  let binary = ''
  for (const byte of merged) binary += String.fromCharCode(byte)
  return btoa(binary)
}

export function qrImage(payload: string) {
  return toDataURL(payload, {
    margin: 1,
    width: 220,
    errorCorrectionLevel: 'M',
  })
}
