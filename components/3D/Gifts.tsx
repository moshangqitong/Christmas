import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useTreeStore } from '../../stores/useTreeStore';

const GIFT_COUNT = 24;
const COLORS = ['#c1121f', '#1b7f4b', '#2a6fdb', '#e0a526', '#9b3fb8', '#f1f1f1'];
const tmp = new THREE.Vector3();

const ribbonMat = new THREE.MeshStandardMaterial({
  color: '#ffd36b', emissive: '#b8860b', emissiveIntensity: 0.35,
  metalness: 0.8, roughness: 0.3,
});

// 把角度差限制在 [-π, π]，避免回正时倒转很多圈
const angleDiff = (a: number, b: number) => {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
};

const GiftBox = ({ size, treePos, chaosPos, color, rotY }: any) => {
  const ref = useRef<THREE.Group>(null);

  useFrame(() => {
    const g = ref.current;
    if (!g) return;
    const s = useTreeStore.getState().interactionStrength;
    g.position.lerp(tmp.lerpVectors(chaosPos, treePos, s), 0.08);
    if (s < 0.9) {
      g.rotation.x += 0.01;
      g.rotation.y += 0.015;
    } else {
      g.rotation.x *= 0.9;
      g.rotation.z *= 0.9;
      g.rotation.y += angleDiff(g.rotation.y, rotY) * 0.1;
    }
  });

  const r = size * 0.16;
  return (
    <group ref={ref} position={treePos}>
      <mesh>
        <boxGeometry args={[size, size, size]} />
        <meshStandardMaterial
          color={color} emissive={color} emissiveIntensity={0.12}
          roughness={0.45} metalness={0.25}
        />
      </mesh>
      <mesh material={ribbonMat}>
        <boxGeometry args={[size * 1.02, size * 1.02, r]} />
      </mesh>
      <mesh material={ribbonMat}>
        <boxGeometry args={[r, size * 1.02, size * 1.02]} />
      </mesh>
      <mesh position={[0, size * 0.55, 0]} material={ribbonMat}>
        <sphereGeometry args={[size * 0.14, 12, 12]} />
      </mesh>
    </group>
  );
};

// 树底下的一圈礼物（和树、彩球一样，炸开时飞散，聚合时落回）
export const Gifts = () => {
  const gifts = useMemo(() => {
    const list = [];
    for (let i = 0; i < GIFT_COUNT; i++) {
      const size = 0.8 + Math.random() * 1.0;
      const ang = (i / GIFT_COUNT) * Math.PI * 2 + Math.random() * 0.25;
      const rad = 5.2 + Math.random() * 4.3;
      list.push({
        key: i,
        size,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        rotY: Math.random() * Math.PI,
        // 树组整体下移了 2，所以局部 y = -6 + size/2 刚好落在地面(-8)上
        treePos: new THREE.Vector3(Math.cos(ang) * rad, -6 + size / 2, Math.sin(ang) * rad),
        chaosPos: new THREE.Vector3(
          (Math.random() - 0.5) * 32, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 22
        ),
      });
    }
    return list;
  }, []);

  return (
    <group>
      {gifts.map(({ key, ...g }) => <GiftBox key={key} {...g} />)}
    </group>
  );
};
