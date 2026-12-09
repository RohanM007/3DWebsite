import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color } from 'three'

const noRaycast = () => null
const floorY = -2.3
const flat = [-Math.PI / 2, 0, 0]
const glowVertex = `
  varying vec2 surfaceUv;
  void main() {
    surfaceUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const glowFragment = `
  varying vec2 surfaceUv;
  uniform vec3 tint;
  uniform float strength;
  uniform float wave;
  void main() {
    float radius = length((surfaceUv - 0.5) * 2.0);
    float center = pow(max(1.0 - radius, 0.0), 1.9);
    float edge = (radius - 0.67) / 0.09;
    float rim = exp(-edge * edge) * 0.22;
    float distanceFromWave = (radius - wave) / 0.105;
    float waveFade = smoothstep(0.0, 0.14, wave) * (1.0 - smoothstep(0.65, 1.0, wave));
    float sweepingLight = exp(-distanceFromWave * distanceFromWave) * waveFade * 0.47;
    gl_FragColor = vec4(mix(tint, vec3(1.0, 0.84, 0.62), sweepingLight), (center + rim) * strength + sweepingLight);
    #include <colorspace_fragment>
  }
`

export function PianoStage({ progress, reveal, celebration, letterOpened, reducedMotion }) {
  const halo = useRef(null)
  const sweep = useRef(0)
  const previousCue = useRef(0)
  const glow = useMemo(() => ({ tint: { value: new Color('#efac64') }, strength: { value: 0.38 }, wave: { value: 0 } }), [])
  const target = celebration ? 0.64 : letterOpened ? 0.59 : reveal ? 0.49 : 0.3 + progress * 0.045

  useFrame(({ clock }, delta) => {
    const shimmer = reducedMotion ? 0 : Math.sin(clock.elapsedTime * 1.15) * 0.035
    const { strength, wave } = halo.current.uniforms
    strength.value = reducedMotion ? target : strength.value + (target + shimmer - strength.value) * Math.min(delta * 3, 1)
    const cue = celebration ? 2 : letterOpened ? 1 : 0
    if (previousCue.current !== cue) sweep.current = 0
    previousCue.current = cue
    sweep.current = cue && !reducedMotion ? Math.min(1, sweep.current + delta * 0.52) : 0
    wave.value = sweep.current * (2 - sweep.current)
  })

  return (
    <group position={[0, floorY, 0]}>
      <mesh position={[0, -0.14, 0]} raycast={noRaycast}>
        <cylinderGeometry args={[3.48, 3.34, 0.27, 96]} />
        <meshStandardMaterial color="#262337" roughness={0.63} metalness={0.22} />
      </mesh>
      <mesh position={[0, -0.05, 0]} raycast={noRaycast}>
        <cylinderGeometry args={[3.49, 3.49, 0.033, 96]} />
        <meshStandardMaterial color="#a4774a" roughness={0.39} metalness={0.66} />
      </mesh>
      <mesh rotation={flat} position={[0, 0.002, 0]} raycast={noRaycast}>
        <ringGeometry args={[3.25, 3.27, 96]} />
        <meshBasicMaterial color="#a98054" />
      </mesh>
      <mesh rotation={flat} position={[0, 0.004, 0]} raycast={noRaycast}>
        <ringGeometry args={[3.16, 3.169, 96]} />
        <meshBasicMaterial color="#67536e" />
      </mesh>
      <mesh rotation={flat} position={[0, 0.006, 0]} raycast={noRaycast}>
        <planeGeometry args={[6.6, 6.6]} />
        <shaderMaterial ref={halo} uniforms={glow} vertexShader={glowVertex} fragmentShader={glowFragment} transparent depthWrite={false} />
      </mesh>
    </group>
  )
}

const starPositions = new Float32Array(420 * 3)
const starSizes = new Float32Array(420)
for (let index = 0; index < starSizes.length; index++) {
  // Interleave points across the whole sphere so either draw range covers the sky.
  const sample = (index * 137) % starSizes.length
  const vertical = 1 - 2 * ((sample + 0.5) / starSizes.length)
  const band = Math.sqrt(1 - vertical ** 2)
  const angle = sample * 2.399963
  const distance = 18 + (index % 11) * 1.8
  starPositions.set([Math.cos(angle) * band * distance, vertical * distance, Math.sin(angle) * band * distance], index * 3)
  starSizes[index] = 1.5 + (index % 13) / 6
}

const starVertex = `
  attribute float size;
  varying float phase;
  void main() {
    phase = position.x * 1.7 + position.y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = size;
  }
`
const starFragment = `
  uniform float time;
  uniform float brightness;
  varying float phase;
  void main() {
    float distanceToCenter = length(gl_PointCoord - 0.5) * 2.0;
    float twinkle = 0.72 + 0.28 * sin(phase + time * 0.65);
    vec3 tint = mix(vec3(0.67, 0.65, 0.89), vec3(1.0, 0.81, 0.52), 0.5 + 0.5 * sin(phase));
    gl_FragColor = vec4(tint, (1.0 - smoothstep(0.08, 1.0, distanceToCenter)) * brightness * twinkle);
    #include <colorspace_fragment>
  }
`

export function PianoStars({ progress, reveal, celebration, reducedMotion }) {
  const material = useRef(null)
  const uniforms = useMemo(() => ({ time: { value: 0 }, brightness: { value: 0.5 } }), [])
  const visibleStars = progress >= 3 || celebration ? starSizes.length : 270

  useFrame(({ clock }) => {
    material.current.uniforms.time.value = reducedMotion ? 0 : clock.elapsedTime
    material.current.uniforms.brightness.value = celebration ? 0.95 : reveal ? 0.35 : progress >= 3 ? 0.82 : 0.5
  })

  return (
    <points raycast={noRaycast}>
      <bufferGeometry drawRange={{ start: 0, count: visibleStars }}>
        <bufferAttribute attach="attributes-position" args={[starPositions, 3]} />
        <bufferAttribute attach="attributes-size" args={[starSizes, 1]} />
      </bufferGeometry>
      <shaderMaterial ref={material} uniforms={uniforms} vertexShader={starVertex} fragmentShader={starFragment} transparent depthWrite={false} />
    </points>
  )
}
