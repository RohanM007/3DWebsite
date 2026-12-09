import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { CatmullRomCurve3, DoubleSide, MathUtils, Vector3 } from 'three'
import LightRibbon from './LightRibbon'
import { Keepsake, SoftLight } from './MagicDetails'
import { heart, noRaycast, note, star } from './magicShapes'
import { keepsakeRevealDuration, letterOpeningDuration, noEndingTiming } from '../magicTiming'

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
const skySweep = new CatmullRomCurve3([
  [6.6, 0.2, -1.5], [4.3, -0.8, 2.1], [1.4, -1.29, 4.34], [-2.6, -0.91, 3.68],
  [-6.2, -0.18, 0.04], [-5.0, 1.25, -3.4], [-0.65, 1.72, -5.0], [3.9, 1.2, -4.0],
].map((point) => new Vector3(...point)), true)

function setGlow(glow, camera, x, y, z, scale, strength) {
  glow.visible = strength > 0.008
  if (!glow.visible) return
  glow.position.set(x, y, z)
  glow.quaternion.copy(camera.quaternion)
  glow.scale.setScalar(scale)
  glow.material.uniforms.strength.value = strength
}

export function PianoMagic({ progress, chapter, reducedMotion, reading, letterReady, letterFocused, onOpenLetter }) {
  const narrow = useThree(({ size }) => size.width < 600)
  const clock = useRef({ chapter, time: 0 })
  const ribbons = useMemo(() => accentColors.map((_, index) => ({
    current: { head: index ? 0.48 : 0.08, span: 0, width: 0.13, strength: 0, gather: 0, frame: 0, lift: 0, elevation: 2.6, weave: 0 },
  })), [])
  const envelope = useRef(null)
  const towardCamera = useMemo(() => new Vector3(), [])
  const openingTime = useRef(0)
  const sweep = useRef({ head: 0.48, span: 0.48, width: 0.105, strength: 0, scale: 1, rise: 0 })
  const aura = useRef(null)
  const pulse = useRef(null)
  const lights = useRef(null)
  const flourishes = useRef(null)
  const fallingNote = useRef(null)
  const startledStars = useRef(null)
  const reveal = chapter !== 'piano' && chapter !== 'welcome'
  const celebration = chapter === 'yes'
  const opening = chapter === 'opening'
  const declined = chapter === 'no'
  const opened = chapter === 'letter' || celebration || chapter === 'talk' || declined

  function sampleSweep(fraction, point) {
    skySweep.getPoint(((fraction % 1) + 1) % 1, point)
    point.multiplyScalar(sweep.current.scale)
    point.y += sweep.current.rise
    return point
  }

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
    const beat = noEndingTiming.beat / 1000
    const calmAt = noEndingTiming.settle / 1000
    const pausedRibbons = declined && t < beat
    const drift = declined ? 0.28 * smoothstep(t, beat, calmAt) : 1
    const reaction = declined && !reducedMotion && t >= beat && t < calmAt
    fallingNote.current.visible = reaction
    startledStars.current.visible = reaction && t < beat + 0.28
    if (reaction) {
      const elapsed = t - beat
      const fall = smoothstep(elapsed, 0.25, calmAt - beat)
      const glyph = fallingNote.current
      glyph.position.set(-0.95 + 0.15 * fall, 2.55 - fall * 1.05, 0.68)
      glyph.quaternion.copy(camera.quaternion)
      glyph.rotateZ(Math.sin(elapsed * 21) * 0.27 * (1 - fall) - fall * 0.35)
      glyph.material.opacity = 0.86 * (1 - fall)
      startledStars.current.children.forEach((spark) => {
        spark.quaternion.copy(camera.quaternion)
        spark.material.opacity = Math.sin(Math.PI * Math.min(1, elapsed / 0.28)) * 0.65
      })
    }
    openingTime.current = opened || (opening && reducedMotion) ? letterOpeningDuration / 1000 : opening ? t : 0
    const reach = smoothstep(openingTime.current, 0, 0.92)
    const settle = smoothstep(openingTime.current, 2.48, letterOpeningDuration / 1000)
    const closeUp = reach * (1 - 0.67 * settle)
    const blooming = opening && !reducedMotion ? smoothstep(t, 0.23, 1.09) * (1 - smoothstep(t, 1.4, 2.72)) : 0
    const boxTime = reducedMotion || chapter !== 'box' ? keepsakeRevealDuration / 1000 : t
    const drawIn = reveal ? smoothstep(boxTime, 0.25, 2.1) : 0
    const flare = reveal ? smoothstep(boxTime, 0.5, 2.15) * (1 - smoothstep(boxTime, 2.22, 2.83)) : 0
    const rise = reveal ? smoothstep(boxTime, 2.13, 3.85) : 0
    const lift = celebration && !reducedMotion ? smoothstep(t, 0.05, 2.4) * (1 - smoothstep(t, 3.1, 6.8)) : 0
    const expansion = opened ? 1 : opening ? reach + blooming * 0.5 : 0
    const height = 1.52 + 1.48 * rise
    const sway = reducedMotion || declined ? 0 : Math.sin(t * 1.25) * 0.045

    envelope.current.visible = reveal && boxTime >= 2.04
    if (envelope.current.visible) {
      const form = smoothstep(boxTime, 2.04, 2.92)
      envelope.current.position.set(-0.1, height + sway * rise, 0.08)
      towardCamera.copy(camera.position).sub(envelope.current.position).normalize()
      envelope.current.position.addScaledVector(towardCamera, closeUp * (narrow ? 1.62 : 2.25))
      envelope.current.position.y -= reach * (narrow ? 0.74 : 0.59)
      envelope.current.rotation.set(-0.52 + 0.14 * form, -0.44 + 0.15 * form + sway, -0.12)
      envelope.current.quaternion.slerp(camera.quaternion, reach * 0.79)
      envelope.current.rotateZ(-0.075 * reach)
      envelope.current.scale.setScalar(0.12 + 0.88 * form + closeUp * (narrow ? 0.3 : 0.45))
    }

    const glowOrigin = envelope.current.position
    setGlow(aura.current, camera, envelope.current.visible ? glowOrigin.x : -0.13,
      envelope.current.visible ? glowOrigin.y : height + sway, envelope.current.visible ? glowOrigin.z - 0.13 : -0.03,
      1.03 + flare * 0.65 + closeUp * 0.36, flare * 0.85 + rise * (letterFocused ? 0.41 : 0.27) + blooming * 0.12)
    const pulseAge = boxTime - 2.12
    const pulseStrength = reveal && pulseAge > 0 && pulseAge < 0.88 ? Math.sin(Math.PI * pulseAge / 0.88) * (1 - pulseAge) * 0.58 : 0
    setGlow(pulse.current, camera, -0.13, 1.67, 0.09, 0.3 + pulseAge * 2, pulseStrength)
    lights.current.position.set(-0.37, reveal ? height + 0.55 : 1.1, reveal ? 1.12 : 0.45)
    const lighting = reveal ? (declined ? 4.6 : 6) + flare * 13 + blooming * 5 + (celebration ? 3 + lift * 6 : 0)
      : (progress >= 2 && chapter === 'piano' ? 4 + (reducedMotion ? 0 : Math.sin(t * 0.72) * 1.35) : 0)
    lights.current.intensity = reducedMotion ? lighting : damp(lights.current.intensity, lighting, 3.2, delta)

    ribbons.forEach((ribbon, index) => {
      if (pausedRibbons && !reducedMotion) return
      const frame = ribbon.current
      const enabled = chapter === 'piano' ? progress >= index + 1 : reveal
      const target = enabled ? (index ? 0.58 : 0.89) * (reducedMotion ? 0.68 : 1) *
        (reading ? 0.69 : 1) * (declined ? 0.63 : 1) : 0
      const accelerate = reveal ? smoothstep(boxTime, 0.23, 2.1) * (1 - smoothstep(boxTime, 2.16, 3.54)) : 0
      const speed = (index ? 0.068 : 0.086) + accelerate * 0.34 + lift * 0.11
      if (!reducedMotion && enabled) frame.head += speed * delta * drift
      frame.strength = reducedMotion ? target : damp(frame.strength, target, 2.2, delta)
      frame.gather = drawIn
      frame.frame = reducedMotion ? expansion : damp(frame.frame, expansion, 1.68, delta)
      frame.lift = reducedMotion ? 0 : lift
      frame.elevation = reveal ? height - 0.11 + (reducedMotion ? 0 : lift * (narrow ? 1.04 : 1.55)) - frame.frame * 0.57 : 0
      const span = enabled ? (progress === 4 || reveal ? 0.53 + accelerate * 0.21 : index ? 0.34 : 0.41) : 0
      frame.span = reducedMotion ? span : damp(frame.span, span, 1.85, delta)
      frame.weave = progress >= 3 ? 1 : 0
    })

    const wide = sweep.current
    const landscapeStrength = chapter === 'welcome' ? 0.19 : reveal ? 0.27 + blooming * 0.26 : 0.22 + progress * 0.066
    const wideTarget = landscapeStrength * (reading ? 0.42 : 1) * (narrow ? 0.74 : 1)
    wide.strength = reducedMotion ? wideTarget : damp(wide.strength, wideTarget, 1.9, delta)
    wide.scale = (narrow ? 0.78 : 1) + blooming * 0.13
    wide.rise = blooming * 0.6
    wide.span = narrow ? 0.37 : 0.53
    if (!reducedMotion) wide.head += (0.039 + blooming * 0.073) * delta * drift

    flourishes.current.children.forEach((glyph, index) => {
      const interval = reducedMotion ? 0.57 : (t * 0.31 + index * 0.32) % 1
      const shimmer = Math.sin(interval * Math.PI) ** 3
      const active = celebration ? 0.34 + lift * 0.65 : chapter === 'piano' && progress >= 3 ? (reading ? 0.25 : 0.54) : 0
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
      <LightRibbon color="#cda06e" sample={sampleSweep} frame={sweep} />
      {accentColors.map((color, index) => (
        <LightRibbon key={color} color={color} sample={samplers[index]} frame={ribbons[index]} />
      ))}
      <SoftLight glowRef={aura} color="#ffc07a" />
      <SoftLight glowRef={pulse} color="#f9ce91" ring />
      <Keepsake envelopeRef={envelope} openingTime={openingTime} interactive={letterReady}
        focused={letterFocused} onOpen={onOpenLetter} reducedMotion={reducedMotion} />
      <mesh ref={fallingNote} visible={false} scale={0.64} raycast={noRaycast}>
        <shapeGeometry args={[note]} />
        <meshBasicMaterial color="#f5bc78" transparent depthWrite={false} side={DoubleSide} />
      </mesh>
      <group ref={startledStars} visible={false}>
        {[[-1.38, 2.72, 0.69], [-0.57, 2.66, 0.69]].map((position) => (
          <mesh key={position[0]} position={position} scale={0.24} raycast={noRaycast}>
            <shapeGeometry args={[star]} />
            <meshBasicMaterial color="#ffefc9" transparent depthWrite={false} side={DoubleSide} />
          </mesh>
        ))}
      </group>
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
