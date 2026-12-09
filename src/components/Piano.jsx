
import { useEffect, useMemo } from 'react'
import { useGLTF, Center } from '@react-three/drei'
import MemoryKeys from './MemoryKeys'

const pianoModel = `${import.meta.env.BASE_URL}models/grand-piano.glb`

export default function Piano({ onReady, onSelect, strike, reducedMotion, dimKeys }) {
  const { scene } = useGLTF(pianoModel)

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
      <MemoryKeys onSelect={onSelect} strike={strike} reducedMotion={reducedMotion} dimmed={dimKeys} />
    </Center>
  )
}

useGLTF.preload(pianoModel)
