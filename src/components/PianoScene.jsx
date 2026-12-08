
import { Suspense } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer, OrbitControls, PerspectiveCamera, Stars } from '@react-three/drei'
import Piano from './Piano'

function PianoCamera() {
  const { width, height } = useThree((state) => state.size)
  const aspect = width > 0 && height > 0 ? width / height : 1
  const fovForNarrowScreens = 2 * Math.atan(0.3 / aspect) * 180 / Math.PI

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

export default function PianoScene() {
  return (
    <div className="piano-scene">
      <Canvas
        dpr={[1, 1.5]}
        style={{ position: 'absolute', inset: 0 }}
      >
        <PianoCamera />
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
          count={750}
          factor={2.5}
          saturation={0}
          fade
          speed={0.4}
        />

        <Suspense fallback={null}>
          <Piano />
          <ContactShadows position={[0, -2.29, 0]} scale={9} far={4.7} blur={2.8} opacity={0.55} frames={1} />
        </Suspense>

        <OrbitControls
          enablePan={false}
          minDistance={6}
          maxDistance={19}
          maxPolarAngle={Math.PI / 2}
        />
      </Canvas>
    </div>
  )
}
