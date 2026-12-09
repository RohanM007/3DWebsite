import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { AdditiveBlending, Color, DoubleSide, DynamicDrawUsage, Vector3 } from 'three'

const vertexShader = `
  varying vec2 ribbonUv;
  void main() {
    ribbonUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = `
  varying vec2 ribbonUv;
  uniform vec3 tint;
  uniform float strength;
  void main() {
    float crossSection = abs(ribbonUv.y * 2.0 - 1.0);
    float taper = smoothstep(0.0, 0.36, ribbonUv.x) * (1.0 - smoothstep(0.88, 1.0, ribbonUv.x));
    float glow = exp(-crossSection * crossSection * 5.5) * (1.0 - smoothstep(0.68, 1.0, crossSection));
    float core = exp(-crossSection * crossSection * 58.0);
    vec3 hue = mix(tint, vec3(1.0, 0.93, 0.76), core * 0.75);
    gl_FragColor = vec4(hue, strength * taper * (0.24 * glow + 0.74 * core));
    #include <colorspace_fragment>
  }
`

const noRaycast = () => null

export default function LightRibbon({ color, sample, frame }) {
  const mesh = useRef(null)
  const position = useRef(null)
  const material = useRef(null)
  const narrow = useThree(({ size }) => size.width < 600)
  const segments = narrow ? 40 : 72
  const buffer = useMemo(() => {
    const vertices = new Float32Array((segments + 1) * 6)
    const uv = new Float32Array((segments + 1) * 4)
    const indices = new Uint16Array(segments * 6)
    for (let step = 0; step <= segments; step++) {
      uv.set([step / segments, 0, step / segments, 1], step * 4)
      const vertex = step * 2
      if (step < segments) indices.set([vertex, vertex + 1, vertex + 2, vertex + 1, vertex + 3, vertex + 2], step * 6)
    }
    return { vertices, uv, indices, center: new Vector3(), tangent: new Vector3(), view: new Vector3(), eye: new Vector3() }
  }, [segments])
  const uniforms = useMemo(() => ({ tint: { value: new Color(color) }, strength: { value: 0 } }), [color])

  useFrame(({ camera }) => {
    const { head, span, width, strength } = frame.current
    mesh.current.visible = strength > 0.005
    if (!mesh.current.visible) return
    material.current.uniforms.strength.value = strength

    const { center, tangent, view, eye } = buffer
    const vertices = position.current.array
    eye.copy(camera.position)
    mesh.current.worldToLocal(eye)
    for (let step = 0; step <= segments; step++) {
      const progress = step / segments
      const fraction = head - span * (1 - progress)
      sample(fraction, center)
      sample(fraction + 0.002, tangent).sub(center)
      view.subVectors(eye, center).cross(tangent).normalize()
      view.multiplyScalar(width * (0.24 + 0.76 * Math.sin(Math.PI * progress) ** 0.55))
      const offset = step * 6
      vertices[offset] = center.x - view.x
      vertices[offset + 1] = center.y - view.y
      vertices[offset + 2] = center.z - view.z
      vertices[offset + 3] = center.x + view.x
      vertices[offset + 4] = center.y + view.y
      vertices[offset + 5] = center.z + view.z
    }
    position.current.needsUpdate = true
  }, -0.5)

  return (
    <mesh ref={mesh} frustumCulled={false} raycast={noRaycast}>
      <bufferGeometry>
        <bufferAttribute ref={position} attach="attributes-position" args={[buffer.vertices, 3]} usage={DynamicDrawUsage} />
        <bufferAttribute attach="attributes-uv" args={[buffer.uv, 2]} />
        <bufferAttribute attach="index" args={[buffer.indices, 1]} />
      </bufferGeometry>
      <shaderMaterial ref={material} uniforms={uniforms} vertexShader={vertexShader} fragmentShader={fragmentShader}
        side={DoubleSide} transparent depthWrite={false} blending={AdditiveBlending} />
    </mesh>
  )
}
