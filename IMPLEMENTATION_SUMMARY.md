# 完整代码实现 - 水波特效集成

## 📁 文件清单

```
src/components/airaw/
├── MemorySplatScene.jsx          ✅ 更新（集成特效）
├── UnderWaterDistortion.js       ✅ 新建（自定义特效）
├── AIRawScene.jsx                ✅ 更新（状态机）
├── DepthVideoPointCloud.jsx      （保持不变）
├── GLBWalkScene.jsx              （保持不变）
└── Starfield.tsx                 （保持不变）

根目录/
├── UNDERWATER_DISTORTION_GUIDE.md     ✅ 新建（详细指南）
├── WATER_EFFECT_QUICK_REFERENCE.md    ✅ 新建（快速参考）
├── package.json                        ✅ 更新（新增依赖）
└── README.md                          （保持不变）
```

---

## 1️⃣ UnderWaterDistortion.js - 完整代码

**位置**: `src/components/airaw/UnderWaterDistortion.js`

```javascript
/**
 * UnderWaterDistortion 自定义后期处理特效
 * 使用正弦波来模拟水下的柔和波浪扭曲
 */

import { Effect } from 'postprocessing';
import { Uniform } from 'three';

const fragmentShader = `
uniform float uTime;
uniform float uFrequency;
uniform float uSpeed;
uniform float uAmplitude;

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  // 计算两个方向的正弦波扭曲，创建水波效果
  float distortionX = sin(uv.y * uFrequency + uTime * uSpeed) * uAmplitude;
  float distortionY = sin(uv.x * uFrequency + uTime * uSpeed * 0.7) * uAmplitude;
  
  // 应用扭曲到 UV 坐标
  vec2 distortedUv = uv + vec2(distortionX, distortionY);
  
  // 采样扭曲后的纹理颜色
  vec4 sampledColor = texture2D(inputBuffer, distortedUv);
  
  // 输出最终颜色
  outputColor = sampledColor;
}
`;

export class UnderWaterDistortion extends Effect {
  constructor({
    frequency = 4.0,    // 波纹密集度
    speed = 1.0,        // 水波流动速度
    amplitude = 0.008,  // 扭曲幅度（轻柔）
  } = {}) {
    super('UnderWaterDistortion', fragmentShader, {
      uniforms: new Map([
        ['uTime', new Uniform(0)],
        ['uFrequency', new Uniform(frequency)],
        ['uSpeed', new Uniform(speed)],
        ['uAmplitude', new Uniform(amplitude)],
      ]),
    });

    this.time = 0;
    this.frequency = frequency;
    this.speed = speed;
    this.amplitude = amplitude;
  }

  // 更新 uniforms，在每一帧调用
  update(renderer, inputBuffer, deltaTime) {
    this.time += deltaTime;
    this.uniforms.get('uTime').value = this.time;
  }

  // 暴露参数修改接口
  setFrequency(value) {
    this.frequency = value;
    this.uniforms.get('uFrequency').value = value;
  }

  setSpeed(value) {
    this.speed = value;
    this.uniforms.get('uSpeed').value = value;
  }

  setAmplitude(value) {
    this.amplitude = value;
    this.uniforms.get('uAmplitude').value = value;
  }

  getFrequency() {
    return this.frequency;
  }

  getSpeed() {
    return this.speed;
  }

  getAmplitude() {
    return this.amplitude;
  }
}
```

---

## 2️⃣ MemorySplatScene.jsx - 关键更改部分

**位置**: `src/components/airaw/MemorySplatScene.jsx`

### 导入部分
```javascript
'use client';

import { Suspense, Component, useRef, useEffect } from 'react';
import { Canvas, useThree, useFrame } from '@react-three/fiber';
import { Splat, OrbitControls, Html, PerspectiveCamera } from '@react-three/drei';
import { EffectComposer } from '@react-three/postprocessing';
import { RenderPass } from 'postprocessing';
import * as THREE from 'three';
import { UnderWaterDistortion } from '@/components/airaw/UnderWaterDistortion';
```

### SplatContent 函数 - 核心变更
```javascript
function SplatContent() {
  const { scene, gl, camera, size } = useThree();
  const effectComposerRef = useRef(null);
  const distortionEffectRef = useRef(null);

  // 初始化 EffectComposer
  useEffect(() => {
    const composer = new EffectComposer(gl, {
      multisampling: 8,
    });

    // 设置场景渲染通道
    const renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);

    // 创建水波扭曲特效
    // 参数预设：轻柔、缓慢、梦幻的水波效果
    const distortionEffect = new UnderWaterDistortion({
      frequency: 3.5,      // 波纹密集度（较低=波纹稀疏）
      speed: 0.35,         // 水波流动速度（很慢）
      amplitude: 0.006,    // 扭曲幅度（0.006=轻微扭曲）
    });

    composer.addPass(distortionEffect);
    effectComposerRef.current = composer;
    distortionEffectRef.current = distortionEffect;

    // 处理窗口大小变化
    const handleResize = () => {
      composer.setSize(window.innerWidth, window.innerHeight);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      composer.dispose();
    };
  }, [scene, camera, gl]);

  // 每帧更新 EffectComposer
  useFrame((state, delta) => {
    if (effectComposerRef.current) {
      effectComposerRef.current.render(delta);
    }
  });

  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 1.55, 8.8]} fov={50} near={0.1} far={2000} />
      <ambientLight intensity={1.2} />
      <pointLight position={[10, 10, 10]} intensity={0.8} />

      <ErrorBoundary>
        <Suspense fallback={<LoadingFallback />}>
          <Splat src="/models/hometown.splat" position={[0, 0, 0]} scale={1} />
        </Suspense>
      </ErrorBoundary>

      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        autoRotate={false}
        enablePan={false}
        minDistance={4.5}
        maxDistance={18}
        enableZoom={true}
      />
    </>
  );
}
```

### Canvas 配置 - 更新部分
```javascript
export default function MemorySplatScene() {
  return (
    <Canvas
      style={{
        width: '100%',
        height: '100%',
      }}
      gl={{
        powerPreference: 'high-performance',
        antialias: true,
      }}
      onCreated={(state) => {
        // EffectComposer 会处理渲染
        state.gl.autoClear = true;
        state.gl.shadowMap.enabled = true;
        state.gl.toneMapping = THREE.AgXToneMapping;
        state.scene.background = new THREE.Color(0, 0, 0);
      }}
    >
      <SplatContent />
    </Canvas>
  );
}
```

---

## 3️⃣ AIRawScene.jsx - 状态机更改

### 导入部分 - 添加这一行
```javascript
import MemorySplatScene from '@/components/airaw/MemorySplatScene';
```

### 状态声明 - 添加这一行
```javascript
const [stage, setStage] = useState('chapter1'); // 'chapter1' | 'chapter2' | 'chapter2_splat'
```

### 修改状态切换函数
```javascript
const openChapter2 = () => {
  if (!isCircleDepthVideo || isDepthTransitioning || showChapter2) return;
  setShowChapter2(true);
  setStage('chapter2');  // ✅ 新增
};

const enterGlbScene = () => {
  if (!isCircleDepthVideo || isDepthTransitioning || !showChapter2) return;
  setIsDepthTransitioning(true);
  setScene('glb');
  setStage('chapter2_splat');  // ✅ 新增

  if (depthTransitionTimerRef.current !== null) {
    window.clearTimeout(depthTransitionTimerRef.current);
  }

  depthTransitionTimerRef.current = window.setTimeout(() => {
    setShowChapter2(false);
    setIsDepthTransitioning(false);
    setCircleTextStage(0);
    setCircleNarrationFadeOut(false);
  }, 650);
};
```

### 添加 MemorySplatScene 渲染块
```javascript
<AnimatePresence>
  {stage === 'chapter2_splat' && (
    <motion.div
      key="memory-splat-scene"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.85, ease: 'easeInOut' }}
      className="absolute inset-0 z-30 bg-black"
    >
      <MemorySplatScene />
    </motion.div>
  )}
</AnimatePresence>
```

### 文本层防护 - 添加 `&& stage !== 'chapter2_splat'`
```javascript
// jimeng 文本
{isJimengDepthVideo && scene === 'depth' && stage !== 'chapter2_splat' && (
  <>  {/* ... jimeng narration */}  </>
)}

// circle 文本
{isCircleDepthVideo && stage !== 'chapter2_splat' && (
  <>  {/* ... circle narration */}  </>
)}

// 其他文本层
{isPrimaryDepthVideo && showDepthText && stage !== 'chapter2_splat' && (
  <motion.div> {/* ... */} </motion.div>
)}
```

---

## 4️⃣ 依赖安装

```bash
# 安装后期处理库
npm install --legacy-peer-deps @react-three/postprocessing
```

**package.json 将自动添加：**
```json
"@react-three/postprocessing": "^3.0.4",
"postprocessing": "^6.x.x"
```

---

## ✅ 验证清单

- [ ] UnderWaterDistortion.js 已创建
- [ ] MemorySplatScene.jsx 已更新，导入正确
- [ ] AIRawScene.jsx 已添加状态机和防护
- [ ] @react-three/postprocessing 已安装
- [ ] 浏览器刷新后，Chapter 2 场景可加载
- [ ] 点击 Chapter 2 进入高斯泼溅场景
- [ ] 水波效果可见（柔和的扭曲波纹）
- [ ] 无编译错误或警告

---

## 🎮 使用流程

1. 浏览器打开 http://localhost:3000/airaw-preview
2. 点击进入 Chapter 1（点击视频）
3. 经过 jimeng、video-depth、circle 三个场景
4. Circle 场景出现 Chapter 2 按钮（点击继续）
5. 看到高斯泼溅场景 + 水波扭曲效果 ✨

---

## 🔧 自定义水波效果

编辑 `MemorySplatScene.jsx` 中的这几行：

```javascript
const distortionEffect = new UnderWaterDistortion({
  frequency: 3.5,      // 👈 改这个：波纹密集度
  speed: 0.35,         // 👈 改这个：流动速度
  amplitude: 0.006,    // 👈 改这个：扭曲强度
});
```

**快速预设：**
```javascript
// 明显水波
{ frequency: 4.5, speed: 0.6, amplitude: 0.012 }

// 轻微波纹
{ frequency: 2.5, speed: 0.25, amplitude: 0.004 }

// 强烈扭曲
{ frequency: 6.0, speed: 0.8, amplitude: 0.025 }
```

---

更新日期：2026-05-24
