'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, RoundedBox } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  MATERIAL_OPTIONS,
  SIZE_OPTIONS,
  STUFFING_OPTIONS,
} from '@/features/pricing/options';
import type { MattressConfiguration } from '@/types/domain';

interface MattressSceneProps {
  configuration: MattressConfiguration;
  cutaway: boolean;
  resetCounter: number;
  reducedMotion: boolean;
}

function CameraController({ resetCounter }: { resetCounter: number }) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera } = useThree();

  useEffect(() => {
    if (resetCounter === 0) return;
    camera.position.set(2.9, 2.0, 3.1);
    camera.lookAt(0, 0.1, 0);
    if (controlsRef.current) {
      controlsRef.current.target.set(0, 0.1, 0);
      controlsRef.current.update();
    }
  }, [resetCounter, camera]);

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={false}
      minDistance={2.2}
      maxDistance={6.0}
      maxPolarAngle={Math.PI / 2 - 0.05}
      enableDamping
      dampingFactor={0.08}
    />
  );
}

function MattressModel({
  configuration,
  cutaway,
}: {
  configuration: MattressConfiguration;
  cutaway: boolean;
}) {
  const dimensions = useMemo(() => {
    const baseDims =
      configuration.size === 'custom' && configuration.customDimensions
        ? {
            width: configuration.customDimensions.widthInches,
            length: configuration.customDimensions.lengthInches,
          }
        : SIZE_OPTIONS[configuration.size].dimensionsInches ?? { width: 60, length: 78 };

    const thicknessIn = configuration.thicknessInches ?? 8;
    // Scale inches to Three.js scene units (1 unit ≈ 30 inches)
    const width = baseDims.width / 30;
    const length = baseDims.length / 30;
    const height = thicknessIn / 30;

    return { width, length, height };
  }, [configuration]);

  const materialColor = MATERIAL_OPTIONS[configuration.material]?.colorHex ?? '#C8D3DC';
  const stuffingColor = STUFFING_OPTIONS[configuration.stuffing]?.colorHex ?? '#E8DFC8';

  const coreHeight = dimensions.height * 0.56;
  const comfortHeight = dimensions.height * 0.28;
  const topCoverHeight = dimensions.height * 0.16;

  const isSpring =
    configuration.material === 'pocket-spring' ||
    configuration.material === 'bonnell-spring' ||
    configuration.material === 'hybrid';

  const liftComfort = cutaway ? 0.26 : 0;
  const liftTop = cutaway ? 0.52 : 0;
  const cutawayWidth = cutaway ? dimensions.width * 0.94 : dimensions.width;

  return (
    <group position={[0, -dimensions.height / 2, 0]}>
      {/* Base Support Core */}
      <RoundedBox
        args={[dimensions.width, coreHeight, dimensions.length]}
        radius={0.03}
        smoothness={3}
        position={[0, coreHeight / 2, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={materialColor} roughness={0.75} metalness={0.05} />
      </RoundedBox>

      {/* Subtle Coil Indicators in Cutaway for Spring/Hybrid */}
      {cutaway && isSpring && (
        <group position={[0, coreHeight + 0.01, 0]}>
          {[-0.45, -0.15, 0.15, 0.45].map((rx) =>
            [-0.6, -0.2, 0.2, 0.6].map((rz) => (
              <mesh
                key={`${rx}-${rz}`}
                position={[rx * dimensions.width * 0.6, 0, rz * dimensions.length * 0.6]}
              >
                <cylinderGeometry args={[0.05, 0.05, 0.04, 12]} />
                <meshStandardMaterial color="#4D5B66" metalness={0.5} roughness={0.35} />
              </mesh>
            ))
          )}
        </group>
      )}

      {/* Comfort / Stuffing Layer */}
      <RoundedBox
        args={[cutawayWidth, comfortHeight, dimensions.length * (cutaway ? 0.95 : 1)]}
        radius={0.025}
        smoothness={3}
        position={[cutaway ? 0.06 : 0, coreHeight + comfortHeight / 2 + liftComfort, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={stuffingColor} roughness={0.82} metalness={0.02} />
      </RoundedBox>

      {/* Quilted Top Fabric Cover */}
      <RoundedBox
        args={[
          dimensions.width * (cutaway ? 0.92 : 1.005),
          topCoverHeight,
          dimensions.length * (cutaway ? 0.92 : 1.005),
        ]}
        radius={0.03}
        smoothness={3}
        position={[
          cutaway ? 0.12 : 0,
          coreHeight + comfortHeight + topCoverHeight / 2 + liftTop,
          0,
        ]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#F7F4EC" roughness={0.9} metalness={0} />
      </RoundedBox>

      {/* Subtle Side Piping Band */}
      {!cutaway && (
        <mesh position={[0, coreHeight + comfortHeight, 0]}>
          <boxGeometry
            args={[dimensions.width + 0.015, 0.02, dimensions.length + 0.015]}
          />
          <meshStandardMaterial color="#1B3630" roughness={0.6} />
        </mesh>
      )}
    </group>
  );
}

export default function MattressScene({
  configuration,
  cutaway,
  resetCounter,
  reducedMotion,
}: MattressSceneProps) {
  return (
    <Canvas
      shadows={!reducedMotion}
      dpr={[1, 2]}
      camera={{ position: [2.9, 2.0, 3.1], fov: 38 }}
      className="h-full w-full"
    >
      <color attach="background" args={['#F3EFE6']} />
      <ambientLight intensity={0.85} />
      <directionalLight position={[4, 6, 4]} intensity={1.1} castShadow={!reducedMotion} />
      <directionalLight position={[-4, 3, -3]} intensity={0.35} />

      <MattressModel configuration={configuration} cutaway={cutaway} />

      {/* Ground shadow plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.32, 0]} receiveShadow>
        <planeGeometry args={[12, 12]} />
        <meshStandardMaterial color="#ECE7DC" roughness={1} />
      </mesh>

      <CameraController resetCounter={resetCounter} />
    </Canvas>
  );
}
