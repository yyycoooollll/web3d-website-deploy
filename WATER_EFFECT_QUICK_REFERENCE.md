# 🌊 水波扭曲特效 - 快速参考

## 文件位置
- **特效类**：`src/components/airaw/UnderWaterDistortion.js`
- **使用组件**：`src/components/airaw/MemorySplatScene.jsx`
- **完整指南**：`UNDERWATER_DISTORTION_GUIDE.md`

---

## ⚡ 快速参数调整

编辑 `MemorySplatScene.jsx` 中的这部分代码：

```javascript
const distortionEffect = new UnderWaterDistortion({
  frequency: 3.5,      // 👈 波纹密集度（1-10）
  speed: 0.35,         // 👈 流动速度（0.1-2.0）
  amplitude: 0.006,    // 👈 扭曲幅度（0.001-0.05）
});
```

---

## 🎯 推荐预设

### 梦幻缓慢 ✨（默认）
```javascript
frequency: 3.5, speed: 0.35, amplitude: 0.006
```

### 明显水波 🌊
```javascript
frequency: 4.5, speed: 0.6, amplitude: 0.012
```

### 轻微波纹 💫
```javascript
frequency: 2.5, speed: 0.25, amplitude: 0.004
```

### 强烈扭曲 🌀
```javascript
frequency: 6.0, speed: 0.8, amplitude: 0.025
```

---

## 🔧 Shader 公式

```glsl
// 基于 Y 坐标的水平扭曲
distortionX = sin(uv.y * frequency + time * speed) * amplitude

// 基于 X 坐标的垂直扭曲
distortionY = sin(uv.x * frequency + time * speed * 0.7) * amplitude

// 最终采样坐标
finalUv = uv + vec2(distortionX, distortionY)
```

---

## 📊 参数速查表

| 参数 | 说明 | 效果 |
|------|------|------|
| frequency ↑ | 波纹更密 | 更多细节 |
| frequency ↓ | 波纹更稀 | 更柔和 |
| speed ↑ | 流动更快 | 更动感 |
| speed ↓ | 流动更慢 | 更梦幻 |
| amplitude ↑ | 扭曲更强 | 更清晰的水波效果 |
| amplitude ↓ | 扭曲更弱 | 几乎看不见 |

---

## ✅ 安装检查

```bash
# 检查依赖
npm list @react-three/postprocessing
npm list postprocessing

# 如果缺少，执行
npm install --legacy-peer-deps @react-three/postprocessing
```

---

## 🐛 常见问题

| 问题 | 解决方案 |
|------|--------|
| 看不到效果 | `amplitude` 调大到 0.015 |
| 屏幕闪烁 | `speed` 降低到 0.2 |
| 性能下降 | `multisampling` 改为 4 |
| 特效不工作 | 检查导入路径，确保 RenderPass 来自 `postprocessing` |

---

## 📝 核心概念

1. **EffectComposer**：管理所有后期处理通道
2. **RenderPass**：将场景渲染到缓冲区
3. **UnderWaterDistortion**：自定义扭曲效果
4. **Fragment Shader**：在 GPU 上计算像素扭曲

---

## 🚀 进阶用法

**动态修改参数**（在需要时调用）：
```javascript
distortionEffectRef.current.setFrequency(5.0);
distortionEffectRef.current.setSpeed(0.5);
distortionEffectRef.current.setAmplitude(0.01);
```

---

**更新时间**：2026-05-24
