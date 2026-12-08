
import { useMemo } from 'react'
import { useGLTF, Center } from '@react-three/drei'

export default function Piano() {
  const { scene } = useGLTF('/models/grand-piano.glb')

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
    </Center>
  )
}

useGLTF.preload('/models/grand-piano.glb')
