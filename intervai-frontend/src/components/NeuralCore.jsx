import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float, Sphere, MeshDistortMaterial, Points, PointMaterial, Line } from '@react-three/drei';
import * as THREE from 'three';

export default function NeuralCore({ mouse }) {
  const coreRef = useRef();
  const groupRef = useRef();

  // Generate particles for the neural network
  const particlesCount = 150;
  const positions = useMemo(() => {
    const pos = new Float32Array(particlesCount * 3);
    for (let i = 0; i < particlesCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 6;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 6;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 6;
    }
    return pos;
  }, []);

  useFrame((state) => {
    const time = state.clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.rotation.y = time * 0.05;
      groupRef.current.rotation.z = Math.sin(time * 0.1) * 0.1;
      
      if (mouse) {
        groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, mouse.current[1] * 0.2, 0.1);
        groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, mouse.current[0] * 0.2, 0.1);
      }
    }
    if (coreRef.current) {
      coreRef.current.rotation.x = Math.sin(time * 0.2) * 0.2;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Central Neural Sphere */}
      <Float speed={2} rotationIntensity={0.5} floatIntensity={0.5}>
        <Sphere ref={coreRef} args={[1.2, 128, 128]}>
          <MeshDistortMaterial
            color="#4F46E5"
            speed={2}
            distort={0.3}
            radius={1}
            roughness={0.1}
            metalness={0.9}
            emissive="#4F46E5"
            emissiveIntensity={0.4}
            transparent
            opacity={0.8}
          />
        </Sphere>
      </Float>

      {/* Connection Points */}
      <Points positions={positions}>
        <PointMaterial
          transparent
          color="#06B6D4"
          size={0.04}
          sizeAttenuation={true}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          opacity={0.6}
        />
      </Points>

      {/* Subtle Connections */}
      {useMemo(() => (
        Array.from({ length: 20 }).map((_, i) => (
          <Line
            key={i}
            points={[
              [0, 0, 0],
              [
                (Math.random() - 0.5) * 5,
                (Math.random() - 0.5) * 5,
                (Math.random() - 0.5) * 5
              ]
            ]}
            color="#4F46E5"
            lineWidth={0.5}
            transparent
            opacity={0.15}
          />
        ))
      ), [])}

      <ambientLight intensity={0.5} />
      <pointLight position={[5, 5, 5]} intensity={2} color="#8B5CF6" />
      <pointLight position={[-5, -5, -5]} intensity={1} color="#06B6D4" />
    </group>
  );
}
