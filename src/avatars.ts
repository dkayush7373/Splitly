const bgs = ['#ffe7d9', '#e6f2ff', '#ede8ff', '#e5f8ed', '#fff3d6', '#fce7f3']
const skins = ['#f9d2b4', '#f2b892', '#d99364', '#a86942', '#704228', '#fde4d2']
const hairs = ['#232732', '#6b3e26', '#c66d2e', '#e5a93c', '#ff5d1e', '#4b55c4']
const shirts = ['#ff5d1e', '#232732', '#356df2', '#178a50', '#7e4ce0', '#d94862']

export type CartoonSpec = {
  bg: number
  skin: number
  hair: number
  shirt: number
  style: number
  eyes: number
  glasses: boolean
}

export function cartoonUri(s: CartoonSpec) {
  const bg = bgs[s.bg % bgs.length]
  const skin = skins[s.skin % skins.length]
  const hair = hairs[s.hair % hairs.length]
  const shirt = shirts[s.shirt % shirts.length]
  const style = s.style % 5
  const eyes = s.eyes % 3

  const hairBack =
    style === 1
      ? `<circle cx="32" cy="40" r="18" fill="${hair}"/><circle cx="68" cy="40" r="18" fill="${hair}"/>`
      : style === 3
        ? `<rect x="24" y="28" width="52" height="44" rx="22" fill="${hair}"/>`
        : ''

  const hairTop =
    style === 0
      ? `<path d="M26 44c0-17 11-26 24-26s24 9 24 26c-4-9-13-13-24-13s-20 4-24 13z" fill="${hair}"/>`
      : style === 1
        ? `<path d="M25 46c1-16 11-27 25-27s24 11 25 27c-6-10-15-15-25-15s-19 5-25 15z" fill="${hair}"/>`
        : style === 2
          ? `<path d="M26 42l6-17 10 7 8-12 8 12 10-7 6 17c-6-6-14-9-24-9s-18 3-24 9z" fill="${hair}"/>`
          : style === 3
            ? `<path d="M26 45c2-15 11-25 24-25s22 10 24 25c-7-7-14-10-24-10s-17 3-24 10z" fill="${hair}"/>`
            : `<path d="M25 42c2-15 12-24 25-24s23 9 25 24z" fill="${shirt}"/><rect x="23" y="37" width="54" height="7" rx="3.5" fill="#fff" opacity=".35"/>`

  const eyeMarkup =
    eyes === 0
      ? `<circle cx="40" cy="51" r="3.1" fill="#181c24"/><circle cx="60" cy="51" r="3.1" fill="#181c24"/><circle cx="41" cy="50" r="1" fill="#fff"/><circle cx="61" cy="50" r="1" fill="#fff"/>`
      : eyes === 1
        ? `<path d="M36 51q4-4 8 0M56 51q4-4 8 0" stroke="#181c24" stroke-width="2.8" stroke-linecap="round" fill="none"/>`
        : `<circle cx="40" cy="51" r="3.1" fill="#181c24"/><path d="M56 51q4-4 8 0" stroke="#181c24" stroke-width="2.8" stroke-linecap="round" fill="none"/>`

  const glassesMarkup = s.glasses
    ? `<g stroke="#181c24" stroke-width="2.2" fill="none"><rect x="33" y="45" width="14" height="11" rx="4"/><rect x="53" y="45" width="14" height="11" rx="4"/><path d="M47 50h6"/></g>`
    : ''

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${bg}"/>${hairBack}<path d="M20 100c3-18 15-26 30-26s27 8 30 26z" fill="${shirt}"/><rect x="43" y="65" width="14" height="14" rx="7" fill="${skin}"/><circle cx="27" cy="52" r="5.5" fill="${skin}"/><circle cx="73" cy="52" r="5.5" fill="${skin}"/><circle cx="50" cy="50" r="23" fill="${skin}"/><circle cx="36" cy="57" r="3.6" fill="#ff7d7d" opacity=".35"/><circle cx="64" cy="57" r="3.6" fill="#ff7d7d" opacity=".35"/>${eyeMarkup}${glassesMarkup}<path d="M43 61q7 6 14 0" stroke="#181c24" stroke-width="2.6" stroke-linecap="round" fill="none"/>${hairTop}</svg>`
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg)
}

export const cartoonPresets: string[] = [
  { bg: 0, skin: 0, hair: 0, shirt: 0, style: 0, eyes: 0, glasses: false },
  { bg: 1, skin: 2, hair: 1, shirt: 2, style: 1, eyes: 1, glasses: true },
  { bg: 2, skin: 1, hair: 4, shirt: 4, style: 2, eyes: 0, glasses: false },
  { bg: 3, skin: 3, hair: 0, shirt: 3, style: 3, eyes: 2, glasses: false },
  { bg: 4, skin: 0, hair: 3, shirt: 1, style: 4, eyes: 0, glasses: true },
  { bg: 5, skin: 4, hair: 2, shirt: 5, style: 1, eyes: 0, glasses: false },
].map(cartoonUri)

export function randomCartoonAvatar() {
  const pick = (n: number) => Math.floor(Math.random() * n)
  return cartoonUri({
    bg: pick(bgs.length),
    skin: pick(skins.length),
    hair: pick(hairs.length),
    shirt: pick(shirts.length),
    style: pick(5),
    eyes: pick(3),
    glasses: Math.random() < 0.35,
  })
}

export function resizeAvatarFile(file: File, size = 160): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Failed to read image'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Invalid image file'))
      img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d')
        if (!ctx) return reject(new Error('Canvas unavailable'))
        const side = Math.min(img.width, img.height)
        const sx = (img.width - side) / 2
        const sy = (img.height - side) / 2
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size)
        resolve(canvas.toDataURL('image/jpeg', 0.85))
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}
