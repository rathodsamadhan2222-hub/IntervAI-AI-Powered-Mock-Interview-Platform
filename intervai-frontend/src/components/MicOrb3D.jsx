import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sphere, MeshDistortMaterial, Float, Ring } from '@react-three/drei';
import * as THREE from 'three';

export default function MicOrb3D({ isRecording, pace = 0 }) {
  const meshRef = useRef();
  const innerRef = useRef();

  useFrame((state) => {
    const time = state.clock.getElapsedTime();
    if (meshRef.current) {
      // Breathing effect
      const breathe = isRecording ? 1.2 + Math.sin(time * 5) * 0.1 : 1 + Math.sin(time * 2) * 0.05;
      meshRef.current.scale.set(breathe, breathe, breathe);
      
      // Distortion increases with pace/voice
      meshRef.current.material.distort = isRecording ? 0.4 + (pace / 100) * 0.3 : 0.2;
      meshRef.current.material.speed = isRecording ? 4 : 2;
    }

    if (innerRef.current) {
      innerRef.current.rotation.y = time * 2;
      innerRef.current.rotation.z = time * 1.5;
    }
  });

  return (
    <group>
      {/* Outer Glow Ring (Static/Subtle) */}
      <Ring args={[1.6, 1.62, 64]} rotation={[0, 0, 0]}>
        <meshBasicMaterial 
          color={isRecording ? "#06B6D4" : "#4F46E5"} 
          transparent 
          opacity={0.2} 
        />
      </Ring>

      {/* Central AI Assistant Orb */}
      <Float speed={3} rotationIntensity={1} floatIntensity={1}>
        <Sphere ref={meshRef} args={[1, 128, 128]}>
          <MeshDistortMaterial
            color={isRecording ? "#06B6D4" : "#4F46E5"}
            speed={2}
            distort={0.3}
            radius={1}
            roughness={0.05}
            metalness={1}
            emissive={isRecording ? "#06B6D4" : "#4F46E5"}
            emissiveIntensity={0.6}
            transparent
            opacity={0.85}
          />
        </Sphere>

        {/* Inner Glowing Core */}
        <Sphere ref={innerRef} args={[0.4, 32, 32]}>
          <meshBasicMaterial color="#FFFFFF" transparent opacity={0.4} />
        </Sphere>
      </Float>

      <pointLight position={[10, 10, 10]} intensity={2} color="#FFFFFF" />
      <pointLight position={[-10, -10, -10]} intensity={1} color="#8B5CF6" />
      {isRecording && <pointLight position={[0, 0, 2]} intensity={3} color="#06B6D4" />}
    </group>
  );
}
