import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, CubicBezierCurve3, MathUtils, Vector3 } from 'three'
import LightRibbon from './LightRibbon'
import { SoftLight } from './MagicDetails'
import { noRaycast, note } from './magicShapes'

const flight = new CubicBezierCurve3(
  new Vector3(), new Vector3(0.8, 0.48, 0.45),
  new Vector3(-0.48, 1.3, 0.82), new Vector3(0.3, 2.15, 0.35),
)
const flightSample = (t, point) => flight.getPoint(MathUtils.clamp(t, 0, 1), point)
const dustDirections = Array.from({ length: 9 }, (_, index) => {
  const angle = index * 2.39996
  return [Math.cos(angle) * (0.38 + index * 0.022), 0.34 + (index % 3) * 0.16, Math.sin(angle) * 0.45]
})

export default function KeyMagic({ position }) {
  const age = useRef(0)
  const symbol = useRef(null)
  const flare = useRef(null)
  const glow = useRef(null)
  const dust = useRef(null)
  const trail = useRef({ head: 0, span: 0, width: 0.08, strength: 0 })
  const dustPositions = useMemo(() => new Float32Array(dustDirections.length * 3), [])
  const dustOrigin = useMemo(() => new Vector3(), [])

  useFrame(({ camera }, delta) => {
    if (age.current > 2.43) return
    age.current += delta
    const t = age.current
    const flightTime = MathUtils.clamp((t - 0.045) / 1.9, 0, 1)
    const head = Math.min(0.997, flightTime * (2 - flightTime))
    const alpha = MathUtils.smoothstep(t, 0.06, 0.27) * (1 - MathUtils.smoothstep(t, 1.23, 1.95))
    const frame = trail.current
    frame.head = head
    frame.span = Math.min(head, 0.36)
    frame.strength = MathUtils.smoothstep(t, 0.02, 0.18) * (1 - MathUtils.smoothstep(t, 1.2, 2.07))

    const glyph = symbol.current
    flight.getPoint(head, glyph.position)
    glyph.quaternion.copy(camera.quaternion)
    glyph.rotateZ(-0.17 + 0.14 * Math.sin(flightTime * Math.PI))
    glyph.scale.setScalar(0.64 + Math.sin(flightTime * Math.PI * 0.8) * 0.68)
    glyph.material.opacity = alpha
    glyph.visible = alpha > 0.01

    flare.current.visible = t < 0.52
    flare.current.quaternion.copy(camera.quaternion)
    flare.current.scale.setScalar(0.14 + t * 1.12)
    flare.current.material.uniforms.strength.value = 1.25 * (1 - MathUtils.smoothstep(t, 0.035, 0.52))

    glow.current.visible = glyph.visible
    glow.current.position.copy(glyph.position)
    glow.current.position.z -= 0.025
    glow.current.quaternion.copy(camera.quaternion)
    glow.current.scale.setScalar(0.57)
    glow.current.material.uniforms.strength.value = alpha * 0.4

    const dissolve = MathUtils.clamp((t - 1.32) / 1.07, 0, 1)
    dust.current.visible = dissolve > 0 && dissolve < 1
    if (!dust.current.visible) return
    flight.getPoint(0.93, dustOrigin)
    const attribute = dust.current.geometry.attributes.position
    dustDirections.forEach(([x, y, z], index) => attribute.setXYZ(index,
      dustOrigin.x + x * dissolve, dustOrigin.y + y * dissolve, dustOrigin.z + z * dissolve))
    attribute.needsUpdate = true
    dust.current.material.opacity = Math.sin(Math.PI * dissolve) ** 0.75 * 0.65
  }, -0.75)

  return (
    <group position={position}>
      <LightRibbon color="#f4b766" sample={flightSample} frame={trail} />
      <SoftLight color="#ffcc80" glowRef={flare} />
      <SoftLight color="#f5be79" glowRef={glow} />
      <mesh ref={symbol} visible={false} raycast={noRaycast}>
        <shapeGeometry args={[note]} />
        <meshBasicMaterial color="#fff0c9" transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <points ref={dust} visible={false} frustumCulled={false} raycast={noRaycast}>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[dustPositions, 3]} /></bufferGeometry>
        <pointsMaterial color="#f9c883" size={0.028} transparent depthWrite={false} blending={AdditiveBlending} />
      </points>
    </group>
  )
}
