import * as THREE from 'three';

/**
 * 解析 .splat 文件，返回 { positions: Float32Array, colors: Float32Array }
 * 仅支持 xyzrgba 格式（每点32字节）
 */
export async function loadSplatPointCloud(url) {
    const response = await fetch(url);
    const buffer = await response.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    const pointStride = 32;
    const numPoints = Math.floor(bytes.length / pointStride);
    const positions = new Float32Array(numPoints * 3);
    const colors = new Float32Array(numPoints * 3);
    for (let i = 0; i < numPoints; i++) {
        const base = i * pointStride;
        // xyz
        positions[i * 3 + 0] = new DataView(buffer, base, 4).getFloat32(0, true);
        positions[i * 3 + 1] = new DataView(buffer, base + 4, 4).getFloat32(0, true);
        positions[i * 3 + 2] = new DataView(buffer, base + 8, 4).getFloat32(0, true);
        // rgb (sRGB转线性)
        colors[i * 3 + 0] = Math.pow(bytes[base + 24] / 255, 2.2);
        colors[i * 3 + 1] = Math.pow(bytes[base + 25] / 255, 2.2);
        colors[i * 3 + 2] = Math.pow(bytes[base + 26] / 255, 2.2);
    }
    return { positions, colors };
}
