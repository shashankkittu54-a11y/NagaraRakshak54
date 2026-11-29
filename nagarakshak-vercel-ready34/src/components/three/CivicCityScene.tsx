import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Float, RoundedBox, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { useReducedMotion } from 'motion/react';

const BUILDINGS: Array<{ x: number; z: number; h: number; w: number; color: string }> = [
  { x: -2.2, z: -1.4, h: 1.5, w: 0.72, color: '#0f766e' },
  { x: -1.25, z: -1.5, h: 2.1, w: 0.62, color: '#0e7490' },
  { x: 2.1, z: -1.25, h: 1.75, w: 0.7, color: '#1d4ed8' },
  { x: 1.2, z: -1.8, h: 1.1, w: 0.6, color: '#047857' },
  { x: -2.5, z: 0.85, h: 1.05, w: 0.66, color: '#0f766e' },
  { x: -1.35, z: 1.15, h: 1.65, w: 0.6, color: '#0369a1' },
  { x: 2.35, z: 0.95, h: 2.3, w: 0.66, color: '#4338ca' },
  { x: 1.25, z: 1.35, h: 1.25, w: 0.58, color: '#059669' },
];

function Shield({ reduce }: { reduce: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.95);
    shape.lineTo(0.72, 0.6);
    shape.lineTo(0.72, -0.25);
    shape.quadraticCurveTo(0.68, -0.78, 0, -1.05);
    shape.quadraticCurveTo(-0.68, -0.78, -0.72, -0.25);
    shape.lineTo(-0.72, 0.6);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelSize: 0.05,
      bevelThickness: 0.05,
      bevelSegments: 3,
    });
    geo.center();
    return geo;
  }, []);

  useFrame((state) => {
    if (!ref.current || reduce) return;
    ref.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.45) * 0.32;
    ref.current.position.y = Math.sin(state.clock.elapsedTime * 0.9) * 0.08;
  });

  return (
    <group ref={ref} position={[0, 1.05, 0]}>
      <mesh geometry={geometry} castShadow>
        <meshStandardMaterial
          color="#047857"
          metalness={0.65}
          roughness={0.22}
          emissive="#065f46"
          emissiveIntensity={0.35}
        />
      </mesh>
      <mesh position={[0, 0, 0.14]}>
        <ringGeometry args={[0.26, 0.34, 48]} />
        <meshBasicMaterial color="#fcd34d" transparent opacity={0.9} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, -0.05, 0.15]}>
        <coneGeometry args={[0.1, 0.26, 4]} />
        <meshBasicMaterial color="#fde68a" />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.35, 0.018, 8, 96]} />
        <meshBasicMaterial color="#34d399" transparent opacity={0.55} />
      </mesh>
    </group>
  );
}

function CityBlock({ reduce }: { reduce: boolean }) {
  const group = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!group.current || reduce) return;
    const targetY = state.pointer.x * 0.16;
    const targetX = -state.pointer.y * 0.1;
    group.current.rotation.y += (targetY + Math.sin(state.clock.elapsedTime * 0.12) * 0.1 - group.current.rotation.y) * 0.04;
    group.current.rotation.x += (targetX - 0.12 - group.current.rotation.x) * 0.04;
  });

  return (
    <group ref={group} rotation={[-0.12, 0.1, 0]} position={[0, -0.35, 0]}>
      <Float speed={reduce ? 0 : 1.1} rotationIntensity={reduce ? 0 : 0.08} floatIntensity={reduce ? 0 : 0.22}>
        <group>
          <RoundedBox args={[6.6, 0.28, 4.5]} radius={0.18} smoothness={4} receiveShadow>
            <meshStandardMaterial color="#e2f0ec" metalness={0.25} roughness={0.72} />
          </RoundedBox>

          {/* Roads */}
          <mesh position={[0, 0.155, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[6.1, 0.42]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.158, 0.05]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[4.1, 0.035]} />
            <meshBasicMaterial color="#fcd34d" transparent opacity={0.8} />
          </mesh>
          <mesh position={[0, 0.16, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
            <planeGeometry args={[3.8, 0.3]} />
            <meshStandardMaterial color="#a8b7c4" roughness={0.9} />
          </mesh>

          {BUILDINGS.map((building, index) => (
            <group key={`${building.x}-${building.z}`} position={[building.x, 0.16 + building.h / 2, building.z]}>
              <RoundedBox args={[building.w, building.h, building.w]} radius={0.06} smoothness={3} castShadow>
                <meshStandardMaterial color={building.color} metalness={0.4} roughness={0.38} />
              </RoundedBox>
              <mesh position={[0, building.h / 2 + 0.02, building.w / 2 + 0.015]}>
                <planeGeometry args={[building.w * 0.6, 0.07]} />
                <meshBasicMaterial color="#fde68a" transparent opacity={index % 2 ? 0.75 : 0.45} />
              </mesh>
            </group>
          ))}

          <Shield reduce={reduce} />

          {/* Floating civic pins */}
          {[
            [-2.7, 1.5, 1.3, '#f59e0b'],
            [2.65, 1.25, 1.55, '#ef4444'],
            [1.5, 1.05, -2.05, '#10b981'],
          ].map(([x, y, z, color], index) => (
            <Float key={index} speed={reduce ? 0 : 2} floatIntensity={reduce ? 0 : 0.5}>
              <group position={[x as number, y as number, z as number]}>
                <mesh>
                  <sphereGeometry args={[0.11, 16, 16]} />
                  <meshStandardMaterial color={color as string} emissive={color as string} emissiveIntensity={0.8} />
                </mesh>
                <mesh position={[0, -0.22, 0]}>
                  <coneGeometry args={[0.09, 0.24, 12]} />
                  <meshStandardMaterial color={color as string} />
                </mesh>
              </group>
            </Float>
          ))}
        </group>
      </Float>
    </group>
  );
}

const CivicCityScene: React.FC = () => {
  const reduce = useReducedMotion() ?? false;

  return (
    <Canvas
      shadows={false}
      dpr={[1, 1.5]}
      frameloop={reduce ? 'demand' : 'always'}
      camera={{ position: [0, 4.6, 8.5], fov: 42 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      style={{ background: 'transparent' }}
      aria-label="Interactive 3D Bengaluru civic city model"
    >
      <ambientLight intensity={0.85} />
      <directionalLight position={[4, 7, 5]} intensity={1.7} color="#fff7ed" />
      <pointLight position={[-5, 3, -4]} intensity={18} color="#22d3ee" distance={12} />
      <pointLight position={[5, 2, 4]} intensity={12} color="#34d399" distance={10} />
      <CityBlock reduce={reduce} />
      <Sparkles count={reduce ? 0 : 70} scale={[10, 5, 8]} size={2.2} speed={0.32} color="#6ee7b7" opacity={0.65} />
      <ContactShadows position={[0, -0.52, 0]} opacity={0.32} scale={11} blur={2.4} far={4} resolution={256} frames={1} />
    </Canvas>
  );
};

export default CivicCityScene;
