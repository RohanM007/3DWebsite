
import { useState } from 'react'

export default function Piano() {
  const [active, setActive] = useState(false)

  return (
    <group>
      <mesh
        position={[0, 0.8, 0]}
        onClick={() => setActive(!active)}
      >
        <boxGeometry args={[2.6, 0.6, 1.4]} />
        <meshStandardMaterial
          color={active ? '#EFC05A' : '#201733'}
          metalness={0.4}
          roughness={0.25}
        />
      </mesh>

      <mesh position={[0, 0.43, 0.85]}>
        <boxGeometry args={[2.5, 0.12, 0.5]} />
        <meshStandardMaterial color="#FFEFD5" />
      </mesh>

      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[2.1, 2.1, 0.08, 64]} />
        <meshStandardMaterial color="#402D00" />
      </mesh>
    </group>
  )
}
