import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { AdditiveBlending, MathUtils, Vector3 } from 'three'
import { noRaycast } from './magicShapes'

const horizon = new Vector3(0.932, 0, 0.362)
const skyUp = new Vector3(0.255, 0.702, -0.655)
const skyDepth = new Vector3(0.252, -0.715, -0.652)
const clusters = [
  { anchor: [-5.5, 1.4, 4.1], points: [[-0.85, -0.14], [-0.37, 0.6], [0.24, 0.33], [0.75, 0.91], [1.04, 0.45]], links: [0, 1, 1, 2, 2, 3, 3, 4], unlock: 1 },
  { anchor: [5.8, 1.75, 5.6], points: [[-0.91, 0.53], [-0.28, -0.09], [0.29, 0.19], [0.62, -0.43], [1.08, -0.22]], links: [0, 1, 1, 2, 2, 3, 3, 4], unlock: 2 },
  { anchor: [-7.75, -1.65, 6.9], points: [[-0.66, 0.13], [-0.25, -0.21], [0.24, 0.15], [0.8, -0.04]], links: [0, 1, 1, 2, 2, 3], unlock: 3 },
  { anchor: [7.95, -1.6, 8.5], points: [[-0.69, -0.05], [-0.24, 0.51], [0.31, 0.33], [0.72, 0.85]], links: [0, 1, 1, 2, 2, 3], unlock: 4 },
]

const vertex = `
  uniform float pointScale;
  varying float phase;
  void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    phase = position.x * 7.0 + position.y * 4.0;
    gl_PointSize = pointScale * (4.9 + 4.5 * fract(abs(phase)));
  }
`
const fragment = `
  uniform float strength;
  uniform float time;
  varying float phase;
  void main() {
    vec2 point = abs(gl_PointCoord - 0.5) * 2.0;
    float r = length(point);
    float core = exp(-r * r * 12.0);
    float flare = exp(-min(point.x, point.y) * 16.0) * max(0.0, 1.0 - r);
    float twinkle = 0.86 + 0.14 * sin(phase + time * 0.55);
    gl_FragColor = vec4(vec3(1.0, 0.84, 0.59), (core * 0.84 + flare * 0.26) * strength * twinkle);
    #include <colorspace_fragment>
  }
`

function Constellation({ cluster, compact, strength, reducedMotion }) {
  const stars = useRef(null)
  const lines = useRef(null)
  const anchor = useMemo(() => new Vector3()
    .addScaledVector(horizon, cluster.anchor[0] * (compact ? 0.62 : 1))
    .addScaledVector(skyUp, cluster.anchor[1])
    .addScaledVector(skyDepth, cluster.anchor[2]), [cluster, compact])
  const [positions, connections] = useMemo(() => {
    const points = cluster.points.map(([x, y]) => new Vector3().addScaledVector(horizon, x).addScaledVector(skyUp, y).toArray())
    return [new Float32Array(points.flat()), new Float32Array(cluster.links.flatMap((index) => points[index]))]
  }, [cluster])
  const uniforms = useMemo(() => ({ strength: { value: 0 }, time: { value: 0 }, pointScale: { value: 1 } }), [])

  useFrame(({ clock, gl }, delta) => {
    const material = stars.current.uniforms
    material.strength.value = reducedMotion ? strength : MathUtils.damp(material.strength.value, strength, 1.45, delta)
    material.time.value = reducedMotion ? 0 : clock.elapsedTime
    material.pointScale.value = gl.getPixelRatio()
    lines.current.opacity = material.strength.value * 0.29
  })

  return (
    <group position={anchor}>
      <lineSegments raycast={noRaycast}>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[connections, 3]} /></bufferGeometry>
        <lineBasicMaterial ref={lines} color="#c7a06d" transparent depthWrite={false} opacity={0} />
      </lineSegments>
      <points raycast={noRaycast}>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions, 3]} /></bufferGeometry>
        <shaderMaterial ref={stars} uniforms={uniforms} vertexShader={vertex} fragmentShader={fragment}
          transparent depthWrite={false} blending={AdditiveBlending} />
      </points>
    </group>
  )
}

export default function Constellations({ progress, chapter, reading, reducedMotion }) {
  const compact = useThree(({ size }) => size.width < 700)
  const opened = ['opening', 'letter', 'yes', 'talk'].includes(chapter)

  return clusters.slice(0, compact && !opened ? 2 : clusters.length).map((cluster) => {
    const base = chapter === 'welcome' ? 0.14 : progress >= cluster.unlock ? 0.64 : 0.12
    const strength = opened ? 0.86 : reading ? base * 0.49 : base
    return <Constellation key={cluster.unlock} cluster={cluster} compact={compact} strength={strength} reducedMotion={reducedMotion} />
  })
}
