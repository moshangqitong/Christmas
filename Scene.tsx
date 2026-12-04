import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls, ContactShadows, Stars } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing';
import * as THREE from 'three';

import { Foliage } from './components/3D/Foliage';
import { Ornaments } from './components/3D/Ornaments';
import { PhotoOrnaments } from './components/3D/PhotoOrnaments';
import { Halo } from './components/3D/Halo';
import { Sky } from './components/3D/Sky';
import { Landscape } from './components/3D/Landscape';
import { Snowfall } from './components/3D/Snowfall';
import { StarDust } from './components/3D/StarDust';
import { Gifts } from './components/3D/Gifts';
import { useTreeStore } from './stores/useTreeStore';

const InteractiveGroup = ({ children }: React.PropsWithChildren<{ strength: number }>) => {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (groupRef.current) {
      const { cameraParallax, interactionStrength, isGestureActive } = useTreeStore.getState();
      const isChaos = interactionStrength < 0.5;

      if (isChaos && isGestureActive) {
        // 手掌移动带动整棵树旋转
        const targetRotY = cameraParallax.x * 2.2;
        const targetRotX = -cameraParallax.y * 1.4;
        groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetRotY, 0.11);
        groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetRotX, 0.09);
      } else {
        groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, 0, 0.05);
        groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, 0, 0.05);
      }
    }
  });

  return <group ref={groupRef}>{children}</group>;
};


export const Scene = () => {
  const isTreeFormed = useTreeStore((state) => state.interactionStrength > 0.8);
  const isGestureActive = useTreeStore((state) => state.isGestureActive);
  // ✅获取strength传给Foliage枝叶组件
  const interactionStrength = useTreeStore(s => s.interactionStrength);

  return (
    <Canvas
      shadows
      camera={{ position: [0, 4, 18], fov: 45 }}
      gl={{ antialias: false, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.1 }}
    >

      <color attach="background" args={['#02040f']} />

      <Sky />
      <Landscape />
      <Snowfall />

      <ambientLight intensity={0.4} />
      <spotLight
        position={[10, 20, 10]}
        angle={0.2}
        penumbra={1}
        intensity={2.5}
        castShadow
        shadow-mapSize={[2048, 2048]}
      />
      <pointLight position={[-10, 5, -10]} intensity={1.5} color="#4a8b5c" />
      <pointLight position={[10, -5, 10]} intensity={1.5} color="#d4af37" />
      <pointLight position={[0, -5.5, 0]} intensity={80} distance={26} color="#ffae5c" />

      <Stars radius={100} depth={50} count={6000} factor={4} saturation={0} fade speed={0.15} />

      <Environment resolution={256}>
        <Lightformer form="rect" intensity={4} color="#ffffff" position={[0, 6, -8]} scale={[20, 6, 1]} />
        <Lightformer form="rect" intensity={2.5} color="#ffd9a0" position={[-8, 2, 4]} rotation={[0, Math.PI / 2, 0]} scale={[12, 6, 1]} />
        <Lightformer form="rect" intensity={2.5} color="#9fc4ff" position={[8, 2, 4]} rotation={[0, -Math.PI / 2, 0]} scale={[12, 6, 1]} />
        <Lightformer form="ring" intensity={3} color="#ffffff" position={[0, 10, 0]} rotation={[Math.PI / 2, 0, 0]} scale={8} />
      </Environment>

      <InteractiveGroup strength={interactionStrength}>
        <group position={[0, -2, 0]}>
          {/* ✅把strength props传给枝叶组件 */}
          <Foliage strength={interactionStrength} />
          <Ornaments />
          <PhotoOrnaments />
          <Halo />
          <StarDust />
          <Gifts />
        </group>
      </InteractiveGroup>

      <ContactShadows
        resolution={1024}
        scale={50}
        blur={2}
        opacity={0.5}
        far={20}
        color="#000000"
        position={[0, -8, 0]}
      />

      <OrbitControls
        enablePan={false}
        minPolarAngle={Math.PI / 4}
        maxPolarAngle={Math.PI / 1.8}
        minDistance={5}
        maxDistance={45}
        autoRotate={isTreeFormed && !isGestureActive}
        autoRotateSpeed={0.8}
      />

      <EffectComposer disableNormalPass>
        <Bloom
          luminanceThreshold={0.7}
          mipmapBlur
          intensity={1.2}
          radius={0.7}
        />
        <Noise opacity={0.015} />
        <Vignette eskil={false} offset={0.1} darkness={1.0} />
      </EffectComposer>
    </Canvas>
  );
};
