'use client';

import { useState } from 'react';
import { useGLTF } from '@react-three/drei';

export default function AltarModel({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, enablePick = false }) {
  const { scene } = useGLTF('https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/models/altar.glb');
  const [markers, setMarkers] = useState([]);

  const handlePickCoordinate = (e) => {
    if (!e.altKey) return;

    e.stopPropagation();

    const x = e.point.x.toFixed(3);
    const y = e.point.y.toFixed(3);
    const z = e.point.z.toFixed(3);
    const coordString = `[${x}, ${y}, ${z}]`;

    console.log(`✅ POI 坐标已捕获: ${coordString}`);

    navigator.clipboard.writeText(coordString).then(() => {
      console.log('📋 已复制到剪贴板');
    }).catch(err => console.error('复制失败', err));

    setMarkers(prev => [...prev, { id: Date.now(), position: [e.point.x, e.point.y, e.point.z] }]);
  };

  return (
    <group>
      <primitive
        object={scene}
        position={position}
        rotation={rotation}
        scale={[scale, scale, scale]}
        onClick={enablePick ? handlePickCoordinate : undefined}
        onPointerOver={enablePick ? (e) => { if (e.altKey) document.body.style.cursor = 'crosshair'; } : undefined}
        onPointerOut={enablePick ? () => { document.body.style.cursor = ''; } : undefined}
      />

      {markers.map(marker => (
        <mesh key={marker.id} position={marker.position}>
          <sphereGeometry args={[0.03, 16, 16]} />
          <meshBasicMaterial color="#ff0000" depthTest={false} />
        </mesh>
      ))}
    </group>
  );
}

useGLTF.preload('https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/models/altar.glb');
