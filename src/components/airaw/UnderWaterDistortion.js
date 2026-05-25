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
