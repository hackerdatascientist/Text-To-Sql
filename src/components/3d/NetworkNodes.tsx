import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { connectionPairs, sceneNodes } from './config';

type PacketProps = {
  from: [number, number, number];
  to: [number, number, number];
  color: string;
  offset: number;
  reverse?: boolean;
};

function Packet({ from, to, color, offset, reverse = false }: PacketProps) {
  const ref = useRef<THREE.Mesh>(null);
  const start = useMemo(() => new THREE.Vector3(...(reverse ? to : from)), [from, to, reverse]);
  const end = useMemo(() => new THREE.Vector3(...(reverse ? from : to)), [from, to, reverse]);

  useFrame((state) => {
    if (!ref.current) return;
    const t = (state.clock.elapsedTime * 0.32 + offset) % 1;
    const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
    ref.current.position.lerpVectors(start, end, eased);
    const pulse = 0.55 + Math.sin(state.clock.elapsedTime * 4 + offset * 8) * 0.35;
    ref.current.scale.setScalar(pulse);
  });

  return (
    <mesh ref={ref}>
      <sphereGeometry args={[0.048, 12, 12]} />
      <meshBasicMaterial color={color} transparent opacity={0.95} blending={THREE.AdditiveBlending} depthWrite={false} />
    </mesh>
  );
}

export function NetworkNodes() {
  const geometry = useMemo(() => {
    const positions = new Float32Array(connectionPairs.length * 6);
    connectionPairs.forEach((pair, i) => {
      positions.set(pair.from, i * 6);
      positions.set(pair.to, i * 6 + 3);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  const nodeGeometry = useMemo(() => {
    const positions = new Float32Array(sceneNodes.length * 6);
    sceneNodes.forEach((node, i) => {
      positions.set(node.position, i * 6);
      positions.set([node.position[0] * 0.55, node.position[1] * 0.55, node.position[2] * 0.55], i * 6 + 3);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  return (
    <group>
      <lineSegments geometry={geometry}>
        <lineBasicMaterial
          color="#5c93ff"
          transparent
          opacity={0.28}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </lineSegments>
      <lineSegments geometry={nodeGeometry}>
        <lineBasicMaterial
          color="#a78bfa"
          transparent
          opacity={0.16}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </lineSegments>

      {connectionPairs.map((pair, index) => (
        <Packet
          key={`${pair.color}-${index}`}
          from={pair.from}
          to={pair.to}
          color={pair.color}
          offset={index * 0.27}
        />
      ))}
      {connectionPairs.map((pair, index) => (
        <Packet
          key={`rev-${pair.color}-${index}`}
          from={pair.from}
          to={pair.to}
          color="#67e8f9"
          offset={index * 0.27 + 0.5}
          reverse
        />
      ))}
    </group>
  );
}
