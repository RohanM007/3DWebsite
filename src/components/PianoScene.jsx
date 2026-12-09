
import { Component, Suspense, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer, OrbitControls, PerspectiveCamera, Stars } from '@react-three/drei'
import { MathUtils } from 'three'
import Piano from './Piano'
import { PianoMagic } from './PianoMagic'

class SceneBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    return this.state.failed ? <SceneUnavailable /> : this.props.children
  }
}

function SceneUnavailable() {
  return <p className="scene-message" role="status">The 3D piano couldn’t load. You can still play every memory below.</p>
}

function PianoCamera({ reveal, reducedMotion }) {
  const { width, height } = useThree((state) => state.size)
  const aspect = width > 0 && height > 0 ? width / height : 1
  const fovForNarrowScreens = 2 * Math.atan(0.3 / aspect) * 180 / Math.PI

  useFrame(({ camera }, delta) => {
    const target = reveal && !reducedMotion && aspect >= 1 ? 1.08 : 1
    if (Math.abs(camera.zoom - target) < 0.001) return
    camera.zoom = reducedMotion ? target : MathUtils.damp(camera.zoom, target, 2.4, delta)
    camera.updateProjectionMatrix()
  })

  return (
    <PerspectiveCamera
      makeDefault
      position={[-3.3, 9.2, 8.5]}
      fov={Math.max(34, fovForNarrowScreens)}
      near={0.1}
      far={150}
    />
  )
}

export default function PianoScene({ progress, chapter, strike, reducedMotion, onSelect }) {
  const [ready, setReady] = useState(false)
  const reveal = chapter !== 'piano'
  const celebration = chapter === 'yes'

  return (
    <div className="piano-scene" data-reveal={reveal}>
      <SceneBoundary>
      <Canvas
        dpr={[1, 1.5]}
        style={{ position: 'absolute', inset: 0 }}
        fallback={<SceneUnavailable />}
      >
        <PianoCamera reveal={reveal} reducedMotion={reducedMotion} />
        <directionalLight position={[3, 8, 6]} intensity={2.1} color="#fff3df" />
        <directionalLight position={[-5, 4, 1]} intensity={0.8} color="#cbceff" />
        <hemisphereLight args={['#e7e9ff', '#55516a', 0.75]} />

        <Environment resolution={256}>
          <color attach="background" args={['#626576']} />
          <Lightformer form="rect" position={[0, 7, 1]} target={[0, 0, 0]} scale={[8, 4]} intensity={2.5} />
          <Lightformer form="rect" position={[-6, 3, 2]} target={[0, 0, 0]} scale={[4, 7]} intensity={1.6} color="#daddff" />
          <Lightformer form="rect" position={[-7, 4, -7]} target={[0, 0, 0]} scale={[7, 3]} intensity={2.3} color="#ececff" />
          <Lightformer form="rect" position={[4, 6, -7]} target={[0, 0, 0]} scale={[9, 5]} intensity={3} color="#fff0d9" />
        </Environment>

        <Stars
          radius={70}
          depth={40}
          count={750 + Math.max(0, progress - 1) * 160}
          factor={celebration ? 4.6 : progress >= 2 ? 3.6 : 2.5}
          saturation={0}
          fade
          speed={reducedMotion ? 0 : 0.4}
        />

        <Suspense fallback={null}>
          <Piano onReady={setReady} onSelect={onSelect} strike={strike} reducedMotion={reducedMotion} />
          <ContactShadows position={[0, -2.29, 0]} scale={9} far={4.7} blur={2.8} opacity={0.55} frames={1} />
        </Suspense>
        <PianoMagic progress={progress} reveal={reveal} celebration={celebration} reducedMotion={reducedMotion} />

        <OrbitControls
          enableDamping={!reducedMotion}
          enablePan={false}
          minDistance={6}
          maxDistance={19}
          maxPolarAngle={Math.PI / 2}
        />
      </Canvas>
      {!ready && <p className="scene-loading" role="status">Tuning the piano…</p>}
      </SceneBoundary>
    </div>
  )
}
