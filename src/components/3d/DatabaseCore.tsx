import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Edges, Float } from '@react-three/drei';
import * as THREE from 'three';
import { makeGlowTexture, sceneNodes, type SceneNodeConfig } from './config';

function DbCylinder({ color }: { color: string }) {
  return (
    <group>
      <mesh>
        <cylinderGeometry args={[0.44, 0.44, 0.4, 40, 1, false]} />
        <meshStandardMaterial
          color="#091322"
          emissive={color}
          emissiveIntensity={0.16}
          metalness={0.9}
          roughness={0.24}
        />
      </mesh>
      <mesh position={[0, 0.202, 0]}>
        <cylinderGeometry args={[0.45, 0.45, 0.008, 40]} />
        <meshBasicMaterial color={color} transparent opacity={0.9} />
      </mesh>
      <mesh position={[0, -0.202, 0]}>
        <cylinderGeometry args={[0.45, 0.45, 0.008, 40]} />
        <meshBasicMaterial color={color} transparent opacity={0.55} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[0.462, 0.462, 0.42, 14, 1, true]} />
        <meshBasicMaterial color={color} wireframe transparent opacity={0.2} />
      </mesh>
      <pointLight position={[0, 0, 0.6]} intensity={1.6} distance={2.4} color={color} />
    </group>
  );
}

function DocumentStack({ color }: { color: string }) {
  return (
    <group rotation={[0.22, -0.5, 0.12]}>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[i * 0.07, i * -0.09, i * 0.055]} rotation={[0, i * 0.05, 0]}>
          <boxGeometry args={[0.46, 0.6, 0.035]} />
          <meshStandardMaterial
            color="#0a1524"
            emissive={color}
            emissiveIntensity={0.12 + i * 0.03}
            metalness={0.75}
            roughness={0.3}
            transparent
            opacity={0.96}
          />
          <Edges scale={1.002} threshold={12} color={color} />
        </mesh>
      ))}
      <mesh position={[0.2, -0.18, 0.14]}>
        <sphereGeometry args={[0.035, 10, 10]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </group>
  );
}

function Satellite({ config }: { config: SceneNodeConfig }) {
  const spin = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (spin.current) spin.current.rotation.y += delta * 0.45;
  });

  if (config.kind === 'node') {
    return (
      <group position={config.position} scale={config.scale ?? 1}>
        <mesh>
          <sphereGeometry args={[0.12, 20, 20]} />
          <meshStandardMaterial
            color={config.color}
            emissive={config.color}
            emissiveIntensity={1.1}
            roughness={0.2}
          />
        </mesh>
        <mesh scale={2.6}>
          <sphereGeometry args={[0.12, 12, 12]} />
          <meshBasicMaterial
            color={config.color}
            transparent
            opacity={0.14}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>
    );
  }

  return (
    <group position={config.position} scale={config.scale ?? 1}>
      <Float speed={1.6} rotationIntensity={0.5} floatIntensity={0.9}>
        <group ref={spin}>
          {config.kind === 'cylinder' ? (
            <DbCylinder color={config.color} />
          ) : (
            <DocumentStack color={config.color} />
          )}
        </group>
      </Float>
    </group>
  );
}

export function DatabaseCore() {
  const glow = useMemo(() => makeGlowTexture(), []);
  const parallax = useRef<THREE.Group>(null);
  const rings = useRef<THREE.Group>(null);
  const orbit = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const { pointer } = state;
    const group = parallax.current;
    if (group) {
      const targetY = pointer.x * 0.32;
      const targetX = -pointer.y * 0.2;
      group.rotation.y += (targetY - group.rotation.y) * Math.min(1, delta * 2.2);
      group.rotation.x += (targetX - group.rotation.x) * Math.min(1, delta * 2.2);
    }
    if (rings.current) rings.current.rotation.z += delta * 0.06;
    if (orbit.current) orbit.current.rotation.y -= delta * 0.22;
  });

  return (
    <group ref={parallax}>
      <sprite scale={[8.5, 8.5, 1]}>
        <spriteMaterial
          map={glow}
          color="#2f6bff"
          transparent
          opacity={0.38}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>

      <Float speed={1.15} rotationIntensity={0.22} floatIntensity={0.5}>
        <group>
          <mesh>
            <sphereGeometry args={[1.0, 48, 48]} />
            <meshStandardMaterial
              color="#0a1a33"
              emissive="#1d51e6"
              emissiveIntensity={0.5}
              metalness={0.95}
              roughness={0.18}
            />
          </mesh>

          <mesh>
            <icosahedronGeometry args={[1.32, 1]} />
            <meshBasicMaterial color="#7aa8ff" wireframe transparent opacity={0.2} />
          </mesh>

          <mesh scale={0.92}>
            <icosahedronGeometry args={[1.0, 0]} />
            <meshBasicMaterial color="#a78bfa" wireframe transparent opacity={0.16} />
          </mesh>

          <mesh scale={0.62}>
            <sphereGeometry args={[1, 32, 32]} />
            <meshBasicMaterial
              color="#8ab8ff"
              transparent
              opacity={0.35}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>

          <sprite scale={[2.6, 2.6, 1]}>
            <spriteMaterial
              map={glow}
              color="#dbe7ff"
              transparent
              opacity={0.75}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </sprite>

          <group ref={rings}>
            <mesh rotation={[Math.PI / 2.1, 0, 0.2]}>
              <torusGeometry args={[1.85, 0.006, 8, 160]} />
              <meshBasicMaterial color="#5c93ff" transparent opacity={0.65} />
            </mesh>
            <mesh rotation={[Math.PI / 2.5, 0.6, -0.3]}>
              <torusGeometry args={[2.12, 0.004, 8, 160]} />
              <meshBasicMaterial color="#a78bfa" transparent opacity={0.45} />
            </mesh>
            <mesh rotation={[Math.PI / 1.8, -0.35, 0.5]}>
              <torusGeometry args={[2.45, 0.003, 8, 160]} />
              <meshBasicMaterial color="#22d3ee" transparent opacity={0.3} />
            </mesh>
          </group>

          <group ref={orbit}>
            {Array.from({ length: 3 }).map((_, i) => {
              const angle = (i / 3) * Math.PI * 2;
              return (
                <mesh key={i} position={[Math.cos(angle) * 1.55, Math.sin(angle) * 0.5, Math.sin(angle) * 1.2]}>
                  <sphereGeometry args={[0.045, 12, 12]} />
                  <meshBasicMaterial color="#bcd7ff" transparent opacity={0.9} />
                </mesh>
              );
            })}
          </group>
        </group>
      </Float>

      {sceneNodes.map((node) => (
        <Satellite key={node.id} config={node} />
      ))}
    </group>
  );
}
