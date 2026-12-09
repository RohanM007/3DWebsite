import { useMemo } from 'react'
import { RoundedBox } from '@react-three/drei'
import { AdditiveBlending, Color, Shape } from 'three'
import { heart, noRaycast } from './magicShapes'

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

export function Keepsake({ envelopeRef }) {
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
      <mesh position={[0, 0, 0.096]} scale={1.025} raycast={noRaycast}>
        <shapeGeometry args={[flap]} />
        <meshStandardMaterial color="#bc8743" metalness={0.48} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.008, 0.104]} scale={0.97} raycast={noRaycast}>
        <shapeGeometry args={[flap]} />
        <meshStandardMaterial color="#ffe1aa" roughness={0.57} emissive="#805440" emissiveIntensity={0.15} />
      </mesh>
      {[[-0.61, -0.34, 0], [0.61, -0.34, Math.PI / 2], [0.61, 0.34, Math.PI], [-0.61, 0.34, 3 * Math.PI / 2]].map(([x, y, angle]) => (
        <mesh key={angle} position={[x, y, 0.11]} rotation={[0, 0, angle]} raycast={noRaycast}>
          <shapeGeometry args={[corner]} />
          <meshStandardMaterial color="#b9803d" metalness={0.51} roughness={0.33} />
        </mesh>
      ))}
      <mesh position={[0, -0.075, 0.12]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
        <cylinderGeometry args={[0.133, 0.14, 0.037, 24]} />
        <meshStandardMaterial color="#714052" roughness={0.44} metalness={0.16} />
      </mesh>
      <mesh position={[0, -0.075, 0.143]} raycast={noRaycast}>
        <ringGeometry args={[0.106, 0.114, 24]} />
        <meshStandardMaterial color="#c28d55" metalness={0.38} roughness={0.47} />
      </mesh>
      <mesh position={[0, -0.075, 0.143]} scale={0.28} raycast={noRaycast}>
        <extrudeGeometry args={[heart, { depth: 0.032, bevelEnabled: false, curveSegments: 8 }]} />
        <meshStandardMaterial color="#f4cb88" metalness={0.34} roughness={0.36} />
      </mesh>
    </group>
  )
}
