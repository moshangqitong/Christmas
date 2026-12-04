import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

const COUNT = 3500;

const SnowShader = {
  uniforms: { uTime: { value: 0 } },
  vertexShader: `
    uniform float uTime;
    attribute vec4 aSeed;   // x 相位  y 下落速度  z 大小
    varying float vAlpha;
    void main() {
      vec3 p = position;
      float H = 60.0;
      p.y = mod(p.y - uTime * aSeed.y, H) - 8.0;           // 从天上落到地面再循环
      p.x += sin(uTime * 0.5 + aSeed.x * 6.28318) * 1.2;   // 左右飘
      p.z += cos(uTime * 0.4 + aSeed.x * 6.28318) * 1.2;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * mv;
      gl_PointSize = aSeed.z * (320.0 / -mv.z);
      vAlpha = 0.35 + 0.65 * smoothstep(0.08, 0.3, aSeed.z);
    }
  `,
  fragmentShader: `
    varying float vAlpha;
    void main() {
      float d = length(gl_PointCoord - 0.5);
      float a = 1.0 - smoothstep(0.1, 0.5, d);
      if (a < 0.02) discard;
      gl_FragColor = vec4(vec3(0.85, 0.93, 1.0), a * vAlpha);
    }
  `,
};

export const Snowfall = () => {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const { pos, seed } = useMemo(() => {
    const pos = new Float32Array(COUNT * 3);
    const seed = new Float32Array(COUNT * 4);
    for (let i = 0; i < COUNT; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 90;
      pos[i * 3 + 1] = Math.random() * 60;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 90;
      seed[i * 4] = Math.random();
      seed[i * 4 + 1] = 1.2 + Math.random() * 2.3;
      seed[i * 4 + 2] = 0.08 + Math.random() * 0.22;
      seed[i * 4 + 3] = Math.random();
    }
    return { pos, seed };
  }, []);

  useFrame((s) => {
    if (mat.current) mat.current.uniforms.uTime.value = s.clock.getElapsedTime();
  });

  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={COUNT} array={pos} itemSize={3} />
        <bufferAttribute attach="attributes-aSeed" count={COUNT} array={seed} itemSize={4} />
      </bufferGeometry>
      <shaderMaterial
        ref={mat}
        args={[SnowShader]}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
};
