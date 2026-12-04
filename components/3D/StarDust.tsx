import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useTreeStore } from '../../stores/useTreeStore';

const COUNT = 6000;

// 视频里炸开后的"星河"：白/冰蓝/暖金的小光点绕中心旋转。
// 树形态时它们贴在树表面当作微弱的闪点。
const DustShader = {
  uniforms: { uTime: { value: 0 }, uStrength: { value: 1 } },
  vertexShader: `
    uniform float uTime;
    uniform float uStrength;
    attribute vec3 aChaos;
    attribute vec4 aRand;
    varying vec3 vColor;
    varying float vAlpha;

    void main() {
      vec3 chaos = aChaos;
      float r = length(chaos.xz);
      float ang = uTime * 0.18 / (0.15 + r * 0.05);       // 内圈转得快，外圈慢
      float cs = cos(ang), sn = sin(ang);
      chaos.xz = vec2(cs * chaos.x - sn * chaos.z, sn * chaos.x + cs * chaos.z);
      chaos.y += sin(uTime * 0.6 + aRand.x * 20.0) * 0.4;

      float s = uStrength;
      float k = smoothstep(0.0, 1.0, clamp(s * 1.1 - aRand.y * 0.1, 0.0, 1.0));
      vec3 p = mix(chaos, position, k);

      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * mv;

      float tw = 0.6 + 0.4 * sin(uTime * (0.9 + aRand.z * 1.4) + aRand.x * 40.0);
      gl_PointSize = (0.12 + aRand.w * 0.35) * (1.0 + (1.0 - s) * 0.8) * (300.0 / -mv.z);

      vec3 cold = vec3(0.70, 0.88, 1.00);
      vec3 warm = vec3(1.00, 0.86, 0.55);
      vColor = mix(cold, warm, step(0.75, aRand.z));
      vAlpha = tw * mix(0.95, 0.25, s);
    }
  `,
  fragmentShader: `
    varying vec3 vColor;
    varying float vAlpha;
    void main() {
      float d = length(gl_PointCoord - 0.5);
      float a = (1.0 - smoothstep(0.0, 0.5, d)) + (1.0 - smoothstep(0.0, 0.1, d)) * 0.6;
      if (a < 0.03) discard;
      gl_FragColor = vec4(vColor, a * vAlpha);
    }
  `,
};

export const StarDust = () => {
  const mat = useRef<THREE.ShaderMaterial>(null);

  const { treePos, chaosPos, rand } = useMemo(() => {
    const treePos = new Float32Array(COUNT * 3);
    const chaosPos = new Float32Array(COUNT * 3);
    const rand = new Float32Array(COUNT * 4);
    for (let i = 0; i < COUNT; i++) {
      // 树表面（与 Foliage 同一个圆锥：y∈[-6,9]，半径 (9-y)*0.4）
      const y = 9 - 15 * Math.sqrt(Math.random());
      const r = (9 - y) * 0.4 * (1.0 + Math.random() * 0.12);
      const a = Math.random() * Math.PI * 2;
      treePos.set([r * Math.cos(a), y, r * Math.sin(a)], i * 3);

      // 炸开：球壳，稍微压扁
      const u = Math.random() * 2 - 1;
      const t = Math.random() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      const rad = 4 + Math.pow(Math.random(), 0.8) * 24;
      chaosPos.set([s * Math.cos(t) * rad, u * rad * 0.7, s * Math.sin(t) * rad], i * 3);

      rand.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
    }
    return { treePos, chaosPos, rand };
  }, []);

  useFrame((state) => {
    if (!mat.current) return;
    mat.current.uniforms.uTime.value = state.clock.getElapsedTime();
    mat.current.uniforms.uStrength.value = useTreeStore.getState().interactionStrength;
  });

  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={COUNT} array={treePos} itemSize={3} />
        <bufferAttribute attach="attributes-aChaos" count={COUNT} array={chaosPos} itemSize={3} />
        <bufferAttribute attach="attributes-aRand" count={COUNT} array={rand} itemSize={4} />
      </bufferGeometry>
      <shaderMaterial
        ref={mat}
        args={[DustShader]}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
};
