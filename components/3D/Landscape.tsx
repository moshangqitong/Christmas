import React, { useMemo } from 'react';
import * as THREE from 'three';

// 与 Scene 里 ContactShadows 的高度一致：树根部在世界坐标 y = -8
export const GROUND_Y = -8.05;

const GroundShader = {
  uniforms: {},
  vertexShader: `
    varying vec2 vXY;
    void main() {
      vXY = position.xy;   // 圆盘旋转前的 xy 即地面坐标
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    varying vec2 vXY;
    void main() {
      float r = length(vXY);
      vec3 snow    = vec3(0.040, 0.100, 0.280);
      vec3 deep    = vec3(0.012, 0.035, 0.120);
      vec3 horizon = vec3(0.020, 0.070, 0.260);

      vec3 col = mix(snow, deep, smoothstep(10.0, 90.0, r));
      col = mix(col, horizon, smoothstep(90.0, 160.0, r));

      // 树底下的暖色光晕
      float glow = exp(-r * r / 110.0);
      col += vec3(0.95, 0.55, 0.20) * glow * 0.55;

      // 雪地上零星的闪点
      vec2 cell = floor(vXY * 2.5);
      float s = step(0.996, fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453));
      col += vec3(0.5, 0.6, 0.9) * s * 0.35 * (1.0 - smoothstep(0.0, 70.0, r));

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

// 简单的可复现随机数
const rand = (seed: number) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const LAYERS = [
  { r: [95, 118], h: [30, 56], count: 24, color: '#1f45a0', emissive: '#0c2260' },
  { r: [68, 88],  h: [16, 32], count: 22, color: '#163484', emissive: '#08184a' },
];

export const Landscape = () => {
  const mountains = useMemo(() => {
    const rnd = rand(2026);
    const list: any[] = [];
    LAYERS.forEach((L, li) => {
      for (let i = 0; i < L.count; i++) {
        const ang = ((i + rnd() * 0.8) / L.count) * Math.PI * 2;
        const rad = L.r[0] + rnd() * (L.r[1] - L.r[0]);
        const h = L.h[0] + rnd() * (L.h[1] - L.h[0]);
        const w = h * (0.75 + rnd() * 0.35);
        list.push({
          key: `${li}-${i}`,
          x: Math.cos(ang) * rad, z: Math.sin(ang) * rad,
          h, w, rot: rnd() * Math.PI, color: L.color, emissive: L.emissive,
        });
      }
    });
    return list;
  }, []);

  return (
    <group>
      {/* 雪地 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, GROUND_Y, 0]}>
        <circleGeometry args={[170, 64]} />
        <shaderMaterial args={[GroundShader]} />
      </mesh>

      {/* 雪山（四棱锥 + 山顶积雪） */}
      {mountains.map((m) => (
        <group key={m.key} position={[m.x, GROUND_Y, m.z]} rotation={[0, m.rot, 0]}>
          <mesh position={[0, m.h / 2, 0]} scale={[m.w, m.h, m.w]}>
            <coneGeometry args={[1, 1, 5]} />
            <meshStandardMaterial
              color={m.color} emissive={m.emissive} emissiveIntensity={0.8}
              roughness={1} metalness={0} flatShading envMapIntensity={0.15}
            />
          </mesh>
          <mesh
            position={[0, m.h - (m.h * 0.34) / 2, 0]}
            scale={[m.w * 0.355, m.h * 0.34, m.w * 0.355]} /* 半径略大一点，避免和山体重合产生闪烁(z-fighting) */
          >
            <coneGeometry args={[1, 1, 5]} />
            <meshStandardMaterial
              color="#b9cdf5" emissive="#6f8fd8" emissiveIntensity={0.35}
              roughness={1} metalness={0} flatShading envMapIntensity={0.15}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
};
