import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { DatabaseCore } from './DatabaseCore';
import { DataParticles } from './DataParticles';
import { NetworkNodes } from './NetworkNodes';
import { useMediaQuery } from '../../hooks/useMediaQuery';

export default function HeroScene() {
  const compact = useMediaQuery('(max-width: 1023px)');

  return (
    <Canvas
      dpr={[1, compact ? 1.3 : 1.75]}
      camera={{ position: [0, 0.3, compact ? 9.6 : 7.9], fov: compact ? 48 : 41 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      style={{ background: 'transparent' }}
    >
      <ambientLight intensity={0.6} />
      <directionalLight position={[5, 6, 5]} intensity={1.15} color="#dbe7ff" />
      <pointLight position={[4.5, 2.5, 5]} intensity={30} distance={18} decay={2} color="#2f6bff" />
      <pointLight position={[-5.5, -3, -4]} intensity={22} distance={20} decay={2} color="#8b5cf6" />
      <Suspense fallback={null}>
        <group scale={compact ? 0.82 : 1}>
          <DatabaseCore />
          <NetworkNodes />
          <DataParticles />
        </group>
      </Suspense>
    </Canvas>
  );
}
