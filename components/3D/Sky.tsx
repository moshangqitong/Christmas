import React from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

// 渐变夜空 + 三层流动的极光（全部在片元着色器里算，几乎不耗性能）
const SkyShader = {
  uniforms: { uTime: { value: 0 } },
  vertexShader: `
    varying vec3 vDir;
    void main() {
      vDir = normalize(position);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform float uTime;
    varying vec3 vDir;

    void main() {
      vec3 d = normalize(vDir);
      float y = d.y;

      // 夜空渐变：地平线偏亮蓝，天顶接近黑
      vec3 zenith  = vec3(0.004, 0.008, 0.035);
      vec3 mid     = vec3(0.010, 0.035, 0.150);
      vec3 horizon = vec3(0.020, 0.070, 0.260);
      vec3 col = mix(horizon, mid, smoothstep(0.0, 0.35, y));
      col = mix(col, zenith, smoothstep(0.3, 0.9, y));

      // 极光：沿方位角 a 展开的几条波浪光带
      float a = atan(d.z, d.x);
      float t = uTime * 0.3;   // 极光流动速度（想更慢就把 0.3 改小）
      vec3 aur = vec3(0.0);
      for (int i = 0; i < 3; i++) {
        float fi = float(i);
        float c = 0.30 + fi * 0.08
                + 0.070 * sin(a * 2.0 + t * (0.12 + fi * 0.05) + fi * 2.0)
                + 0.035 * sin(a * 5.0 - t * 0.25 + fi);
        float w = 0.09 + 0.03 * sin(a * 3.0 + t * 0.2 + fi);
        float k = (y - c) / w;
        float band = exp(-k * k);
        // 竖向"光帘"纹理
        float curtain = 0.55 + 0.45 * sin(a * 38.0 + sin(a * 7.0 + t * 0.6) * 3.0 + t * 0.5 + fi * 3.0);
        // 蓝 ↔ 青绿 渐变
        vec3 tint = mix(vec3(0.05, 0.35, 1.00), vec3(0.05, 0.90, 0.70),
                        0.5 + 0.5 * sin(a * 2.0 + fi * 2.0 + t * 0.1));
        aur += tint * band * curtain * (0.55 - fi * 0.10);
      }
      col += aur * smoothstep(0.02, 0.15, y);

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

export const Sky = () => {
  const mat = React.useRef<THREE.ShaderMaterial>(null);
  useFrame((state) => {
    if (mat.current) mat.current.uniforms.uTime.value = state.clock.getElapsedTime();
  });
  return (
    <mesh renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[160, 48, 32]} />
      <shaderMaterial
        ref={mat}
        args={[SkyShader]}
        side={THREE.BackSide}
        depthWrite={false}
        depthTest={false}
        fog={false}
      />
    </mesh>
  );
};
