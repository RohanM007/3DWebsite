
import { Component, Suspense, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer, OrbitControls, PerspectiveCamera } from '@react-three/drei'
import { MathUtils, Vector3 } from 'three'
import Piano from './Piano'
import { PianoMagic } from './PianoMagic'
import { PianoStage, PianoStars } from './PianoStage'
import Constellations from './Constellations'

const openingPose = [-3.3, 9.2, 8.5]
const openingTarget = [0, -0.46, 0]
const cameraDestination = new Vector3()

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

function PianoCamera({ reveal, welcome, reducedMotion }) {
  const aim = useRef(openingTarget[1])
  const controls = useRef(null)
  const { width, height } = useThree((state) => state.size)
  const aspect = width > 0 && height > 0 ? width / height : 1
  const fovForNarrowScreens = 2 * Math.atan(0.337 / aspect) * 180 / Math.PI

  useFrame(({ camera }, delta) => {
    const exploring = !welcome && !reveal
    const compact = aspect < 1.12
    const blend = reducedMotion ? 1 : MathUtils.damp(0, 1, 3.8, delta)
    const zoom = exploring ? (compact ? 1.13 : 1.18) : 1
    const height = exploring ? -0.76 : reveal ? -0.64 : openingTarget[1]
    aim.current = MathUtils.lerp(aim.current, height, blend)

    if (Math.abs(camera.zoom - zoom) > 0.0001) {
      camera.zoom = MathUtils.lerp(camera.zoom, zoom, blend)
      camera.updateProjectionMatrix()
    }
    if (exploring) {
      if (controls.current) controls.current.target.y = aim.current
      return
    }

    const distance = reveal ? (compact ? 1.025 : 1.045) : 1
    cameraDestination.fromArray(openingPose).multiplyScalar(distance)
    camera.position.lerp(cameraDestination, blend)
    camera.lookAt(0, aim.current, 0)
  }, -2)

  return (
    <>
    <PerspectiveCamera
      makeDefault
      position={openingPose}
      fov={Math.max(37.5, fovForNarrowScreens)}
      near={0.1}
      far={150}
    />
    <OrbitControls
      ref={controls}
      enabled={!welcome && !reveal}
      target={openingTarget}
      enableDamping={!reducedMotion}
      enablePan={false}
      minDistance={6}
      maxDistance={19}
      maxPolarAngle={Math.PI / 2}
    />
    </>
  )
}

export default function PianoScene({ progress, chapter, strike, reducedMotion, onSelect, reading, letterReady, letterFocused, onOpenLetter }) {
  const [ready, setReady] = useState(false)
  const welcome = chapter === 'welcome'
  const reveal = !welcome && chapter !== 'piano'
  const celebration = chapter === 'yes'

  return (
    <div className="piano-scene" data-reveal={reveal} data-celebration={celebration}>
      <SceneBoundary>
      <Canvas
        dpr={[1, 1.5]}
        style={{ position: 'absolute', inset: 0 }}
        fallback={<SceneUnavailable />}
      >
        <PianoCamera reveal={reveal} welcome={welcome} reducedMotion={reducedMotion} />
        <directionalLight position={[3, 8, 6]} intensity={celebration ? 2.65 : 2.1} color="#fff3df" />
        <directionalLight position={[-5, 4, 1]} intensity={0.9} color="#cbceff" />
        <pointLight position={[-3.5, 0.5, -1.5]} color="#b6a2ff" intensity={9} distance={8} />
        <pointLight position={[0.5, 2.1, 4]} color="#ffca83" intensity={progress >= 2 ? 16 : 7} distance={9} />
        <hemisphereLight args={['#e7e9ff', '#55516a', 0.75]} />

        <Environment resolution={256}>
          <color attach="background" args={['#626576']} />
          <Lightformer form="rect" position={[0, 7, 1]} target={[0, 0, 0]} scale={[8, 4]} intensity={2.5} />
          <Lightformer form="rect" position={[-6, 3, 2]} target={[0, 0, 0]} scale={[4, 7]} intensity={1.6} color="#daddff" />
          <Lightformer form="rect" position={[-7, 4, -7]} target={[0, 0, 0]} scale={[7, 3]} intensity={2.3} color="#ececff" />
          <Lightformer form="rect" position={[4, 6, -7]} target={[0, 0, 0]} scale={[9, 5]} intensity={3} color="#fff0d9" />
        </Environment>

        <PianoStars progress={progress} reveal={reveal} celebration={celebration} reducedMotion={reducedMotion} />
        <Constellations progress={progress} chapter={chapter} reading={reading} reducedMotion={reducedMotion} />

        <Suspense fallback={null}>
          <Piano onReady={setReady} onSelect={onSelect} strike={strike} reducedMotion={reducedMotion} dimKeys={chapter === 'no'} />
          <ContactShadows position={[0, -2.287, 0]} resolution={256} scale={6.7} far={4.7} blur={2.8} opacity={0.6} frames={1} />
          <PianoStage progress={progress} reveal={reveal} celebration={celebration}
            letterOpened={chapter === 'opening' || chapter === 'letter' || chapter === 'talk' || chapter === 'no'} reducedMotion={reducedMotion} />
        </Suspense>
        <PianoMagic progress={progress} chapter={chapter} reducedMotion={reducedMotion} reading={reading}
          letterReady={letterReady} letterFocused={letterFocused} onOpenLetter={onOpenLetter} />

      </Canvas>
      {!ready && <p className="scene-loading" role="status">Tuning the piano…</p>}
      </SceneBoundary>
    </div>
  )
}
