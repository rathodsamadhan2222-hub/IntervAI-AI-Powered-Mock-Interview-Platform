/**
 * MicVisualizer.jsx
 * 3D microphone-inspired visualization with pulsing rings.
 * Receives isRecording prop to animate.
 */
import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function MicCore({ isRecording, pace = 0 }) {
  const coreRef  = useRef();
  const ring1Ref = useRef();
  const ring2Ref = useRef();
  const ring3Ref = useRef();

  useFrame((state) => {
    const t    = state.clock.getElapsedTime();
    const pulse = isRecording ? 1 + Math.sin(t * 6) * 0.08 + (pace / 100) * 0.12 : 1;

    if (coreRef.current)  coreRef.current.scale.setScalar(pulse);
    if (ring1Ref.current) {
      ring1Ref.current.scale.setScalar(isRecording ? 1 + Math.sin(t * 5 + 0.5) * 0.15 : 1);
      ring1Ref.current.material.opacity = isRecording ? 0.4 + Math.sin(t * 4) * 0.2 : 0.15;
    }
    if (ring2Ref.current) {
      ring2Ref.current.scale.setScalar(isRecording ? 1 + Math.sin(t * 4 + 1.0) * 0.2 : 1);
      ring2Ref.current.material.opacity = isRecording ? 0.3 + Math.sin(t * 3) * 0.15 : 0.1;
    }
    if (ring3Ref.current) {
      ring3Ref.current.scale.setScalar(isRecording ? 1 + Math.sin(t * 3 + 1.5) * 0.25 : 1);
      ring3Ref.current.material.opacity = isRecording ? 0.2 + Math.sin(t * 2) * 0.1 : 0.06;
    }
  });

  return (
    <group>
      {/* Core sphere */}
      <mesh ref={coreRef}>
        <sphereGeometry args={[0.4, 32, 32]} />
        <meshStandardMaterial
          color={isRecording ? '#EF4444' : '#4F46E5'}
          emissive={isRecording ? '#EF4444' : '#4F46E5'}
          emissiveIntensity={isRecording ? 0.6 : 0.3}
          roughness={0.2}
          metalness={0.8}
        />
      </mesh>

      {/* Pulse rings */}
      {[
        { ref: ring1Ref, r: 0.85, color: isRecording ? '#EF4444' : '#4F46E5' },
        { ref: ring2Ref, r: 1.3,  color: '#7C3AED' },
        { ref: ring3Ref, r: 1.8,  color: '#06B6D4' },
      ].map(({ ref, r, color }, i) => (
        <mesh key={i} ref={ref}>
          <torusGeometry args={[r, 0.015, 8, 64]} />
          <meshBasicMaterial color={color} transparent opacity={0.2} />
        </mesh>
      ))}

      {/* Stand stem */}
      <mesh position={[0, -0.9, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 0.8, 16]} />
        <meshStandardMaterial color="#6B7280" metalness={0.9} roughness={0.1} />
      </mesh>

      {/* Base */}
      <mesh position={[0, -1.35, 0]}>
        <torusGeometry args={[0.35, 0.04, 8, 32]} />
        <meshStandardMaterial color="#6B7280" metalness={0.9} roughness={0.1} />
      </mesh>
    </group>
  );
}

export default function MicVisualizer({ isRecording = false, pace = 0, className = '' }) {
  return (
    <Canvas
      className={className}
      camera={{ position: [0, 0, 4], fov: 50 }}
      gl={{ antialias: true, alpha: true }}
      dpr={[1, 2]}
    >
      <ambientLight intensity={0.6} />
      <pointLight position={[3,  3, 3]} color="#4F46E5" intensity={2} />
      <pointLight position={[-3, -3, 3]} color="#06B6D4" intensity={1.5} />
      <MicCore isRecording={isRecording} pace={pace} />
    </Canvas>
  );
}
