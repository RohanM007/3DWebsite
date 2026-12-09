import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { CatmullRomCurve3, DoubleSide, MathUtils, Vector3 } from 'three'
import LightRibbon from './LightRibbon'
import { Keepsake, SoftLight } from './MagicDetails'
import { heart, noRaycast, note, star } from './magicShapes'
import { keepsakeRevealDuration } from '../magicTiming'

const { damp, lerp, smoothstep } = MathUtils
const tau = Math.PI * 2
const accentColors = ['#e9a557', '#bca2ea']
const flourishSlots = [0, 1, 2, 3, 4]
const orbits = [
  [[3.08, 0.34, 0.02], [2.24, 0.67, 1.75], [0.22, 0.17, 2.86], [-2.3, -0.3, 1.78],
    [-3.1, 0.1, -0.13], [-2.21, 0.88, -2.15], [0.02, 1.05, -3.2], [2.04, 0.61, -2.24]],
  [[3.2, -0.12, 0.03], [2.41, 0.04, 1.74], [0.17, 0.63, 2.96], [-2.26, 0.68, 1.92],
    [-3.13, 0.27, -0.03], [-2.32, -0.04, -2.12], [-0.05, 0.44, -3.1], [2.16, 0.84, -2.17]],
].map((points) => new CatmullRomCurve3(points.map((point) => new Vector3(...point)), true))

function setGlow(glow, camera, x, y, z, scale, strength) {
  glow.visible = strength > 0.008
  if (!glow.visible) return
  glow.position.set(x, y, z)
  glow.quaternion.copy(camera.quaternion)
  glow.scale.setScalar(scale)
  glow.material.uniforms.strength.value = strength
}

export function PianoMagic({ progress, chapter, reducedMotion }) {
  const narrow = useThree(({ size }) => size.width < 600)
  const clock = useRef({ chapter, time: 0 })
  const ribbons = useMemo(() => accentColors.map((_, index) => ({
    current: { head: index ? 0.48 : 0.08, span: 0, width: 0.13, strength: 0, gather: 0, frame: 0, lift: 0, elevation: 2.6, weave: 0 },
  })), [])
  const envelope = useRef(null)
  const aura = useRef(null)
  const pulse = useRef(null)
  const lights = useRef(null)
  const flourishes = useRef(null)
  const reveal = chapter !== 'piano' && chapter !== 'welcome'
  const celebration = chapter === 'yes'

  const samplers = useMemo(() => ribbons.map((ribbon, index) => (fraction, point) => {
    const state = ribbon.current
    const circle = ((fraction % 1) + 1) % 1
    const angle = fraction * tau
    const radius = 1.26 + state.frame * 1.32 + state.lift * 0.67
    orbits[index].getPoint(circle, point)
    point.y += Math.sin(angle * 2 + index * Math.PI) * state.weave * 0.26
    point.x = lerp(point.x, Math.cos(angle) * radius, state.gather)
    point.z = lerp(point.z, Math.sin(angle) * radius * 0.72, state.gather)
    const coil = Math.sin(angle + index * Math.PI / 3) * (0.25 + state.frame * 0.27)
    point.y = lerp(point.y, state.elevation + coil + state.lift * (0.11 + 0.35 * Math.sin(angle)), state.gather)
    return point
  }), [ribbons])

  useFrame(({ camera }, delta) => {
    const timing = clock.current
    if (timing.chapter !== chapter) {
      timing.chapter = chapter
      timing.time = 0
    }
    timing.time += delta
    const t = timing.time
    const boxTime = reducedMotion || chapter !== 'box' ? keepsakeRevealDuration / 1000 : t
    const drawIn = reveal ? smoothstep(boxTime, 0.25, 2.1) : 0
    const flare = reveal ? smoothstep(boxTime, 0.5, 2.15) * (1 - smoothstep(boxTime, 2.22, 2.83)) : 0
    const rise = reveal ? smoothstep(boxTime, 2.13, 3.85) : 0
    const lift = celebration && !reducedMotion ? smoothstep(t, 0.05, 2.4) * (1 - smoothstep(t, 3.1, 6.8)) : 0
    const expansion = chapter === 'letter' || celebration || chapter === 'talk' ? 1 : 0
    const height = 1.52 + 1.48 * rise
    const sway = reducedMotion ? 0 : Math.sin(t * 1.25) * 0.045

    envelope.current.visible = reveal && boxTime >= 2.04
    if (envelope.current.visible) {
      const form = smoothstep(boxTime, 2.04, 2.92)
      envelope.current.position.set(-0.1, height + sway * rise, 0.08)
      envelope.current.rotation.set(-0.52 + 0.14 * form, -0.44 + 0.15 * form + sway, -0.12)
      envelope.current.scale.setScalar(0.12 + 0.88 * form)
    }

    setGlow(aura.current, camera, -0.13, height + sway, -0.03, 1.03 + flare * 0.65, flare * 0.85 + rise * 0.27)
    const pulseAge = boxTime - 2.12
    const pulseStrength = reveal && pulseAge > 0 && pulseAge < 0.88 ? Math.sin(Math.PI * pulseAge / 0.88) * (1 - pulseAge) * 0.58 : 0
    setGlow(pulse.current, camera, -0.13, 1.67, 0.09, 0.3 + pulseAge * 2, pulseStrength)
    lights.current.position.set(-0.37, reveal ? height + 0.55 : 1.1, reveal ? 1.12 : 0.45)
    const lighting = reveal ? 6 + flare * 13 + (celebration ? 3 + lift * 6 : 0)
      : (progress >= 2 && chapter === 'piano' ? 4 + (reducedMotion ? 0 : Math.sin(t * 0.72) * 1.35) : 0)
    lights.current.intensity = reducedMotion ? lighting : damp(lights.current.intensity, lighting, 3.2, delta)

    ribbons.forEach((ribbon, index) => {
      const frame = ribbon.current
      const enabled = chapter === 'piano' ? progress >= index + 1 : reveal
      const target = enabled ? (index ? 0.58 : 0.89) * (reducedMotion ? 0.68 : 1) : 0
      const accelerate = reveal ? smoothstep(boxTime, 0.23, 2.1) * (1 - smoothstep(boxTime, 2.16, 3.54)) : 0
      const speed = (index ? 0.068 : 0.086) + accelerate * 0.34 + lift * 0.11
      if (!reducedMotion && enabled) frame.head += speed * delta
      frame.strength = reducedMotion ? target : damp(frame.strength, target, 2.2, delta)
      frame.gather = drawIn
      frame.frame = reducedMotion ? expansion : damp(frame.frame, expansion, 1.68, delta)
      frame.lift = reducedMotion ? 0 : lift
      frame.elevation = reveal ? height - 0.11 + (reducedMotion ? 0 : lift * (narrow ? 1.04 : 1.55)) - frame.frame * 0.57 : 0
      const span = enabled ? (progress === 4 || reveal ? 0.53 + accelerate * 0.21 : index ? 0.34 : 0.41) : 0
      frame.span = reducedMotion ? span : damp(frame.span, span, 1.85, delta)
      frame.weave = progress >= 3 ? 1 : 0
    })

    flourishes.current.children.forEach((glyph, index) => {
      const interval = reducedMotion ? 0.57 : (t * 0.31 + index * 0.32) % 1
      const shimmer = Math.sin(interval * Math.PI) ** 3
      const active = celebration ? 0.34 + lift * 0.65 : chapter === 'piano' && progress >= 3 ? 0.54 : 0
      glyph.visible = active > 0 && index < (narrow ? 3 : 5)
      if (!glyph.visible) return
      const fraction = ribbons[index % 2].current.head - 0.11 - 0.03 * index
      samplers[index % 2](fraction, glyph.position)
      glyph.position.y += 0.27 + interval * (celebration ? 0.8 : 0.43)
      glyph.quaternion.copy(camera.quaternion)
      glyph.rotateZ(-0.14 + index * 0.06)
      glyph.material.opacity = active * shimmer
      glyph.scale.setScalar(celebration ? (index % 2 ? 0.94 : 0.36) : 0.56 + interval * 0.21)
    })
  }, -0.75)

  return (
    <group position={[-0.07, 0, 0.43]}>
      <pointLight ref={lights} color="#ffc985" intensity={0} distance={6.5} />
      {accentColors.map((color, index) => (
        <LightRibbon key={color} color={color} sample={samplers[index]} frame={ribbons[index]} />
      ))}
      <SoftLight glowRef={aura} color="#ffc07a" />
      <SoftLight glowRef={pulse} color="#f9ce91" ring />
      <Keepsake envelopeRef={envelope} />
      <group ref={flourishes}>
        {flourishSlots.map((index) => (
          <mesh key={index} visible={false} raycast={noRaycast}>
            <shapeGeometry args={[celebration ? index % 2 ? star : heart : note]} />
            <meshBasicMaterial color={index % 3 === 0 ? '#ffefc9' : '#f5bc78'} side={DoubleSide} transparent depthWrite={false} toneMapped={false} />
          </mesh>
        ))}
      </group>
    </group>
  )
}
