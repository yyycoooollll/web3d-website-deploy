'use client';

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

const MODEL_SRC = '/models/Shrine%20Room.glb';
const MOVE_BOUNDS = {
  x: 1.62,
  minZ: -1.72,
  maxZ: 1.52,
};
const CAMERA_HEIGHT = 1.12;

function ShrineRoom() {
  const { scene } = useGLTF(MODEL_SRC);

  const clonedScene = useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const center = box.getCenter(new THREE.Vector3());
    clone.position.set(-center.x, -box.min.y, -center.z);
    clone.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    return clone;
  }, [scene]);

  return <primitive object={clonedScene} scale={1} />;
}

function FirstPersonRig({ onPointerLockChange }) {
  const { camera, gl } = useThree();
  const keysRef = useRef(new Set());
  const yawRef = useRef(0);
  const pitchRef = useRef(0);
  const lockedRef = useRef(false);
  const directionRef = useRef(new THREE.Vector3());
  const eulerRef = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));

  useEffect(() => {
    camera.position.set(MOVE_BOUNDS.x, CAMERA_HEIGHT, MOVE_BOUNDS.maxZ);
    camera.rotation.set(0, 0, 0);
    camera.fov = 68;
    camera.near = 0.05;
    camera.updateProjectionMatrix();
  }, [camera]);

  useEffect(() => {
    const canvas = gl.domElement;

    const requestLock = () => {
      if (document.pointerLockElement !== canvas) {
        canvas.requestPointerLock?.();
      }
    };

    const handlePointerLock = () => {
      lockedRef.current = document.pointerLockElement === canvas;
      onPointerLockChange?.(lockedRef.current);
    };

    const handleMouseMove = (event) => {
      if (!lockedRef.current) return;
      yawRef.current -= event.movementX * 0.0018;
      pitchRef.current -= event.movementY * 0.0018;
      pitchRef.current = THREE.MathUtils.clamp(pitchRef.current, -1.18, 1.18);
    };

    const handleKeyDown = (event) => {
      keysRef.current.add(event.code);
    };

    const handleKeyUp = (event) => {
      keysRef.current.delete(event.code);
    };

    canvas.addEventListener('click', requestLock);
    document.addEventListener('pointerlockchange', handlePointerLock);
    document.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      canvas.removeEventListener('click', requestLock);
      document.removeEventListener('pointerlockchange', handlePointerLock);
      document.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      if (document.pointerLockElement === canvas) {
        document.exitPointerLock?.();
      }
    };
  }, [gl, onPointerLockChange]);

  useFrame((_, delta) => {
    eulerRef.current.set(pitchRef.current, yawRef.current, 0);
    camera.quaternion.setFromEuler(eulerRef.current);

    directionRef.current.set(0, 0, 0);
    if (keysRef.current.has('KeyW') || keysRef.current.has('ArrowUp')) directionRef.current.z -= 1;
    if (keysRef.current.has('KeyS') || keysRef.current.has('ArrowDown')) directionRef.current.z += 1;

    if (directionRef.current.lengthSq() === 0) return;

    directionRef.current.normalize();
    const speed = keysRef.current.has('ShiftLeft') || keysRef.current.has('ShiftRight') ? 3.1 : 1.8;

    camera.position.z += directionRef.current.z * speed * delta;
    camera.position.x = MOVE_BOUNDS.x;
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, MOVE_BOUNDS.minZ, MOVE_BOUNDS.maxZ);
    camera.position.y = CAMERA_HEIGHT;
  });

  return null;
}

function GLBWalkContent({ onPointerLockChange }) {
  return (
    <>
      <color attach="background" args={['#050505']} />
      <fog attach="fog" args={['#050505', 6, 18]} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[4, 7, 5]} intensity={2.2} castShadow />
      <pointLight position={[-2, 2.4, 2]} intensity={1.4} distance={8} />
      <Suspense fallback={null}>
        <ShrineRoom />
      </Suspense>
      <FirstPersonRig onPointerLockChange={onPointerLockChange} />
    </>
  );
}

export default function GLBWalkScene() {
  const [isLocked, setIsLocked] = useState(false);

  return (
    <div className="absolute inset-0 bg-black">
      <Canvas
        shadows
        dpr={[1, 1.75]}
        gl={{ antialias: true }}
        className="h-full w-full cursor-crosshair"
      >
        <GLBWalkContent onPointerLockChange={setIsLocked} />
      </Canvas>

      <div className="pointer-events-none absolute inset-x-0 bottom-8 z-10 flex justify-center px-6">
        <div className="rounded border border-white/15 bg-black/40 px-4 py-3 text-center text-white/80 backdrop-blur-sm">
          <p className="m-0 text-[clamp(11px,1.4vw,15px)] tracking-[0.16em]">
            {isLocked ? 'W/S 前后移动 / 鼠标观看 / ESC 退出控制' : '点击进入第一人称场景'}
          </p>
        </div>
      </div>
    </div>
  );
}
