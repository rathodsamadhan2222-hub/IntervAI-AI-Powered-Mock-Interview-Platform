/**
 * AnimatedBrain.jsx
 * Holographic particle brain that slowly rotates, reacts to mouse movement.
 * Uses React Three Fiber + @react-three/drei.
 */
import { useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';

import * as THREE from 'three';

const unitNoise = (seed) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
};

// ── Particle cloud forming a brain-like ellipsoid ────────────────────────────
function BrainParticles({ mouseX, mouseY }) {
  const pointsRef = useRef();
  const count = 2000;

  const { positions, colors } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const color1 = new THREE.Color('#4F46E5'); // indigo
    const color2 = new THREE.Color('#06B6D4'); // cyan
    const color3 = new THREE.Color('#7C3AED'); // violet

    for (let i = 0; i < count; i++) {
      // Brain-like ellipsoid shape with noise
      const theta = unitNoise(i * 4 + 1) * Math.PI * 2;
      const phi   = Math.acos(2 * unitNoise(i * 4 + 2) - 1);
      const r     = 1.8 + (unitNoise(i * 4 + 3) - 0.5) * 0.6;

      // Flatten top/bottom to look like a brain
      const x = r * Math.sin(phi) * Math.cos(theta) * 1.2;
      const y = r * Math.cos(phi) * 0.85 + (unitNoise(i * 4 + 4) - 0.5) * 0.3;
      const z = r * Math.sin(phi) * Math.sin(theta) * 0.9;

      pos[i * 3]     = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;

      // Color gradient based on y position
      const t = (y + 2) / 4;
      const blended = t < 0.5
        ? color1.clone().lerp(color3, t * 2)
        : color3.clone().lerp(color2, (t - 0.5) * 2);

      col[i * 3]     = blended.r;
      col[i * 3 + 1] = blended.g;
      col[i * 3 + 2] = blended.b;
    }
    return { positions: pos, colors: col };
  }, []);

  useFrame((state) => {
    if (!pointsRef.current) return;
    const t = state.clock.getElapsedTime();
    // Slow auto-rotation
    pointsRef.current.rotation.y = t * 0.12 + mouseX.current * 0.5;
    pointsRef.current.rotation.x = Math.sin(t * 0.08) * 0.2 + mouseY.current * 0.3;
  });

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color',    new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [positions, colors]);

  return (
    <points ref={pointsRef} geometry={geometry}>
      <pointsMaterial
        size={0.025}
        vertexColors
        transparent
        opacity={0.85}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

// ── Neural connection lines ───────────────────────────────────────────────────
function NeuralLines() {
  const lineRef = useRef();
  const count   = 40;

  const lines = useMemo(() => {
    const result = [];
    for (let i = 0; i < count; i++) {
      const start = new THREE.Vector3(
        (unitNoise(i * 6 + 1) - 0.5) * 3.5,
        (unitNoise(i * 6 + 2) - 0.5) * 3,
        (unitNoise(i * 6 + 3) - 0.5) * 2.5,
      );
      const end = new THREE.Vector3(
        (unitNoise(i * 6 + 4) - 0.5) * 3.5,
        (unitNoise(i * 6 + 5) - 0.5) * 3,
        (unitNoise(i * 6 + 6) - 0.5) * 2.5,
      );
      result.push([start, end]);
    }
    return result;
  }, []);

  return (
    <group ref={lineRef}>
      {lines.map((pts, i) => {
        const geometry = new THREE.BufferGeometry().setFromPoints(pts);
        return (
          <line key={i} geometry={geometry}>
            <lineBasicMaterial
              color={i % 3 === 0 ? '#4F46E5' : i % 3 === 1 ? '#06B6D4' : '#7C3AED'}
              transparent
              opacity={0.15 + unitNoise(i + 901) * 0.1}
            />
          </line>
        );
      })}
    </group>
  );
}

// ── Floating ring ─────────────────────────────────────────────────────────────
function FloatingRing({ radius, color, speed, phase }) {
  const ref = useRef();
  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.getElapsedTime();
    ref.current.rotation.x = t * speed + phase;
    ref.current.rotation.y = t * speed * 0.7 + phase;
  });
  return (
    <mesh ref={ref}>
      <torusGeometry args={[radius, 0.008, 8, 64]} />
      <meshBasicMaterial color={color} transparent opacity={0.35} />
    </mesh>
  );
}

// ── Scene ─────────────────────────────────────────────────────────────────────
function Scene({ mouseX, mouseY }) {
  return (
    <>
      <ambientLight intensity={0.5} />
      <pointLight position={[5, 5, 5]}  color="#4F46E5" intensity={2} />
      <pointLight position={[-5, -5, 5]} color="#06B6D4" intensity={1.5} />
      <BrainParticles mouseX={mouseX} mouseY={mouseY} />
      <NeuralLines />
      <FloatingRing radius={2.5} color="#4F46E5" speed={0.15} phase={0} />
      <FloatingRing radius={3.2} color="#06B6D4" speed={0.10} phase={1.5} />
      <FloatingRing radius={2.0} color="#7C3AED" speed={0.20} phase={3.0} />
    </>
  );
}

// ── Exported component ────────────────────────────────────────────────────────
export default function AnimatedBrain({ className = '' }) {
  const mouseX = useRef(0);
  const mouseY = useRef(0);

  useEffect(() => {
    const handleMouse = (e) => {
      mouseX.current = (e.clientX / window.innerWidth  - 0.5) * 2;
      mouseY.current = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('mousemove', handleMouse);
    return () => window.removeEventListener('mousemove', handleMouse);
  }, []);

  return (
    <Canvas
      className={className}
      camera={{ position: [0, 0, 5], fov: 60 }}
      gl={{ antialias: true, alpha: true }}
      dpr={[1, 2]}
    >
      <Scene mouseX={mouseX} mouseY={mouseY} />
    </Canvas>
  );
}
