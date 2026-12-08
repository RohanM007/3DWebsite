
import { Canvas } from '@react-three/fiber'
import { OrbitControls, Stars } from '@react-three/drei'
import Piano from './Piano'

export default function PianoScene() {
  return (
    <div className="piano-scene">
      <Canvas camera={{ position: [4, 3, 6], fov: 45 }}>
        <color attach="background" args={['#0E0F1F']} />

        <ambientLight intensity={0.9} />

        <directionalLight
          position={[5, 8, 5]}
          intensity={2}
          color="#FFEFD5"
        />

        <pointLight
          position={[-3, 3, -2]}
          intensity={25}
          color="#D5BAFF"
        />

        <Stars
          radius={70}
          depth={40}
          count={1200}
          factor={3}
          saturation={0}
          fade
          speed={0.4}
        />

        <Piano />

        <OrbitControls
          enablePan={false}
          minDistance={3}
          maxDistance={10}
          maxPolarAngle={Math.PI / 2}
        />
      </Canvas>
    </div>
  )
}
