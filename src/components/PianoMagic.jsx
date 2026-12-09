import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Shape } from 'three'

const sparks = Array.from({ length: 32 }, (_, index) => ({
  angle: index * 2.39996,
  radius: 0.24 + (index % 5) * 0.12,
  height: (index % 7) * 0.11,
}))

const heart = new Shape()
heart.moveTo(0, -0.23)
heart.bezierCurveTo(-0.51, 0.09, -0.29, 0.39, 0, 0.16)
heart.bezierCurveTo(0.29, 0.39, 0.51, 0.09, 0, -0.23)

export function SparkBurst({ position }) {
  const group = useRef(null)
  const age = useRef(0)

  useFrame((_, delta) => {
    age.current += delta
    const t = age.current
    group.current.visible = t < 1
    if (t >= 1) return

    group.current.children.forEach((spark, index) => {
      const { angle, radius, height } = sparks[index]
      spark.position.set(Math.cos(angle) * radius * t, t * (0.45 + height), Math.sin(angle) * radius * t)
      spark.scale.setScalar(1 - t)
    })
  })

  return (
    <group ref={group} position={position}>
      {sparks.slice(0, 9).map(({ angle }) => (
        <mesh key={angle} raycast={() => null}>
          <octahedronGeometry args={[0.025]} />
          <meshBasicMaterial color="#ffd379" toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}

export function PianoMagic({ progress, reveal, celebration, reducedMotion }) {
  const envelope = useRef(null)
  const particles = useRef(null)
  const rise = useRef(0)

  useFrame(({ clock }, delta) => {
    if (reducedMotion) return
    const t = clock.elapsedTime
    particles.current.rotation.y = t * 0.22
    particles.current.position.y = Math.sin(t * 0.9) * 0.12
    if (envelope.current) {
      rise.current = Math.min(1, rise.current + delta * 0.8)
      envelope.current.position.y = 2.15 + (1 - (1 - rise.current) ** 3) * 0.8 + Math.sin(t * 2) * 0.08
    } else {
      rise.current = 0
    }
  })

  const count = celebration ? 32 : reveal ? 22 : [0, 5, 9, 13, 17][progress]

  return (
    <group position={[-0.07, 0, 0.65]}>
      {progress >= 3 && <pointLight position={[0, 2.6, 0]} color="#ffc869" intensity={reveal ? 28 : 5} distance={7} />}
      <group ref={particles}>
        {sparks.slice(0, count).map(({ angle, radius, height }, index) => (
          <mesh
            key={angle}
            position={[(1 + radius) * Math.cos(angle), (reveal ? 2.35 : 1.1) + height, (0.6 + radius) * Math.sin(angle)]}
            scale={celebration && index % 5 === 0 ? 0.32 : 1}
            raycast={() => null}
          >
            {celebration && index % 5 === 0 ? <shapeGeometry args={[heart]} /> : <octahedronGeometry args={[0.027]} />}
            <meshBasicMaterial color={index % 5 === 0 ? '#ffe0b0' : '#efc05a'} toneMapped={false} side={2} />
          </mesh>
        ))}
      </group>
      {reveal && (
        <group ref={envelope} position={[0, reducedMotion ? 2.95 : 2.15, 0]} rotation={[-0.35, -0.25, -0.08]}>
          <mesh raycast={() => null}>
            <boxGeometry args={[1.1, 0.72, 0.085]} />
            <meshStandardMaterial color="#efc05a" metalness={0.42} roughness={0.3} emissive="#a64f10" emissiveIntensity={0.45} />
          </mesh>
          <mesh position={[0, 0, 0.049]} raycast={() => null}>
            <planeGeometry args={[1.02, 0.64]} />
            <meshBasicMaterial color="#ffe3a2" toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.03, 0.055]} scale={0.47} raycast={() => null}>
            <shapeGeometry args={[heart]} />
            <meshBasicMaterial color="#8b3e59" />
          </mesh>
        </group>
      )}
    </group>
  )
}
