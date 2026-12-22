import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, MeshTransmissionMaterial, RoundedBox } from '@react-three/drei'
import { useEffect, useMemo, useRef, type RefObject } from 'react'
import * as THREE from 'three'
import { copy } from '../content'

type SceneProps = {
  progress: RefObject<number>
  active: boolean
  liquid: string
  text: string
  ready: () => void
}

const ease = (value: number, from: number, to: number) => {
  const part = THREE.MathUtils.clamp((value - from) / (to - from), 0, 1)
  return part * part * (3 - 2 * part)
}

function Bottle({ progress, active, liquid, text, ready }: SceneProps) {
  const bottle = useRef<THREE.Group>(null!)
  const cap = useRef<THREE.Group>(null!)
  const mist = useRef<THREE.Points>(null!)
  const surface = useRef<THREE.Mesh>(null!)
  const label = useRef<THREE.MeshBasicMaterial>(null!)
  const title = useRef<THREE.MeshBasicMaterial>(null!)
  const fluid = useRef<THREE.MeshPhysicalMaterial>(null!)
  const pointer = useRef(new THREE.Vector2())
  const color = useMemo(() => new THREE.Color(liquid), [liquid])
  const { camera, viewport, size, invalidate } = useThree()
  const compact = size.width < 768
  const labelTexture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 768
    canvas.height = 384
    const ctx = canvas.getContext('2d')!
    ctx.textAlign = 'center'
    ctx.fillStyle = '#F2EBDD'
    ctx.font = '400 78px "Cormorant Garamond", Georgia, serif'
    ctx.fillText(copy.brand, 384, 188)
    ctx.globalAlpha = 0.6
    ctx.fillStyle = '#E0B46C'
    ctx.fillRect(304, 218, 160, 2)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    return texture
  }, [])
  const titleTexture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 2048
    canvas.height = 430
    const ctx = canvas.getContext('2d')!
    ctx.font = '400 360px "Cormorant Garamond", Georgia'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#ffffff'
    ctx.fillText(copy.brand, 1024, 239, 1980)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    return texture
  }, [])
  const particles = useMemo(() => Float32Array.from({ length: 288 }, (_, i) => {
    const p = Math.floor(i / 3)
    const a = p * 2.39996
    return [Math.cos(a) * (0.2 + p % 17 / 22), (p % 31) / 26, Math.sin(a) * (0.15 + p % 13 / 24)][i % 3]
  }), [])
  const wave = useMemo(() => {
    const plane = new THREE.PlaneGeometry(1.48, 0.55, 22, 8)
    plane.rotateX(-Math.PI / 2)
    return plane
  }, [])

  useEffect(() => {
    if (active) invalidate()
  }, [active, invalidate])
  useEffect(() => {
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      pointer.current.set(event.clientX / innerWidth * 2 - 1, 1 - event.clientY / innerHeight * 2)
    }
    const reset = () => pointer.current.set(0, 0)
    window.addEventListener('pointermove', move)
    document.documentElement.addEventListener('pointerleave', reset)
    return () => {
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', reset)
    }
  }, [])
  useEffect(() => () => {
    labelTexture.dispose()
    titleTexture.dispose()
    wave.dispose()
  }, [labelTexture, titleTexture, wave])

  const firstFrame = useRef(true)
  useFrame(({ clock }, dt) => {
    if (!active) return
    const t = progress.current
    const open = ease(t, 0.2, 0.35) * (1 - ease(t, 0.90, 0.982))
    const closeup = ease(t, 0.35, 0.48) * (1 - ease(t, 0.88, 1))
    const heart = ease(t, 0.55, 0.61) * (1 - ease(t, 0.72, 0.78))
    const base = ease(t, 0.75, 0.82) * (1 - ease(t, 0.90, 1))
    const seconds = clock.elapsedTime
    // A full reveal passes through the back at 180° and settles on the front again.
    const rotation = ease(t, 0, 0.2) * Math.PI + ease(t, 0.22, 0.42) * Math.PI
    const tilt = THREE.MathUtils.degToRad(8) / Math.max(1, pointer.current.length())
    bottle.current.rotation.x = THREE.MathUtils.damp(bottle.current.rotation.x, pointer.current.y * tilt, 5, dt)
    bottle.current.rotation.y = rotation + THREE.MathUtils.damp(bottle.current.rotation.y - rotation, pointer.current.x * tilt, 13, dt)
    bottle.current.position.x = 0
    bottle.current.position.y = -0.10 - open * 0.52
    bottle.current.scale.setScalar(compact ? 0.74 : 1)
    camera.position.z = 7.1 - closeup * (compact ? 0.45 : 0.72)
    cap.current.position.y = 1.27 + open * (0.46 + Math.sin(seconds * 1.9) * 0.04)
      - Math.sin(ease(t, .978, 1) * Math.PI * 2) * 0.025
    cap.current.rotation.z = open * Math.sin(seconds * 1.2) * 0.11
    mist.current.position.y = 1.12 + ((seconds * 0.24) % 0.6)
    mist.current.rotation.y = seconds * .3
    const mistMaterial = mist.current.material as THREE.PointsMaterial
    mistMaterial.opacity = open * (1 - ease(t, 0.40, 0.59)) * .45
    title.current.opacity = 1 - ease(t, 0, 0.17)
    fluid.current.color.lerp(color, 1 - Math.exp(-7 * dt))
    fluid.current.emissive.copy(fluid.current.color)
    fluid.current.emissiveIntensity = .10 + heart * .40
    label.current.opacity = 1 - base * .22
    const glass = (bottle.current.getObjectByName('glass') as THREE.Mesh | undefined)?.material as THREE.MeshPhysicalMaterial | undefined
    if (glass) glass.envMapIntensity = 1.05 - base * .78
    const positions = surface.current.geometry.attributes.position
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i)
      const z = positions.getZ(i)
      const edge = Math.max(0, 1 - Math.abs(x) / .74) * Math.max(0, 1 - Math.abs(z) / .275)
      positions.setY(i, Math.sin(x * 5 + seconds * 1.45) * .03 * edge)
    }
    positions.needsUpdate = true
    surface.current.geometry.computeVertexNormals()
    if (firstFrame.current) {
      firstFrame.current = false
      ready()
    }
    invalidate()
  })
  const view = viewport.getCurrentViewport(camera, [0, 0, -2.2], size)
  const titleWidth = Math.min(view.width * 1.02, view.height * 2.83)

  return (
    <>
      <ambientLight intensity={0.48} />
      <directionalLight position={[3, 5, 4]} intensity={1.6} color="#F2EBDD" />
      <directionalLight position={[-3, 2, -2]} intensity={0.95} color="#C8893B" />
      <Environment resolution={256}>
        <Lightformer position={[-3, 1, 2]} rotation={[0, Math.PI / 3, 0]} scale={[2.4, 7, 1]} intensity={4.2} />
        <Lightformer position={[3, 0.5, 1]} rotation={[0, -Math.PI / 2, 0]} scale={[1.4, 6, 1]} color="#D69C4E" intensity={3.6} />
        <Lightformer position={[0, 5, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[7, 2.5, 1]} intensity={3.0} />
        <Lightformer position={[0, 1.4, -3]} scale={[5, 3, 1]} color="#F2EBDD" intensity={1.35} />
        <Lightformer position={[0, -3, 1]} rotation={[-Math.PI / 2, 0, 0]} scale={[4, 2, 1]} intensity={0.65} />
      </Environment>
      <mesh position={[0, 0.23, -2.2]}>
        <planeGeometry args={[titleWidth, titleWidth * 430 / 2048]} />
        <meshBasicMaterial ref={title} map={titleTexture} color={text} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <group ref={bottle}>
        <RoundedBox name="glass" args={[1.72, 2.35, 0.81]} radius={0.18} smoothness={4}>
          <MeshTransmissionMaterial samples={compact ? 4 : 6} resolution={compact ? 192 : 384}
            thickness={0.18} roughness={0.05} chromaticAberration={0.018} anisotropicBlur={0.04} ior={1.28} />
        </RoundedBox>
        <RoundedBox args={[1.48, 1.21, 0.55]} position={[0, -.45, 0]} radius={0.096} smoothness={4}>
          <meshPhysicalMaterial ref={fluid} color={liquid} metalness={0.04} roughness={0.08} clearcoat={1} clearcoatRoughness={0.05} />
        </RoundedBox>
        <mesh ref={surface} geometry={wave} position={[0, .157, 0]}>
          <meshPhysicalMaterial color={liquid} metalness={0.04} roughness={0.08} clearcoat={1} />
        </mesh>
        <mesh position={[0, 1.18, 0]}>
          <cylinderGeometry args={[.26, .31, .30, 32]} />
          <meshStandardMaterial color="#6F675C" metalness={.85} roughness={.24} />
        </mesh>
        <group ref={cap} position={[0, 1.27, 0]}>
          <mesh position={[0, .26, 0]}>
            <cylinderGeometry args={[.398, .414, .55, 56]} />
            <meshStandardMaterial color="#25201B" metalness={.84} roughness={.27} />
          </mesh>
          {[0.012, .041, .506].map((y) => (
            <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[.403, .012, 8, 48]} />
              <meshStandardMaterial color="#C8893B" metalness={.82} roughness={.27} />
            </mesh>
          ))}
        </group>
        <mesh position={[0, -0.09, .417]}>
          <planeGeometry args={[1.44, .72]} />
          <meshBasicMaterial ref={label} map={labelTexture} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-1} />
        </mesh>
        <points ref={mist}>
          <bufferGeometry><bufferAttribute attach="attributes-position" args={[particles, 3]} /></bufferGeometry>
          <pointsMaterial color="#F2EBDD" size={.028} opacity={0} transparent depthWrite={false} />
        </points>
      </group>
    </>
  )
}

export default function BottleScene(props: SceneProps) {
  return (
    <Canvas dpr={[1, 1.5]} frameloop="demand" camera={{ position: [0, 0, 7.1], fov: 36 }}
      style={{ pointerEvents: 'none' }}
      gl={{ alpha: true, powerPreference: 'low-power', antialias: true }}>
      <Bottle {...props} />
    </Canvas>
  )
}
