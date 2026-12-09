
import { useEffect, useMemo } from 'react'
import { useGLTF, Center } from '@react-three/drei'
import MemoryKeys from './MemoryKeys'

export default function Piano({ onReady, onSelect, strike, reducedMotion }) {
  const { scene } = useGLTF('/models/grand-piano.glb')

  useEffect(() => {
    onReady(true)
  }, [onReady])

  const piano = useMemo(() => {
    const clonedScene = scene.clone(true)

    const prepareMaterial = (original) => {
      const material = original.clone()

      // Only the decal needs blending. Draw solid surfaces with depth writes.
      if (material.name !== 'piano_logo_mt') {
        material.transparent = false
        material.depthWrite = true
        material.alphaTest = 0.45
      }

      if (material.name === 'piano_body_mt') {
        // Give the lacquer a soft reflection while retaining its texture.
        material.roughness = 0.22
        material.roughnessMap = null
      }

      return material
    }

    clonedScene.traverse((child) => {
      if (!child.isMesh) return

      child.material = Array.isArray(child.material)
        ? child.material.map(prepareMaterial)
        : prepareMaterial(child.material)
    })

    return clonedScene
  }, [scene])

  return (
    <Center>
      <primitive object={piano} />
      <MemoryKeys onSelect={onSelect} strike={strike} reducedMotion={reducedMotion} />
    </Center>
  )
}

useGLTF.preload('/models/grand-piano.glb')
