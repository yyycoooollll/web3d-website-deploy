'use client';

import { useEffect, useRef, useState, useImperativeHandle, forwardRef } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';

// 深度视频点云顶点着色器 - 锐利方形像素点，微弱距离衰减 + 深度雾化 + 背景剔除
const depthVertexShader = `
  attribute float aSize;
  attribute float aOpacity;
  attribute vec2 aUv;  // UV坐标（0-1范围）
  
  varying float vOpacity;
  varying vec2 vScreenPos;
  varying float vDepth;
  varying float vFogDepth;
  varying vec2 vUv;  // 传递UV坐标用于边缘羽化

  uniform float uTransitionIn; // 入场进度 (0.0 - 1.0)
  uniform float uDissolveProgress; // 溶解进度（0.0 - 1.0）
  uniform bool uUseParticleDissolve; // 仅 circle_src.mp4 使用粒子散开

  void main() {
    vOpacity = aOpacity;
    vUv = aUv;  // 传递UV坐标

    // ========== 沙粒聚拢位移（Sand Gathering） ==========
    // 基于UV生成稳定的伪随机噪声（多个维度）
    float noise = fract(sin(dot(vUv, vec2(12.9898, 78.233))) * 43758.5453);
    float noise2 = fract(sin(dot(vUv, vec2(32.1234, 55.789))) * 12345.6789);
    float noise3 = fract(sin(dot(vUv, vec2(78.5432, 23.456))) * 67890.1234);

    // 在入场初期给每个粒子一个随机高度偏移（Y轴），随uTransitionIn快速衰减
    vec3 displacedPos = position;
    float t = clamp(uTransitionIn, 0.0, 1.0);
    // Y轴：纵向下降（快速衰减）
    displacedPos.y += noise * (1.0 - t) * 6.5;
    // X轴：横向散落（增加混沌性）
    displacedPos.x += (noise2 - 0.5) * (1.0 - t) * 4.2;
    // Z轴：深度散落（增加体积感）
    displacedPos.z += (noise3 - 0.5) * (1.0 - t) * 3.8;

    // 计算视图空间位置
    vec4 mvPosition = modelViewMatrix * vec4(displacedPos, 1.0);

    // 距离衰减（保持原有风格）：避免远处过暗或过小
    float distanceAttenuation = 1.0 + (-mvPosition.z - 9.0) * 0.03;

    // ========== 粒子尺寸随入场进度增长 ==========
    float sizeScale = mix(0.01, 1.0, clamp(uTransitionIn, 0.0, 1.0));
    gl_PointSize = 2.5 * sizeScale * distanceAttenuation;

    gl_Position = projectionMatrix * mvPosition;

    // 归一化的屏幕坐标 (0.0 - 1.0)
    vScreenPos = gl_Position.xy / gl_Position.w * 0.5 + 0.5;

    // 记录两种深度值用于雾效应和背景剔除
    vDepth = -mvPosition.z / 100.0;
    vFogDepth = -mvPosition.z;  // 原始视图空间深度，用于手动雾化计算

    // ========== 粒子散开（仅 circle_src.mp4） ==========
    // 基于 uDissolveProgress 推进粒子位移，使其向外散开并带有随机抖动
    float d = clamp(uDissolveProgress, 0.0, 1.0);
    if (uUseParticleDissolve && d > 0.0) {
      // 以 UV 中心为基准生成方向
      vec2 center = vUv - vec2(0.5);
      float dist = length(center) + 0.0001;
      vec3 dir = normalize(vec3(center, 0.2));

      // 随机幅度基于噪声，保持每个粒子差异
      float rand = noise * 1.8 + noise2 * 0.6 + noise3 * 0.4;
      float spread = mix(1.0, 6.5, d) * rand;

      displacedPos += dir * spread * d;
      // 随着散开，适当缩小点尺寸
      float sizeScaleD = mix(1.0, 0.25, d);
      gl_PointSize *= sizeScaleD;
      // 更新 mvPosition（再次计算）
      mvPosition = modelViewMatrix * vec4(displacedPos, 1.0);
      gl_Position = projectionMatrix * mvPosition;
      vScreenPos = gl_Position.xy / gl_Position.w * 0.5 + 0.5;
      vDepth = -mvPosition.z / 100.0;
      vFogDepth = -mvPosition.z;
    }
  }
`;

// 深度视频点云片元着色器（锐利方形像素 + 体积感溶解 + 深度雾化 + 背景剔除）
const depthFragmentShader = `
  varying float vOpacity;
  varying vec2 vScreenPos;
  varying float vDepth;
  varying float vFogDepth;
  varying vec2 vUv;  // 原始纹理坐标
  
  uniform sampler2D uNoiseTexture;
  uniform sampler2D uColorTexture;
  uniform bool uHasColorTexture;
  uniform float uDissolveProgress;
  
  // ========== 雾化参数（可调节） ==========
  uniform float uFogNear;      // 雾化开始距离
  uniform float uFogFar;       // 雾化结束距离
  uniform float uFogDensity;   // 雾化密度 (0.0 - 1.0)
  uniform vec3 uFogColor;      // 雾的颜色（默认黑色）
  
  // ========== 背景剔除参数（可调节） ==========
  uniform float uDepthCullMin;      // 深度剔除下限 (默认 0.05)
  uniform float uDepthCullMax;      // 深度剔除上限 (默认 0.95)
  uniform bool uEnableDepthCull;    // 启用深度剔除
  uniform float uEdgeFeatherRange;  // UV边缘羽化范围 (默认 0.1)
  uniform bool uEnableEdgeMask;     // 启用UV边缘遮罩
  
  void main() {
    // ========== 基于深度的背景剔除 ==========
    // 检查深度值是否处于极端值（代表背景区域）
    if (uEnableDepthCull) {
      if (vDepth < uDepthCullMin || vDepth > uDepthCullMax) {
        discard;  // 丢弃该像素
      }
    }
    
    // ========== 基于UV的边缘羽化/剔除 ==========
    float edgeAlpha = 1.0;
    if (uEnableEdgeMask) {
      // 使用smoothstep计算距离四个边缘的遮罩
      float left = smoothstep(0.0, uEdgeFeatherRange, vUv.x);
      float right = smoothstep(1.0, 1.0 - uEdgeFeatherRange, vUv.x);
      float top = smoothstep(0.0, uEdgeFeatherRange, vUv.y);
      float bottom = smoothstep(1.0, 1.0 - uEdgeFeatherRange, vUv.y);
      
      // 合成边缘遮罩：所有边都要满足条件
      edgeAlpha = left * right * top * bottom;
      
      // 如果边缘alpha接近0，直接discard以避免半透明边缘
      if (edgeAlpha < 0.01) {
        discard;
      }
    }
    
    // ========== 保留方形像素点，不做圆形裁切 ==========
    // 让像素点直接使用 gl_PointCoord，产生方形的重叠融合效果
    
    // ========== 溶解效果：恢复原来的噪声溶解 ==========
    float noiseVal = texture2D(uNoiseTexture, vScreenPos).r;
    float dissolve = uDissolveProgress;
    float dissolveAlpha = 1.0;
    if (dissolve > 0.0) {
      float threshold = dissolve + (noiseVal - 0.5) * 0.3;
      dissolveAlpha = smoothstep(threshold - 0.15, threshold + 0.15, noiseVal);
    }
    
    // ========== 边缘发光效果（简化） ==========
    float edgeBurn = 0.0;
    
    // ========== 最终合成 - 方形像素 + 粒子散开淡出 + 边缘羽化 ==========
    float finalAlpha = vOpacity * dissolveAlpha * edgeAlpha;  // 乘以边缘遮罩
    vec3 finalColor;
    if (uHasColorTexture) {
      finalColor = texture2D(uColorTexture, vec2(vUv.x, 1.0 - vUv.y)).rgb;
    } else {
      finalColor = vec3(1.0) + vec3(edgeBurn * 0.2);
    }
    
    // ========== 深度衰减雾化效果 ==========
    // 计算距离摄像机的深度
    float fogDepth = vFogDepth;
    
    // 使用smoothstep将深度映射为雾化因子（0=无雾，1=完全雾化）
    float fogFactor = smoothstep(uFogNear, uFogFar, fogDepth);
    
    // 混合原色与雾色：远处颜色平滑过渡到黑色
    finalColor = mix(finalColor, uFogColor, fogFactor * uFogDensity);
    
    gl_FragColor = vec4(finalColor, finalAlpha);
  }
`;

export default forwardRef(function DepthVideoPointCloud({ src, colorSrc = null, useParticleDissolve = false }, ref) {
  const containerRef = useRef(null);
  const [loadError, setLoadError] = useState(null);
  const materialRef = useRef(null);
  const dissolveProgressRef = useRef(0);
  const dissolveTweenRef = useRef(null); // 跟踪当前溶解动画，用于切换视频时 kill
  const transitionInRef = useRef(0);
  const transitionTargetRef = useRef(1);
  const transitionElapsedRef = useRef(0);
  const transitionDurationRef = useRef(1.5); // 秒，平滑过渡时间（比原1.8s稍快，保持平缓）

  // ========== 暴露溶解方法给父组件 ==========
  useImperativeHandle(ref, () => ({
    triggerDissolve: () => {
      if (dissolveProgressRef.current >= 1) return;

      // 【修复】kill 之前的溶解动画，防止旧动画污染新视频材质
      if (dissolveTweenRef.current) {
        dissolveTweenRef.current.kill();
        dissolveTweenRef.current = null;
      }

      const dissolveObj = { value: 0 };
      dissolveTweenRef.current = gsap.to(dissolveObj, {
        value: 1.0,
        duration: 3.5,
        ease: 'power2.inOut',
        onUpdate() {
          dissolveProgressRef.current = dissolveObj.value;
          if (materialRef.current) {
            materialRef.current.uniforms.uDissolveProgress.value = dissolveObj.value;
          }
        },
      });
    }
  }), []);

  useEffect(() => {
    // ========== 视频源改变时重置溶解进度、过渡状态和错误状态 ==========
    dissolveProgressRef.current = 0;
    transitionInRef.current = 0;
    transitionElapsedRef.current = 0;
    transitionTargetRef.current = 1;
    transitionDurationRef.current = 1.5;
    setLoadError(null); // 【修复】切换视频源时清除之前的错误状态，防止旧错误遮罩覆盖新视频
    if (materialRef.current) {
      materialRef.current.uniforms.uDissolveProgress.value = 0;
      materialRef.current.uniforms.uHasColorTexture.value = false;
      if (materialRef.current.uniforms.uUseParticleDissolve !== undefined) {
        materialRef.current.uniforms.uUseParticleDissolve.value = useParticleDissolve;
      }
      materialRef.current.uniforms.uTransitionIn.value = 0;
    }

    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);
    scene.fog = new THREE.FogExp2(0x000000, 0.22);

    const camera = new THREE.PerspectiveCamera(48, container.clientWidth / container.clientHeight, 0.1, 100);
    camera.position.set(0, 0, 9);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setClearColor(0x000000, 1);
    container.appendChild(renderer.domElement);

    const columns = 320;
    const rows = 180;

    // ========== 适中的采样密度 - stride=1（原始密度）保留细腻细节 ==========
    const stride = 1;
    const sampledColumns = Math.floor(columns / stride);
    const sampledRows = Math.floor(rows / stride);
    const total = sampledColumns * sampledRows;
    const width = 12;
    const height = 6.75;

    const positions = new Float32Array(total * 3);
    const colors = new Float32Array(total * 3);
    const basePositions = new Float32Array(total * 3);
    const sizes = new Float32Array(total);
    const opacities = new Float32Array(total);
    const uvs = new Float32Array(total * 2);  // ========== 新增：UV坐标数组 ==========

    let pointerX = 0;
    let pointerY = 0;

    // 生成采样的点云几何体
    for (let y = 0; y < sampledRows; y += 1) {
      for (let x = 0; x < sampledColumns; x += 1) {
        const index = y * sampledColumns + x;
        const i3 = index * 3;
        const i2 = index * 2;  // ========== UV的2分量索引 ==========

        // 原始视频坐标（应用stride）
        const srcX = x * stride;
        const srcY = y * stride;

        const px = (srcX / (columns - 1) - 0.5) * width;
        const py = (0.5 - srcY / (rows - 1)) * height;

        positions[i3] = px;
        positions[i3 + 1] = py;
        positions[i3 + 2] = 0;

        basePositions[i3] = px;
        basePositions[i3 + 1] = py;
        basePositions[i3 + 2] = 0;

        colors[i3] = 1;
        colors[i3 + 1] = 1;
        colors[i3 + 2] = 1;

        // ========== 计算UV坐标 (0-1范围) ==========
        uvs[i2] = srcX / (columns - 1);      // U: 左到右 (0-1)
        uvs[i2 + 1] = srcY / (rows - 1);     // V: 上到下 (0-1)

        // ========== 适中的点大小 - 方形像素 ==========
        sizes[index] = 1.0;
        // ========== 恢复完全不透明 - 增强体积感 ==========
        opacities[index] = 1.0;
      }
    }

    const geometry = new THREE.BufferGeometry();
    const positionAttribute = new THREE.BufferAttribute(positions, 3);
    positionAttribute.setUsage(THREE.DynamicDrawUsage);
    const colorAttribute = new THREE.BufferAttribute(colors, 3);
    colorAttribute.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position', positionAttribute);
    geometry.setAttribute('color', colorAttribute);
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('aOpacity', new THREE.BufferAttribute(opacities, 1));
    geometry.setAttribute('aUv', new THREE.BufferAttribute(uvs, 2));  // ========== 新增：UV属性 ==========

    // 加载噪声贴图
    const textureLoader = new THREE.TextureLoader();
    let noiseTexture = null;

    textureLoader.load('https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/noise.png', (texture) => {
      // 设置纹理的 wrap 和 filter 模式
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
      texture.magFilter = THREE.LinearFilter;
      texture.minFilter = THREE.LinearMipMapLinearFilter;
      texture.needsUpdate = true;

      noiseTexture = texture;
      if (materialRef.current) {
        materialRef.current.uniforms.uNoiseTexture.value = texture;
      }
    });

    // 创建自定义ShaderMaterial（锐利方形点 + 体积感 + 深度雾化 + 背景剔除）
    const material = new THREE.ShaderMaterial({
      vertexShader: depthVertexShader,
      fragmentShader: depthFragmentShader,
      transparent: true,
      uniforms: {
        uNoiseTexture: { value: noiseTexture },
        uColorTexture: { value: null },
        uHasColorTexture: { value: false },
        uDissolveProgress: { value: 0.0 },
        uUseParticleDissolve: { value: useParticleDissolve },
        uTransitionIn: { value: 0.0 },
        // ========== 雾化参数 ==========
        uFogNear: { value: 10 },        // 雾化开始距离（从相机）
        uFogFar: { value: 50 },        // 雾化结束距离（完全雾化）
        uFogDensity: { value: 0.99 },     // 雾化强度（0.0 - 1.0）
        uFogColor: { value: new THREE.Color(0x000000) },  // 黑色雾
        // ========== 背景剔除参数 ==========
        uDepthCullMin: { value: 0.07 },          // 深度剔除下限
        uDepthCullMax: { value: 0.88 },          // 深度剔除上限
        uEnableDepthCull: { value: true },       // 启用深度剔除
        uEdgeFeatherRange: { value: 0.26 },       // UV边缘羽化范围
        uEnableEdgeMask: { value: true },        // 启用UV边缘遮罩
      },
      blending: THREE.NormalBlending,  // 正常混合模式
      depthWrite: true,                 // 启用深度写入
      side: THREE.DoubleSide,
      fog: false,                       // 禁用内置雾 - 使用手动实现
    });

    materialRef.current = material;
    // 暴露材质到 window 便于调试（不会影响生产逻辑）
    if (typeof window !== 'undefined') window.__depthMaterial = materialRef.current;

    // ========== 暴露材质参数调节接口（全局可访问） ==========
    // 统一调节所有材质参数：雾化、深度剔除、UV边缘遮罩
    const setMaterialParams = (params) => {
      if (materialRef.current && materialRef.current.uniforms) {
        // ========== 雾化参数 ==========
        if (params.fogNear !== undefined) {
          materialRef.current.uniforms.uFogNear.value = params.fogNear;
        }
        if (params.fogFar !== undefined) {
          materialRef.current.uniforms.uFogFar.value = params.fogFar;
        }
        if (params.fogDensity !== undefined) {
          materialRef.current.uniforms.uFogDensity.value = Math.max(0, Math.min(1, params.fogDensity));
        }
        if (params.fogColor !== undefined) {
          if (typeof params.fogColor === 'string') {
            materialRef.current.uniforms.uFogColor.value.setStyle(params.fogColor);
          } else {
            materialRef.current.uniforms.uFogColor.value.copy(params.fogColor);
          }
        }

        // ========== 深度剔除参数 ==========
        if (params.depthCullMin !== undefined) {
          materialRef.current.uniforms.uDepthCullMin.value = Math.max(0, Math.min(1, params.depthCullMin));
        }
        if (params.depthCullMax !== undefined) {
          materialRef.current.uniforms.uDepthCullMax.value = Math.max(0, Math.min(1, params.depthCullMax));
        }
        if (params.enableDepthCull !== undefined) {
          materialRef.current.uniforms.uEnableDepthCull.value = Boolean(params.enableDepthCull);
        }

        // ========== UV边缘羽化参数 ==========
        if (params.edgeFeatherRange !== undefined) {
          materialRef.current.uniforms.uEdgeFeatherRange.value = Math.max(0, Math.min(0.5, params.edgeFeatherRange));
        }
        if (params.enableEdgeMask !== undefined) {
          materialRef.current.uniforms.uEnableEdgeMask.value = Boolean(params.enableEdgeMask);
        }
      }
    };

    // 暴露到window对象便于控制台调试 - 支持快捷别名
    window.setDepthCloudParams = setMaterialParams;
    window.setDepthCloudFog = setMaterialParams;  // 向后兼容旧名称

    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    scene.add(points);

    const canvas = document.createElement('canvas');
    canvas.width = columns;
    canvas.height = rows;
    const context = canvas.getContext('2d', { willReadFrequently: true });

    if (!context) {
      setLoadError('Unable to analyze the depth video.');
      return () => {
        geometry.dispose();
        material.dispose();
        renderer.dispose();
        if (container.contains(renderer.domElement)) {
          container.removeChild(renderer.domElement);
        }
      };
    }

    // ========== 色彩视频支持 ==========
    let colorCanvas = null;
    let colorContext = null;
    let colorVideo = null;
    let colorVideoReady = false;
    const colorHandlers = {};

    if (colorSrc) {
      colorCanvas = document.createElement('canvas');
      colorCanvas.width = columns;
      colorCanvas.height = rows;
      colorContext = colorCanvas.getContext('2d', { willReadFrequently: true });

      if (!colorContext) {
        setLoadError('Unable to analyze the color video.');
        return () => {
          geometry.dispose();
          material.dispose();
          renderer.dispose();
          if (container.contains(renderer.domElement)) {
            container.removeChild(renderer.domElement);
          }
        };
      }

      colorVideo = document.createElement('video');
      colorVideo.src = colorSrc;
      colorVideo.loop = true;
      colorVideo.muted = true;
      colorVideo.playsInline = true;
      colorVideo.crossOrigin = 'anonymous';
      colorVideo.preload = 'auto';

      colorHandlers.canplay = () => {
        colorVideoReady = true;
        // 创建 VideoTexture 并设到 shader uniforms
        if (colorVideo && materialRef.current) {
          const colorTexture = new THREE.VideoTexture(colorVideo);
          colorTexture.colorSpace = THREE.SRGBColorSpace;
          materialRef.current.uniforms.uColorTexture.value = colorTexture;
          materialRef.current.uniforms.uHasColorTexture.value = true;
        }
        if (colorVideo && video.paused === false) {
          colorVideo.play().catch(() => {
            // 色彩视频播放失败，但不阻断主流程
          });
        }
      };

      colorHandlers.error = () => {
        // 色彩视频加载失败，但不影响深度视频的显示
      };

      colorVideo.addEventListener('canplay', colorHandlers.canplay);
      colorVideo.addEventListener('error', colorHandlers.error);
      colorVideo.load();
    }

    const video = document.createElement('video');
    video.src = src;
    video.loop = true;
    video.muted = true;
    video.playsInline = true;
    video.crossOrigin = 'anonymous';
    video.preload = 'auto';

    const handleCanPlay = () => {
      video.play().catch(() => {
        setLoadError('The browser blocked autoplay for the depth video.');
      });

      if (colorVideo && colorVideoReady) {
        colorVideo.play().catch(() => {
          // 色彩视频播放失败，但不阻断主流程
        });
      }
    };

    const handleError = () => {
      setLoadError('Depth video failed to load.');
    };

    video.addEventListener('canplay', handleCanPlay);
    video.addEventListener('error', handleError);
    video.load();

    const handlePointerMove = (event) => {
      pointerX = (event.clientX / window.innerWidth) * 2 - 1;
      pointerY = (event.clientY / window.innerHeight) * 2 - 1;
    };

    const handleResize = () => {
      const { clientWidth, clientHeight } = container;
      camera.aspect = clientWidth / clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(clientWidth, clientHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('resize', handleResize);

    let animationFrameId = 0;
    const clock = new THREE.Clock();

    const renderFrame = () => {
      animationFrameId = window.requestAnimationFrame(renderFrame);

      if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        context.drawImage(video, 0, 0, columns, rows);
        const frame = context.getImageData(0, 0, columns, rows).data;

        // ========== 提取色彩帧 ==========
        let colorFrame = null;
        if (colorVideo && colorContext && colorVideo.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
          colorContext.drawImage(colorVideo, 0, 0, columns, rows);
          colorFrame = colorContext.getImageData(0, 0, columns, rows).data;
        }

        for (let i = 0; i < total; i += 1) {
          const i3 = i * 3;

          // ========== 根据stride调整像素索引 ==========
          // 从采样点的索引反推原始像素坐标
          const y_sample = Math.floor(i / sampledColumns);
          const x_sample = i % sampledColumns;
          const y_original = y_sample * stride;
          const x_original = x_sample * stride;
          const pixelIndex = (y_original * columns + x_original) * 4;

          // 边界检查，确保不超出数组范围
          if (pixelIndex + 2 >= frame.length) continue;

          // ========== 从深度视频提取亮度用于深度计算 ==========
          const r = frame[pixelIndex];
          const g = frame[pixelIndex + 1];
          const b = frame[pixelIndex + 2];
          const luminance = (r * 0.299 + g * 0.587 + b * 0.114) / 255;
          const boosted = THREE.MathUtils.smoothstep(luminance, 0.015, 1);
          const contrast = Math.pow(boosted, 0.3);
          const depth = THREE.MathUtils.lerp(-4.8, 4.2, contrast);
          const shimmer = Math.sin(i * 0.017 + video.currentTime * 2.5) * 0.004;

          positions[i3] = basePositions[i3];
          positions[i3 + 1] = basePositions[i3 + 1];
          positions[i3 + 2] += (depth + shimmer - positions[i3 + 2]) * 0.4;

          // ========== 处理颜色：优先使用色彩视频，否则用深度的亮度 ==========
          if (colorFrame) {
            // 从色彩视频直接取 RGB 并归一化
            colors[i3] = colorFrame[pixelIndex] / 255;
            colors[i3 + 1] = colorFrame[pixelIndex + 1] / 255;
            colors[i3 + 2] = colorFrame[pixelIndex + 2] / 255;
          } else {
            // 原来的行为：基于深度的亮度
            const intensity = THREE.MathUtils.clamp(Math.pow(contrast, 0.18) * 2.8 - 0.72, 0, 1);
            colors[i3] = intensity;
            colors[i3 + 1] = intensity;
            colors[i3 + 2] = intensity;
          }
        }

        positionAttribute.needsUpdate = true;
        colorAttribute.needsUpdate = true;
      }

      points.rotation.x += ((-pointerY * 0.08) - points.rotation.x) * 0.035;
      points.rotation.y += ((pointerX * 0.14) - points.rotation.y) * 0.035;
      points.position.x += ((pointerX * 0.18) - points.position.x) * 0.025;
      points.position.y += ((-pointerY * 0.1) - points.position.y) * 0.025;

      // ========== 更新入场过渡（平缓线性过渡） ==========
      const delta = clock.getDelta();
      transitionElapsedRef.current += delta;
      const dur = Math.max(0.001, transitionDurationRef.current || 1.5);
      // 平缓线性过渡，整体加快但保持平滑
      const progress = Math.min(1, transitionElapsedRef.current / dur);

      transitionInRef.current = THREE.MathUtils.lerp(0, 1, progress);
      if (materialRef.current && materialRef.current.uniforms && materialRef.current.uniforms.uTransitionIn) {
        materialRef.current.uniforms.uTransitionIn.value = transitionInRef.current;
      }

      renderer.render(scene, camera);
    };

    renderFrame();

    return () => {
      // 【修复】kill 溶解动画，防止切换到新视频后旧动画污染新材质
      if (dissolveTweenRef.current) {
        dissolveTweenRef.current.kill();
        dissolveTweenRef.current = null;
      }
      window.cancelAnimationFrame(animationFrameId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);
      video.pause();
      video.removeEventListener('canplay', handleCanPlay);
      video.removeEventListener('error', handleError);
      if (colorVideo) {
        colorVideo.pause();
        if (colorHandlers.canplay) {
          colorVideo.removeEventListener('canplay', colorHandlers.canplay);
        }
        if (colorHandlers.error) {
          colorVideo.removeEventListener('error', colorHandlers.error);
        }
        if (colorCanvas && colorContext) {
          colorContext.clearRect(0, 0, colorCanvas.width, colorCanvas.height);
        }
      }
      geometry.dispose();
      material.dispose();
      if (noiseTexture) {
        noiseTexture.dispose();
      }
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [src, colorSrc, useParticleDissolve]);

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="absolute inset-0" />
      {loadError && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/70 px-6 text-center text-white">
          <div>
            <p className="text-[clamp(9px,1.1vw,12px)] uppercase tracking-[0.35em] text-white/60">Depth Scene Error</p>
            <p className="mt-4 text-[clamp(11px,1.3vw,16px)]">{loadError}</p>
          </div>
        </div>
      )}
    </div>
  );
});
