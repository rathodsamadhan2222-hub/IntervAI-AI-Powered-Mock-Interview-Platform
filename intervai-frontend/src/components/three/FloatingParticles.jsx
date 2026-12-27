/**
 * FloatingParticles.jsx
 * Ambient background particle field using Three.js Points.
 */
import { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const unitNoise = (seed) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
};

function Particles({ count = 120 }) {
  const ref = useRef();

  const { positions, speeds } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const sp  = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3]     = (unitNoise(i * 4 + 1) - 0.5) * 20;
      pos[i * 3 + 1] = (unitNoise(i * 4 + 2) - 0.5) * 20;
      pos[i * 3 + 2] = (unitNoise(i * 4 + 3) - 0.5) * 10;
      sp[i]           = 0.002 + unitNoise(i * 4 + 4) * 0.004;
    }
    return { positions: pos, speeds: sp };
  }, [count]);

  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return g;
  }, [positions]);

  useFrame(() => {
    if (!ref.current) return;
    const pos = ref.current.geometry.attributes.position;
    for (let i = 0; i < count; i++) {
      pos.array[i * 3 + 1] += speeds[i];
      if (pos.array[i * 3 + 1] > 10) pos.array[i * 3 + 1] = -10;
    }
    pos.needsUpdate = true;
    ref.current.rotation.y += 0.0003;
  });

  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial
        size={0.05}
        color="#4F46E5"
        transparent
        opacity={0.4}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

export default function FloatingParticles({ className = '' }) {
  return (
    <Canvas
      className={className}
      camera={{ position: [0, 0, 8], fov: 75 }}
      gl={{ antialias: false, alpha: true }}
      dpr={1}
    >
      <ambientLight intensity={0.3} />
      <Particles count={150} />
    </Canvas>
  );
}
