'use client'

import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import { type RefObject, useEffect, useMemo, useRef } from 'react'
import {
  ExtrudeGeometry,
  Group,
  MathUtils,
  Mesh,
  type MeshStandardMaterial,
  type PerspectiveCamera,
  Shape,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

import { MODEL, STICKERS, artwork } from './files'

/** Seconds for one move. The full version plays once, then quick ones for fast browsing. */
const SECONDS = { first: 0.45, after: 0.25 }
/** The share of a move spent flying to the slot; the rest is the drop into it. */
const FLIGHT = 0.55
/** A waiting cartridge holds here until the last one is out of the slot. */
const WAIT = 0.3

const CAMERA_DISTANCE = 1800
const GREY = {
  shell: '#a89984',
  console: '#bdae93',
  back: '#a89984',
  dark: '#1d2021',
  detail: '#7c6f64',
}

// Sizes below are in cartridge widths. The page sets the console to 2.6 wide and 0.6 as tall.
const CART_HEIGHT = 1.0376
const WIDTH = 2.6
const HEIGHT = WIDTH * 0.6
const SLOT = { width: 1.04, depth: 0.14 }
const BACK = 0.12
const FRONT = 0.2
const FACE = SLOT.depth / 2 + FRONT
const SHOWING = 0.4
/** The tab sticks out on the right, so the cartridge sits a little off to stay centred in the slot. */
const TAB_OFFSET = 0.0225
const IN_SLOT = new Vector3(TAB_OFFSET, HEIGHT / 2 + CART_HEIGHT * (SHOWING - 0.5), 0)
const ABOVE_SLOT = new Vector3(TAB_OFFSET, HEIGHT / 2 + CART_HEIGHT * 0.6, 0)

const roundedBox = (
  left: number,
  bottom: number,
  width: number,
  height: number,
  depth: number,
  z: number,
  [bottomLeft, bottomRight]: [number, number],
) => {
  const right = left + width
  const top = bottom + height
  const corner = 0.06
  const shape = new Shape()
    .moveTo(left + bottomLeft, bottom)
    .lineTo(right - bottomRight, bottom)
    .quadraticCurveTo(right, bottom, right, bottom + bottomRight)
    .lineTo(right, top - corner)
    .quadraticCurveTo(right, top, right - corner, top)
    .lineTo(left + corner, top)
    .quadraticCurveTo(left, top, left, top - corner)
    .lineTo(left, bottom + bottomLeft)
    .quadraticCurveTo(left, bottom, left + bottomLeft, bottom)
  return new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 8 }).translate(
    0,
    0,
    z,
  )
}

/** Four flat shapes extruded in code. The gap they leave in the middle is the real slot. */
const consoleParts = () => {
  const side = (WIDTH - SLOT.width) / 2
  const base = -HEIGHT / 2
  const z = SLOT.depth / 2
  return [
    roundedBox(-WIDTH / 2, base, WIDTH, HEIGHT, BACK, -z - BACK, [0.3, 0.3]),
    roundedBox(-WIDTH / 2, base, side, HEIGHT, SLOT.depth, -z, [0.3, 0.01]),
    roundedBox(WIDTH / 2 - side, base, side, HEIGHT, SLOT.depth, -z, [0.01, 0.3]),
    roundedBox(-WIDTH / 2, base, WIDTH, HEIGHT - 0.05, FRONT, z, [0.3, 0.3]),
  ]
}

type SceneProps = {
  ids: string[]
  open?: string
  hovered: string | null
  rowRef: RefObject<HTMLUListElement | null>
  consoleRef: RefObject<HTMLDivElement | null>
  onReady: (ready: boolean) => void
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const Stage = ({ ids, open, hovered, rowRef, consoleRef, onReady }: SceneProps) => {
  const invalidate = useThree((state) => state.invalidate)
  const canvas = useThree((state) => state.gl.domElement)
  const model = useLoader(GLTFLoader, MODEL)
  const textures = useLoader(TextureLoader, [...ids.map(artwork), ...STICKERS])
  const parts = useMemo(() => consoleParts(), [])
  const geometry = useMemo(() => {
    const find = (name: string) => (model.scene.getObjectByName(name) as Mesh).geometry
    return { front: find('Front'), shell: find('Shell') }
  }, [model])

  const consoleGroup = useRef<Group>(null)
  const carts = useRef<(Group | null)[]>([])
  const screens = useRef<(Mesh | null)[]>([])
  const motion = useRef({
    // A shared ?open= link starts with the cartridge already in
    progress: ids.map((id) => Number(id === open)),
    fade: ids.map((id) => Number(!open || id === open)),
    lift: ids.map(() => 0),
    consoleY: undefined as number | undefined,
    bump: 0,
    bumpSpeed: 0,
    landed: !!open,
  })

  useEffect(() => {
    onReady(true)
    return () => onReady(false)
  }, [onReady])

  useEffect(() => invalidate(), [open, hovered, invalidate])

  useEffect(() => {
    const wake = () => invalidate()
    // React can hide the canvas while something loads; this fires when it shows up again
    const shown = new ResizeObserver(wake)
    shown.observe(canvas)
    // Capture, so the row's own sideways scroll counts too
    window.addEventListener('scroll', wake, { passive: true, capture: true })
    window.addEventListener('resize', wake)
    return () => {
      shown.disconnect()
      window.removeEventListener('scroll', wake, { capture: true })
      window.removeEventListener('resize', wake)
    }
  }, [invalidate, canvas])

  useFrame(({ camera, gl, clock }, elapsed) => {
    const device = consoleGroup.current
    const slots = rowRef.current?.children
    if (!device || !slots || !consoleRef.current) return

    const still = reducedMotion()
    const delta = Math.min(elapsed, 1 / 30)
    const m = motion.current
    const view = gl.domElement.getBoundingClientRect()
    if (!view.width) return // hidden, so there is nothing to measure yet
    let moving = false

    // One unit is one CSS pixel at z = 0, so page rectangles can be used directly
    const lens = camera as PerspectiveCamera
    lens.position.set(0, 0, CAMERA_DISTANCE)
    lens.fov = MathUtils.radToDeg(2 * Math.atan(view.height / 2 / CAMERA_DISTANCE))
    lens.updateProjectionMatrix()
    const toScene = (rect: DOMRect) =>
      new Vector3(
        rect.left + rect.width / 2 - view.left - view.width / 2,
        view.height / 2 - (rect.top + rect.height / 2 - view.top),
        0,
      )

    // Console: follows its page element with a little weight, and dips when a cartridge lands
    const box = consoleRef.current.getBoundingClientRect()
    const unit = box.width / WIDTH
    const target = toScene(box)
    const follow = still ? target.y : MathUtils.damp(m.consoleY ?? target.y, target.y, 16, delta)
    m.consoleY = Math.abs(follow - target.y) < 0.2 ? target.y : follow
    moving ||= m.consoleY !== target.y
    m.bumpSpeed += (-900 * m.bump - 32 * m.bumpSpeed) * delta
    m.bump += m.bumpSpeed * delta
    if (Math.abs(m.bump) + Math.abs(m.bumpSpeed) < 0.02) m.bump = m.bumpSpeed = 0
    moving ||= m.bump !== 0
    device.position.set(target.x, m.consoleY + m.bump * unit, 0)
    device.rotation.x = 0.14
    device.scale.setScalar(unit)
    device.updateMatrixWorld()

    const step = delta / (m.landed ? SECONDS.after : SECONDS.first)
    ids.forEach((id, i) => {
      const cart = carts.current[i]
      const slot = slots[i]?.getBoundingClientRect()
      if (!cart || !slot) return

      const slotTaken = m.progress.some((other, j) => j !== i && other > FLIGHT)
      const goal = id === open ? (slotTaken ? WAIT : 1) : 0
      const before = m.progress[i]
      const now = still ? Number(id === open) : before + MathUtils.clamp(goal - before, -step, step)
      m.progress[i] = now
      moving ||= now !== Number(id === open)
      if (now === 1 && before < 1) {
        m.landed = true
        if (!still) m.bumpSpeed = -1.6
      }

      const visible = !open || id === open || now > 0 ? 1 : 0
      const smooth = (from: number, to: number) => {
        const next = still ? to : MathUtils.damp(from, to, 14, delta)
        if (Math.abs(next - to) < 0.004) return to
        moving = true
        return next
      }
      m.fade[i] = smooth(m.fade[i], visible)
      m.lift[i] = smooth(m.lift[i], hovered === id && !open ? 1 : 0)

      const flight = MathUtils.smootherstep(now, 0, FLIGHT)
      const drop = MathUtils.clamp((now - FLIGHT) / (1 - FLIGHT), 0, 1) ** 2
      const time = still ? 0 : clock.elapsedTime
      const above = device.localToWorld(ABOVE_SLOT.clone())
      const inside = device.localToWorld(IN_SLOT.clone())

      const home = toScene(slot)
      home.y += Math.sin(time * 1.3 + i * 1.4) * slot.width * 0.025 + m.lift[i] * slot.width * 0.08
      home.y -= (1 - m.fade[i]) * slot.width * 0.15
      cart.position.copy(home).lerp(above, flight).lerp(inside, drop)
      cart.position.z += Math.sin(flight * Math.PI) * unit * 0.6
      cart.rotation.set(
        device.rotation.x * flight,
        (1 - flight) * (Math.sin(time * 0.9 + i) * 0.1 - 0.28 + m.lift[i] * 0.28),
        0,
      )
      cart.scale.setScalar(MathUtils.lerp(slot.width, unit, flight) * (1 + m.lift[i] * 0.04))
      cart.visible = m.fade[i] > 0
      cart.traverse((child) => {
        if (child instanceof Mesh) (child.material as MeshStandardMaterial).opacity = m.fade[i]
      })

      const screen = screens.current[i]
      if (screen) screen.visible = now === 1
    })

    // Only the floating row needs constant frames; with a cartridge in, drawing stops until it's needed
    if (moving || (!open && !still && window.scrollY < view.height)) invalidate()
  })

  return (
    <>
      <ambientLight intensity={1.9} />
      <directionalLight position={[-600, 900, 1200]} intensity={1.7} />

      <group ref={consoleGroup}>
        {parts.map((part, i) => (
          <mesh key={i} geometry={part}>
            <meshStandardMaterial color={i ? GREY.console : GREY.back} roughness={0.8} />
          </mesh>
        ))}
        {/* The dark inside of the slot */}
        <mesh position={[0, HEIGHT / 2 - 0.2, 0.003 - SLOT.depth / 2]}>
          <planeGeometry args={[SLOT.width, 0.4]} />
          <meshBasicMaterial color={GREY.dark} />
        </mesh>
        <mesh position={[0, -0.12, FACE + 0.004]}>
          <planeGeometry args={[1.24, 0.94]} />
          <meshStandardMaterial color={GREY.dark} roughness={0.4} />
        </mesh>
        {ids.map((id, i) => (
          <mesh
            key={id}
            ref={(mesh) => {
              screens.current[i] = mesh
            }}
            position={[0, -0.12, FACE + 0.008]}
            visible={false}
          >
            <planeGeometry args={[0.83, 0.86]} />
            <meshBasicMaterial map={textures[i]} map-colorSpace={SRGBColorSpace} />
          </mesh>
        ))}
        <mesh position={[-0.96, -0.02, FACE]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.17, 0.17, 0.08, 32]} />
          <meshStandardMaterial color={GREY.detail} roughness={0.7} />
        </mesh>
        {[-0.1, 0.1].map((x) => (
          <mesh key={x} position={[0.96 + x, x * 0.9, FACE]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.09, 0.09, 0.08, 24]} />
            <meshStandardMaterial color={GREY.detail} roughness={0.7} />
          </mesh>
        ))}
        {STICKERS.map((file, i) => (
          <mesh
            key={file}
            position={[i ? 0.95 : -0.92, i ? -0.42 : 0.42, FACE + 0.004]}
            rotation-z={i ? 0.18 : -0.22}
          >
            <planeGeometry args={[0.42, 0.42]} />
            <meshStandardMaterial
              map={textures[ids.length + i]}
              map-colorSpace={SRGBColorSpace}
              transparent
              roughness={0.9}
            />
          </mesh>
        ))}
      </group>

      {ids.map((id, i) => (
        <group
          key={id}
          ref={(group) => {
            carts.current[i] = group
          }}
        >
          <mesh geometry={geometry.shell}>
            <meshStandardMaterial color={GREY.shell} roughness={0.8} transparent />
          </mesh>
          <mesh geometry={geometry.front}>
            <meshStandardMaterial
              map={textures[i]}
              map-colorSpace={SRGBColorSpace}
              map-anisotropy={8}
              roughness={1}
              transparent
            />
          </mesh>
        </group>
      ))}
    </>
  )
}

export const Scene = (props: SceneProps) => (
  <Canvas
    flat
    dpr={[1, 2]}
    frameloop="demand"
    camera={{ near: 200, far: 4000, position: [0, 0, CAMERA_DISTANCE] }}
    style={{ pointerEvents: 'none' }}
  >
    <Stage {...props} />
  </Canvas>
)
