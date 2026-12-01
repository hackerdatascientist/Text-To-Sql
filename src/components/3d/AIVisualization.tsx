import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { makeGlowTexture } from './config';

function NeuralCore() {
  const glow = useMemo(() => makeGlowTexture(), []);
  const shell = useRef<THREE.Group>(null);
  const dots = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (shell.current) {
      shell.current.rotation.y += delta * 0.24;
      shell.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.35) * 0.14;
    }
    if (dots.current) dots.current.rotation.y -= delta * 0.4;
  });

  return (
    <group>
      <sprite scale={[4.2, 4.2, 1]}>
        <spriteMaterial
          map={glow}
          color="#6a5bff"
          transparent
          opacity={0.55}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>

      <group ref={shell}>
        <mesh>
          <icosahedronGeometry args={[1.15, 1]} />
          <meshBasicMaterial color="#8ab8ff" wireframe transparent opacity={0.55} />
        </mesh>
        <mesh scale={0.72}>
          <icosahedronGeometry args={[1.15, 0]} />
          <meshBasicMaterial color="#a78bfa" wireframe transparent opacity={0.5} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.55, 32, 32]} />
          <meshStandardMaterial
            color="#0d1c38"
            emissive="#5c93ff"
            emissiveIntensity={0.9}
            metalness={0.9}
            roughness={0.2}
          />
        </mesh>
        <mesh scale={0.82}>
          <sphereGeometry args={[0.55, 24, 24]} />
          <meshBasicMaterial
            color="#bcd7ff"
            transparent
            opacity={0.22}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>

      <group ref={dots}>
        {Array.from({ length: 8 }).map((_, i) => {
          const angle = (i / 8) * Math.PI * 2;
          const radius = 1.65 + (i % 2) * 0.22;
          return (
            <mesh key={i} position={[Math.cos(angle) * radius, Math.sin(angle * 1.5) * 0.55, Math.sin(angle) * radius]}>
              <sphereGeometry args={[0.04, 10, 10]} />
              <meshBasicMaterial color={i % 2 ? '#22d3ee' : '#a78bfa'} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

export default function AIVisualization() {
  return (
    <Canvas
      dpr={[1, 1.6]}
      camera={{ position: [0, 0, 5.2], fov: 44 }}
      gl={{ antialias: true, alpha: true }}
      style={{ background: 'transparent' }}
    >
      <ambientLight intensity={0.7} />
      <pointLight position={[3, 3, 4]} intensity={24} distance={14} decay={2} color="#5c93ff" />
      <pointLight position={[-3, -2, -3]} intensity={18} distance={14} decay={2} color="#a78bfa" />
      <NeuralCore />
    </Canvas>
  );
}
