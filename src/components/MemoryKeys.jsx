import { useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { useCursor } from '@react-three/drei'
import { MathUtils } from 'three'
import { memories } from '../memories'
import KeyMagic from './KeyMagic'

// The keyboard is part of piano_body_mt. These coordinates match the exposed
// front section of the white keys, ahead of the black keys in the GLB.
const keyTop = 1.879
const keyFront = 0.726

function MemoryKey({ memory, onSelect, strike, dimmed, reducedMotion }) {
  const [hover, setHover] = useState(false)
  const surface = useRef(null)
  const elapsed = useRef(0)
  const lastStrike = useRef(null)
  useCursor(Boolean(onSelect) && hover)

  useFrame((_, delta) => {
    if (lastStrike.current !== strike) {
      lastStrike.current = strike
      elapsed.current = strike ? 0.65 : 0
    }
    elapsed.current = Math.max(0, elapsed.current - delta)
    const opacity = dimmed ? 0.43 : Math.max(onSelect && hover ? 0.94 : 0.66, elapsed.current / 0.65)
    surface.current.opacity = reducedMotion ? opacity : MathUtils.damp(surface.current.opacity, opacity, 9, delta)
  })

  return (
    <group position={[memory.keyX, keyTop, keyFront]}>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        onPointerOver={(event) => {
          if (!onSelect) return
          event.stopPropagation()
          setHover(true)
        }}
        onPointerOut={() => setHover(false)}
        onClick={(event) => {
          if (!onSelect || event.delta > 5) return
          event.stopPropagation()
          onSelect(memory)
        }}
      >
        <planeGeometry args={[0.06, 0.145]} />
        <meshBasicMaterial ref={surface} color="#efc05a" transparent opacity={0.66} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.001, 0.036]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
        <circleGeometry args={[0.019, 12]} />
        <meshBasicMaterial color={dimmed ? '#c6a568' : '#ffe7a2'} toneMapped={false} />
      </mesh>
    </group>
  )
}

export default function MemoryKeys({ onSelect, strike, reducedMotion, dimmed }) {
  const selected = memories.find(({ id }) => id === strike?.id)

  return (
    <>
      {memories.map((memory) => (
        <MemoryKey
          key={memory.id}
          memory={memory}
          onSelect={onSelect}
          dimmed={dimmed}
          reducedMotion={reducedMotion}
          strike={selected === memory ? strike : null}
        />
      ))}
      {selected && !reducedMotion && (
        <KeyMagic key={strike.sequence} position={[selected.keyX, keyTop + 0.05, keyFront]} />
      )}
    </>
  )
}
