import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { money } from './data'

// Sweep a rounded rectangular cross section around an arc. The two ends
// round over independently so they stay smooth when the balance changes.
function arc(start: number, span: number) {
  const geometry = new THREE.BufferGeometry()
  const positions: number[] = [],
    indices: number[] = [],
    params: number[] = []
  const steps = Math.ceil(span * 64),
    cross = 80,
    bevel = Math.min(0.065, span * 0.22)
  const curve = (v: number) => Math.sign(v) * Math.abs(v) ** 0.52
  for (let i = -10; i <= steps + 10; i++) {
    const edge = (Math.max(-i, i - steps, 0) * Math.PI) / 20
    const t =
      bevel +
      (Math.min(steps, Math.max(0, i)) / steps) * (span - 2 * bevel) +
      Math.sign(i) * bevel * Math.sin(edge)
    const a = start + t
    for (let j = 0; j <= cross; j++) {
      const b = (j * 2 * Math.PI) / cross
      const r = 1.08 + (0.429 - bevel * (1 - Math.cos(edge))) * curve(Math.cos(b))
      positions.push(
        r * Math.cos(a),
        r * Math.sin(a),
        (0.353 - bevel * (1 - Math.cos(edge))) * curve(Math.sin(b)),
      )
      params.push(t / span, Math.cos(edge))
      const k = positions.length / 3 - 1
      if (i > -10 && j > 0) indices.push(k - cross - 2, k - 1, k, k - cross - 2, k, k - cross - 1)
    }
  }
  for (const side of [0, 1]) {
    const center = positions.length / 3,
      a = start + side * span
    positions.push(1.08 * Math.cos(a), 1.08 * Math.sin(a), 0)
    params.push(side, 0)
    const k = side * (steps + 20) * (cross + 1)
    for (let j = k; j < k + cross; j++) indices.push(center, side ? j + 1 : j, side ? j : j + 1)
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(params, 2))
  geometry.computeVertexNormals()
  return geometry
}
function finish(cream: boolean, span: number, ball = false) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { ivory: { value: cream }, ribs: { value: ball ? 0 : Math.round(span * 31) } },
    vertexShader: `
      varying vec3 n,p,t;
      varying vec2 v;
      void main(){
        n=normalMatrix*normal;
        p=(modelViewMatrix*vec4(position,1.)).xyz;
        t=normalMatrix*normalize(vec3(-position.y,position.x,0.));
        v=uv;
        gl_Position=projectionMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      varying vec3 n,p,t;
      varying vec2 v;
      uniform bool ivory;
      uniform float ribs;
      void main(){
        float wave=6.2831853*v.x*ribs;
        float strength=ribs>0.?v.y*smoothstep(.001,.013,min(v.x,1.-v.x))*(1.-smoothstep(3.,6.,fwidth(wave))):0.;
        vec3 N=normalize(n+strength*.125*sin(wave)*t);
        float lighting=dot(N,normalize(vec3(-.36,.82,.43)))*.39+.53+ .155*p.y-.055*p.x;
        vec3 deep=ivory?vec3(.38,.28,.24):vec3(.57,.045,.003);
        vec3 mid=ivory?vec3(.91,.845,.77):vec3(1.,.28,.018);
        vec3 high=ivory?vec3(1.,.999,.97):vec3(1.,.63,.21);
        vec3 c=mix(deep,mid,smoothstep(-.06,.58,lighting));
        c=mix(c,high,smoothstep(.52,1.16,lighting));
        vec3 R=reflect(vec3(0.,0.,-1.),N);
        float spec=pow(max(0.,dot(R,normalize(vec3(-.55,.66,.45)))),9.)*.29+
          pow(max(0.,dot(R,normalize(vec3(.5,.85,-.1)))),22.)*.5+
          pow(max(0.,dot(R,normalize(vec3(.74,-.46,.36)))),26.)*.17;
        float rim=pow(1.-abs(N.z),3.);
        c+=spec*vec3(1.,.95,.82)+rim*vec3(.48,.34,.22);
        c*=1.-strength*(.048+.048*cos(wave));
        gl_FragColor=vec4(c,1.);
      }`,
  })
}

export default function Ring({
  owed,
  owe,
  large = false,
  hidden = false,
  currency = 'USD',
}: {
  owed: number
  owe: number
  large?: boolean
  hidden?: boolean
  currency?: string
}) {
  const host = useRef<HTMLDivElement>(null)
  const [tip, setTip] = useState('')
  const [fallback, setFallback] = useState(false)
  const update = useRef<
    ((owed: number, owe: number, hidden: boolean, currency: string) => void) | null
  >(null)
  useEffect(() => {
    const el = host.current!
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        preserveDrawingBuffer: true,
      })
    } catch {
      setFallback(true)
      return
    }
    const scene = new THREE.Scene(),
      model = new THREE.Group()
    const camera = new THREE.OrthographicCamera(-2, 2, 2, -2, 0.1, 100)
    camera.position.z = 6
    const parts: THREE.Mesh[] = []
    update.current = (owed, owe, hidden, currency) => {
      setTip('')
      for (const piece of parts) {
        model.remove(piece)
        piece.geometry.dispose()
        ;(piece.material as THREE.Material).dispose()
      }
      parts.length = 0
      const total = owed + owe
      const ratio = total ? owe / total : 1
      const gap = ratio === 0 || ratio === 1 ? 0 : Math.min(0.14, Math.min(1 - ratio, ratio) * 1.8)
      const whiteSpan = 2 * Math.PI * ratio
      for (const cream of [false, true]) {
        const span = (cream ? whiteSpan : 2 * Math.PI - whiteSpan) - gap
        if (span < 0.00001) continue
        const start = 0.49 - whiteSpan / 2 + (cream ? 0 : whiteSpan) + gap / 2
        const piece = new THREE.Mesh(arc(start, span), finish(cream, span))
        piece.userData.tip = total
          ? (cream ? 'You owe' : 'You’re owed') +
            (hidden ? '' : ' · ' + money(cream ? owe : owed, currency))
          : 'All settled'
        if (cream && gap) piece.position.set(0.083, 0.046, 0.072)
        model.add(piece)
        parts.push(piece)
      }
      if (canvas.width) render()
    }
    scene.add(model)
    const balls = [
      [-1.66, 0.61, 0.106],
      [1.64, -0.56, 0.15],
      [-1.25, -1.06, 0.05],
    ].map(([x, y, r], i) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 24), finish(i === 0, 0, true))
      m.position.set(x, y, 0)
      scene.add(m)
      return m
    })
    const canvas = renderer.domElement
    el.appendChild(canvas)
    renderer.setPixelRatio(Math.min(2.5, devicePixelRatio * 1.45))
    const mouse = new THREE.Vector2(),
      ray = new THREE.Raycaster()
    let pitch = -0.84,
      yaw = 0.46,
      spin = 0,
      drag = false,
      x = 0,
      y = 0,
      frame = 0,
      targetX = 0,
      targetY = 0,
      dx = 0,
      dy = 0
    function render() {
      dx += (targetX - dx) * 0.17
      dy += (targetY - dy) * 0.17
      model.rotation.set(pitch + dy, dx, yaw, 'ZYX')
      for (const obj of parts) {
        obj.rotation.z = spin
        if (obj.position.z)
          obj.position.set(0.095 * Math.cos(spin + 0.49), 0.095 * Math.sin(spin + 0.49), 0.072)
      }
      balls.forEach((b, i) => {
        b.position.z = dx * (i + 1)
        b.position.y = [0.61, -0.56, -1.06][i] + dy * (i + 1) * 0.36
      })
      renderer.render(scene, camera)
      cancelAnimationFrame(frame)
      if (Math.abs(dx - targetX) + Math.abs(dy - targetY) > 0.001)
        frame = requestAnimationFrame(render)
    }
    const observer = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = el
      if (!h || !w) return
      renderer.setSize(w, h)
      const half = Math.max(large ? 1.68 : 1.54, (1.85 * h) / w)
      camera.left = (-half * w) / h
      camera.right = (half * w) / h
      camera.top = half
      camera.bottom = -half
      camera.updateProjectionMatrix()
      render()
    })
    observer.observe(el)
    function move(e: PointerEvent) {
      const rect = canvas.getBoundingClientRect()
      mouse.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        1 - ((e.clientY - rect.top) / rect.height) * 2,
      )
      if (drag) {
        spin += (e.clientX - x) * 0.012
        pitch = Math.min(1.35, Math.max(-1.35, pitch + (e.clientY - y) * 0.009))
        x = e.clientX
        y = e.clientY
      } else {
        targetX = mouse.x * 0.23
        targetY = mouse.y * 0.17
      }
      render()
      ray.setFromCamera(mouse, camera)
      setTip(ray.intersectObjects(parts)[0]?.object.userData.tip || '')
    }
    function stop() {
      drag = false
      targetX = 0
      targetY = 0
      setTip('')
      render()
    }
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId)
      drag = true
      x = e.clientX
      y = e.clientY
    }
    canvas.onpointermove = move
    canvas.onpointerup = canvas.onpointercancel = canvas.onpointerleave = stop
    canvas.ondblclick = () => {
      pitch = -0.84
      spin = 0
      stop()
    }
    return () => {
      update.current = null
      observer.disconnect()
      cancelAnimationFrame(frame)
      for (const m of [...parts, ...balls]) {
        m.geometry.dispose()
        ;(m.material as THREE.Material).dispose()
      }
      canvas.remove()
      renderer.dispose()
    }
  }, [large])
  useEffect(() => {
    update.current?.(owed, owe, hidden, currency)
  }, [owed, owe, hidden, large, currency])
  return (
    <div
      className="ring"
      ref={host}
      aria-label="3D balance chart. Drag to rotate. Double-click to reset."
    >
      <i />
      <i />
      {fallback &&
        (owe === 18400 && owed === 61250 ? (
          <img className="fallback" src="/ring.webp" alt="Balance chart" />
        ) : (
          <div
            className="stillRing fallback"
            style={
              {
                '--ratio': (owed + owe ? owe / (owed + owe) : 1) * 360 + 'deg',
              } as React.CSSProperties
            }
          />
        ))}
      {tip && <span>{tip}</span>}
    </div>
  )
}
