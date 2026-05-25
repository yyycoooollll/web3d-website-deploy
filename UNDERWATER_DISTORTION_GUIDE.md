# 水下波浪扭曲特效 (Underwater Distortion Effect) 实现指南

## 📋 概述

本实现为高斯泼溅场景添加了全屏水下波浪扭曲效果，使用后期处理 (Post-Processing) 技术在不修改场景渲染逻辑的前提下实现梦幻的水波扭曲。

---

## 🏗️ 架构组成

### 1. **UnderWaterDistortion.js** - 自定义特效类
位置：`src/components/airaw/UnderWaterDistortion.js`

**核心功能：**
- 继承 `postprocessing` 库的 `Effect` 基类
- 实现 Fragment Shader，使用正弦波生成水波扭曲
- 暴露三个主要参数：频率、速度、幅度

**Fragment Shader 扭曲算法：**
```glsl
// 计算两个方向的正弦波扭曲
float distortionX = sin(uv.y * uFrequency + uTime * uSpeed) * uAmplitude;
float distortionY = sin(uv.x * uFrequency + uTime * uSpeed * 0.7) * uAmplitude;

// 应用扭曲到 UV 坐标
vec2 distortedUv = uv + vec2(distortionX, distortionY);

// 采样扭曲后的纹理
vec4 sampledColor = texture2D(inputBuffer, distortedUv);
```

---

### 2. **MemorySplatScene.jsx** - 集成组件
位置：`src/components/airaw/MemorySplatScene.jsx`

**核心改动：**
- 使用 `EffectComposer` 包裹 Three.js 场景
- 添加 `RenderPass` 将场景渲染到中间缓冲区
- 应用 `UnderWaterDistortion` 特效
- 在 `useFrame` 中每帧更新 EffectComposer

---

## ⚙️ 参数配置

在 `MemorySplatScene.jsx` 的 `SplatContent` 函数中，特效初始化代码：

```javascript
const distortionEffect = new UnderWaterDistortion({
  frequency: 3.5,      // 波纹密集度（3.5=中等密集）
  speed: 0.35,         // 水波流动速度（0.35=非常缓慢）
  amplitude: 0.006,    // 扭曲幅度（0.006=轻微扭曲）
});
```

### **参数详解：**

| 参数 | 默认值 | 范围 | 说明 |
|-----|-------|------|------|
| **frequency** | 3.5 | 1-10 | 波纹密集度。值越大波纹越密集，越小越稀疏 |
| **speed** | 0.35 | 0.1-2.0 | 水波流动速度。值越大流动越快，越小越慢 |
| **amplitude** | 0.006 | 0.001-0.05 | 扭曲幅度。值越大扭曲越明显，越小越轻微 |

### **推荐预设：**

**🌊 梦幻缓慢（默认）**
```javascript
frequency: 3.5, speed: 0.35, amplitude: 0.006
```

**🌊 明显水波**
```javascript
frequency: 4.5, speed: 0.6, amplitude: 0.012
```

**🌊 轻微波纹**
```javascript
frequency: 2.5, speed: 0.25, amplitude: 0.004
```

**🌊 强烈扭曲**
```javascript
frequency: 6.0, speed: 0.8, amplitude: 0.025
```

---

## 🔧 如何修改参数

### 方法 1：直接修改源码
编辑 `src/components/airaw/MemorySplatScene.jsx`：

```javascript
const distortionEffect = new UnderWaterDistortion({
  frequency: 4.5,      // 改为更密集的波纹
  speed: 0.6,          // 改为更快的流动
  amplitude: 0.012,    // 改为更明显的扭曲
});
```

### 方法 2：在运行时动态修改（高级用法）
在需要的地方调用：

```javascript
// 修改频率
distortionEffectRef.current.setFrequency(5.0);

// 修改速度
distortionEffectRef.current.setSpeed(0.5);

// 修改幅度
distortionEffectRef.current.setAmplitude(0.01);

// 获取当前参数
const freq = distortionEffectRef.current.getFrequency();
const speed = distortionEffectRef.current.getSpeed();
const amplitude = distortionEffectRef.current.getAmplitude();
```

---

## 📊 技术细节

### Shader 工作原理

1. **输入**
   - `inputBuffer`：上一个通道的渲染结果（Splat 场景）
   - `uv`：纹理坐标（0-1 范围）
   - `uTime`：随时间更新的均匀变量

2. **计算扭曲**
   - X 方向：基于 Y 坐标的正弦波
   - Y 方向：基于 X 坐标的正弦波
   - 两个方向的速度系数不同（Y 方向 × 0.7）增加复杂度

3. **输出**
   - 采样扭曲后坐标的颜色
   - 创建水波视觉效果

### EffectComposer 渲染管线

```
场景 (Splat)
    ↓
RenderPass (渲染到缓冲)
    ↓
UnderWaterDistortion Pass (应用水波扭曲)
    ↓
最终输出到屏幕
```

---

## 🎨 视觉效果说明

| 参数组合 | 视觉表现 |
|---------|--------|
| low frequency + low speed + low amplitude | 轻微、缓慢的波纹，梦幻感强 |
| high frequency + high speed + high amplitude | 明显、快速的扭曲，动感强 |
| medium frequency + low speed + medium amplitude | 平衡效果，既有梦幻感又有可见的波动 |

---

## 🐛 故障排查

### 问题 1：看不到水波效果
**原因**
- Amplitude 过小（默认 0.006）
- 或者 Frequency 过小，波纹间距太大

**解决**
```javascript
amplitude: 0.015,  // 改为 0.015，更容易看到效果
frequency: 5.0,    // 增加波纹密度
```

### 问题 2：屏幕闪烁或性能下降
**原因**
- EffectComposer 分辨率过高
- Speed 过大导致计算量增加

**解决**
```javascript
// 降低速度
speed: 0.2,

// 或在 EffectComposer 配置中降低采样
multisampling: 4,  // 从 8 改为 4
```

### 问题 3：特效不工作
**原因**
- 导入路径错误
- RenderPass 导入源错误

**检查**
- ✅ `UnderWaterDistortion.js` 位置正确
- ✅ `import { RenderPass } from 'postprocessing'` （来自 postprocessing，不是 @react-three/postprocessing）
- ✅ `import { EffectComposer } from '@react-three/postprocessing'`

---

## 📦 依赖检查

确保已安装以下库：

```bash
npm list @react-three/postprocessing
npm list postprocessing
npm list @react-three/drei
npm list @react-three/fiber
```

如果缺少，请安装：
```bash
npm install --legacy-peer-deps @react-three/postprocessing postprocessing
```

---

## 🚀 性能优化建议

1. **降低特效强度**
   ```javascript
   amplitude: 0.004,  // 更轻微
   frequency: 2.5,    // 波纹更稀疏
   ```

2. **降低 EffectComposer 采样**
   ```javascript
   multisampling: 4,  // 从 8 降低到 4
   ```

3. **在移动设备禁用**
   ```javascript
   const isMobile = /iPhone|iPad|Android/i.test(navigator.userAgent);
   if (!isMobile) {
     // 添加特效
     composer.addPass(distortionEffect);
   }
   ```

---

## 🔍 代码结构总结

```
MemorySplatScene.jsx
├── ErrorBoundary (错误捕获)
├── LoadingFallback (加载 UI)
└── SplatContent (核心场景)
    ├── EffectComposer 初始化
    │   ├── RenderPass (场景渲染)
    │   └── UnderWaterDistortion (水波特效)
    ├── PerspectiveCamera
    ├── Lights
    ├── Splat (高斯泼溅)
    └── OrbitControls (相机控制)
```

---

## ✨ 扩展想法

可以进一步增强特效：

1. **多层波纹**：堆叠多个 UnderWaterDistortion 通道
2. **色彩偏移**：在扭曲后添加色散效果
3. **动态参数**：根据用户交互改变波纹参数
4. **高度图采样**：使用额外的纹理控制扭曲强度

---

更多信息请参考：
- Three.js 文档：https://threejs.org/
- postprocessing 库：https://github.com/pmndrs/postprocessing
- @react-three/postprocessing：https://github.com/pmndrs/react-three-postprocessing
