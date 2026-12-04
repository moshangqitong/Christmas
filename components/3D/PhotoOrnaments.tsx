import React, { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame, useLoader } from '@react-three/fiber';
import { useTreeStore } from '../../stores/useTreeStore';

let glowTex: THREE.CanvasTexture | null = null;
const getGlowTexture = () => {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(128, 128, 20, 128, 128, 128);
  grad.addColorStop(0, 'rgba(255,225,160,0.95)');
  grad.addColorStop(0.5, 'rgba(255,200,120,0.35)');
  grad.addColorStop(1, 'rgba(255,200,120,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
};

const FEATURE_POS = new THREE.Vector3(0, 5, 7);

const PhotoFrame = ({ url, index, total, featured }: { url: string, index: number, total: number, featured: boolean }) => {
  const texture = useLoader(THREE.TextureLoader, url);

  useEffect(() => {
    if (texture) {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.needsUpdate = true;
    }
  }, [texture]);

  const meshRef = useRef<THREE.Group>(null);
  const glowRef = useRef<THREE.Mesh>(null);

  // 树上原始挂载位置
  const treePos = useMemo(() => {
    const y = -4 + (index / Math.max(1, total)) * 11;
    const r = (9 - y) * 0.6;
    const angle = index * 2.4;
    return new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);
  }, [index, total]);

  // 每张照片独立随机参数：爆炸初速度、漂浮幅度、自转、相位
  const randSeed = useMemo(() => ({
    offX: (Math.random() - 0.5) * 24,
    offY: (Math.random() - 0.5) * 24,
    offZ: (Math.random() - 0.5) * 14,
    velX: (Math.random() - 0.5) * 0.4,
    velY: (Math.random() - 0.5) * 0.4,
    velZ: (Math.random() - 0.5) * 0.25,
    rotSpeed: (Math.random() - 0.5) * 0.55,
    swingPhase: Math.random() * Math.PI * 2,
    swingAmpX: 2.0 + Math.random() * 2.0,
    swingAmpY: 1.6 + Math.random() * 1.6,
    swingAmpZ: 1.2 + Math.random() * 1.2
  }), []);

  const setFocusedPhotoIndex = useTreeStore((state) => state.setFocusedPhotoIndex);

  useFrame((state, delta) => {
    if (!meshRef.current) return;
    const { interactionStrength } = useTreeStore.getState();
    const time = state.clock.elapsedTime;

    const isFeatured = featured && interactionStrength < 0.5;

    // 炸开动态漂浮位置
    const chaosDynamicPos = new THREE.Vector3(
      randSeed.offX + Math.sin(time * 0.35 + randSeed.swingPhase) * randSeed.swingAmpX,
      randSeed.offY + Math.cos(time * 0.28 + randSeed.swingPhase) * randSeed.swingAmpY,
      randSeed.offZ + Math.sin(time * 0.22 + randSeed.swingPhase * 1.2) * randSeed.swingAmpZ
    );

    const targetPos = new THREE.Vector3().lerpVectors(
      isFeatured ? FEATURE_POS : chaosDynamicPos,
      treePos,
      interactionStrength
    );

    // 炸开瞬间叠加爆炸飞出惯性
    if (interactionStrength < 0.12) {
      meshRef.current.position.x += randSeed.velX * delta * 55;
      meshRef.current.position.y += randSeed.velY * delta * 55;
      meshRef.current.position.z += randSeed.velZ * delta * 55;
    }

    meshRef.current.position.lerp(targetPos, 0.055);

    // 缩放
    const scale = THREE.MathUtils.lerp(isFeatured ? 3.2 : 2.07, 0.76, interactionStrength);
    meshRef.current.scale.setScalar(scale);

    // 光晕
    if (glowRef.current) {
      const m = glowRef.current.material as THREE.MeshBasicMaterial;
      m.opacity = THREE.MathUtils.lerp(m.opacity, isFeatured ? 0.9 : 0, 0.1);
      glowRef.current.visible = m.opacity > 0.01;
    }

    // 旋转逻辑
    if (interactionStrength < 0.5) {
      // 炸开：看向相机 + 缓慢自转
      meshRef.current.lookAt(state.camera.position);
      meshRef.current.rotation.z += randSeed.rotSpeed * delta;
    } else {
      // 收拢挂树：朝外
      const lookPos = new THREE.Vector3(0, targetPos.y, 0);
      meshRef.current.lookAt(lookPos);
      meshRef.current.rotateY(Math.PI);
    }
  });

  const handleClick = (e: any) => {
    e.stopPropagation();
    setFocusedPhotoIndex(index);
  };

  return (
    <group
      ref={meshRef}
      onClick={handleClick}
      onPointerOver={() => document.body.style.cursor = 'pointer'}
      onPointerOut={() => document.body.style.cursor = 'auto'}
    >
      <mesh ref={glowRef} position={[0, 0.1, -0.05]} visible={false}>
        <planeGeometry args={[3.4, 3.6]} />
        <meshBasicMaterial map={getGlowTexture()} transparent opacity={0} depthWrite={false}
          blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, -0.01]}>
        <boxGeometry args={[1.2, 1.5, 0.02]} />
        <meshStandardMaterial color="#f8f8f8" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.12, 0.015]}>
        <planeGeometry args={[1.0, 1.0]} />
        <meshBasicMaterial
          map={texture}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
};

export const PhotoOrnaments = () => {
  const photos = useTreeStore((state) => state.photos);
  const featured = useTreeStore((state) => state.featuredPhotoIndex);
  const setFeatured = useTreeStore((state) => state.setFeaturedPhotoIndex);

  useEffect(() => {
    if (photos.length < 2) return;
    const id = setInterval(() => setFeatured((useTreeStore.getState().featuredPhotoIndex + 1) % photos.length), 3500);
    return () => clearInterval(id);
  }, [photos.length, setFeatured]);

  return (
    <group>
      {photos.map((url, i) => (
        <React.Suspense key={url} fallback={null}>
          <PhotoFrame
            url={url}
            index={i}
            total={photos.length}
            featured={i === featured % Math.max(1, photos.length)}
          />
        </React.Suspense>
      ))}
    </group>
  );
};
