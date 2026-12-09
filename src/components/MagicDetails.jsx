import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox, useCursor } from '@react-three/drei'
import { AdditiveBlending, Color, DoubleSide, MathUtils, Shape } from 'three'
import { heart, noRaycast } from './magicShapes'
import { letterOpeningDuration } from '../magicTiming'

const glowVertex = `
  varying vec2 glowUv;
  void main() {
    glowUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const glowFragment = `
  varying vec2 glowUv;
  uniform vec3 tint;
  uniform float strength;
  uniform float ring;
  void main() {
    float radius = length(glowUv - 0.5) * 2.0;
    float bell = pow(max(0.0, 1.0 - radius), 2.6);
    float crest = (radius - 0.63) * 11.0;
    float pulse = exp(-crest * crest) * 0.56;
    gl_FragColor = vec4(tint, strength * mix(bell, pulse, ring));
    #include <colorspace_fragment>
  }
`

export function SoftLight({ glowRef, color, ring = false }) {
  const uniforms = useMemo(() => ({
    tint: { value: new Color(color) },
    strength: { value: 0 },
    ring: { value: Number(ring) },
  }), [color, ring])

  return (
    <mesh ref={glowRef} visible={false} raycast={noRaycast}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial uniforms={uniforms} vertexShader={glowVertex} fragmentShader={glowFragment}
        transparent depthWrite={false} blending={AdditiveBlending} />
    </mesh>
  )
}

const flap = new Shape()
flap.moveTo(-0.64, 0.37)
flap.quadraticCurveTo(-0.55, 0.19, -0.05, -0.11)
flap.quadraticCurveTo(0, -0.14, 0.05, -0.11)
flap.quadraticCurveTo(0.55, 0.19, 0.64, 0.37)
flap.closePath()

const corner = new Shape()
corner.moveTo(0, 0.15)
corner.quadraticCurveTo(0.045, 0.106, 0.16, 0)
corner.quadraticCurveTo(0.055, 0.018, 0.025, 0.035)
corner.closePath()

export function Keepsake({ envelopeRef, openingTime, interactive, focused, onOpen, reducedMotion }) {
  const [hovered, setHovered] = useState(false)
  const lid = useRef(null)
  const paper = useRef(null)
  const wax = useRef(null)
  useCursor(interactive && hovered)

  useFrame((_, delta) => {
    const time = openingTime.current
    const flapOpen = MathUtils.smoothstep(time, 0.72, 1.68)
    const letterRise = MathUtils.smoothstep(time, 1.37, 2.42)
    const sealGlow = MathUtils.smoothstep(time, 0.1, 0.56) * (1 - MathUtils.smoothstep(time, 0.81, 1.58))
    lid.current.rotation.x = -Math.PI * 0.86 * flapOpen
    paper.current.visible = letterRise > 0.015
    paper.current.position.set(0, -0.04 + 0.84 * letterRise, 0.078 + 0.13 * letterRise)
    paper.current.rotation.x = -0.27 * (1 - letterRise)
    const halo = sealGlow * 1.18 + (interactive && (focused || hovered) ? 0.36 : 0.075)
    wax.current.emissiveIntensity = reducedMotion ? halo : MathUtils.damp(wax.current.emissiveIntensity, halo, 8, delta)
    if (time >= letterOpeningDuration / 1000) wax.current.emissiveIntensity = 0.085
  }, -0.5)

  return (
    <group ref={envelopeRef} visible={false}>
      <RoundedBox args={[1.43, 0.88, 0.12]} radius={0.045} smoothness={2} raycast={noRaycast}>
        <meshStandardMaterial color="#a56530" metalness={0.58} roughness={0.29} />
      </RoundedBox>
      <RoundedBox args={[1.36, 0.81, 0.047]} position={[0, 0, 0.053]} radius={0.02} smoothness={2} raycast={noRaycast}>
        <meshStandardMaterial color="#e6b96e" metalness={0.36} roughness={0.36} emissive="#59351e" emissiveIntensity={0.25} />
      </RoundedBox>
      <RoundedBox args={[1.29, 0.74, 0.025]} position={[0, 0, 0.077]} radius={0.012} smoothness={2} raycast={noRaycast}>
        <meshStandardMaterial color="#e8c995" roughness={0.77} />
      </RoundedBox>
      <group ref={paper} visible={false}>
        <RoundedBox args={[1.08, 0.66, 0.035]} radius={0.013} smoothness={2} raycast={noRaycast}>
          <meshStandardMaterial color="#fff0d2" roughness={0.72} />
        </RoundedBox>
        <RoundedBox args={[1.045, 0.255, 0.019]} position={[0, -0.17, 0.022]} radius={0.007} smoothness={1} raycast={noRaycast}>
          <meshStandardMaterial color="#ebd3a6" roughness={0.78} />
        </RoundedBox>
        <mesh position={[0, 0.095, 0.021]} scale={0.33} raycast={noRaycast}>
          <shapeGeometry args={[heart]} />
          <meshStandardMaterial color="#b48148" roughness={0.6} />
        </mesh>
      </group>
      <group ref={lid} position={[0, 0.37, 0.11]}>
        <group position={[0, -0.37, 0]}>
          <mesh position={[0, 0, -0.014]} scale={1.025} raycast={noRaycast}>
            <shapeGeometry args={[flap]} />
            <meshStandardMaterial color="#bc8743" metalness={0.48} roughness={0.4} side={DoubleSide} />
          </mesh>
          <mesh position={[0, 0.008, -0.006]} scale={0.97} raycast={noRaycast}>
            <shapeGeometry args={[flap]} />
            <meshStandardMaterial color="#ffe1aa" roughness={0.57} emissive="#805440" emissiveIntensity={0.15} side={DoubleSide} />
          </mesh>
          <mesh position={[0, -0.075, 0.01]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
            <cylinderGeometry args={[0.133, 0.14, 0.037, 24]} />
            <meshStandardMaterial ref={wax} color="#9c5c35" roughness={0.39} metalness={0.31} emissive="#ffb658" />
          </mesh>
          <mesh position={[0, -0.075, 0.033]} raycast={noRaycast}>
            <ringGeometry args={[0.106, 0.114, 24]} />
            <meshStandardMaterial color="#c28d55" metalness={0.38} roughness={0.47} />
          </mesh>
          <mesh position={[0, -0.075, 0.033]} scale={0.28} raycast={noRaycast}>
            <extrudeGeometry args={[heart, { depth: 0.032, bevelEnabled: false, curveSegments: 8 }]} />
            <meshStandardMaterial color="#f4cb88" metalness={0.34} roughness={0.36} />
          </mesh>
        </group>
      </group>
      {[[-0.61, -0.34, 0], [0.61, -0.34, Math.PI / 2], [0.61, 0.34, Math.PI], [-0.61, 0.34, 3 * Math.PI / 2]].map(([x, y, angle]) => (
        <mesh key={angle} position={[x, y, 0.11]} rotation={[0, 0, angle]} raycast={noRaycast}>
          <shapeGeometry args={[corner]} />
          <meshStandardMaterial color="#b9803d" metalness={0.51} roughness={0.33} />
        </mesh>
      ))}
      {interactive && (
        <mesh position={[0, 0, 0.13]}
          onPointerOver={(event) => { event.stopPropagation(); setHovered(true) }}
          onPointerOut={() => setHovered(false)}
          onClick={(event) => {
            if (event.delta > 8) return
            event.stopPropagation()
            setHovered(false)
            onOpen()
          }}>
          <boxGeometry args={[1.96, 1.34, 0.3]} />
          <meshBasicMaterial colorWrite={false} depthWrite={false} />
        </mesh>
      )}
    </group>
  )
}
