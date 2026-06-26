'use client';

import { useState } from 'react';
import { motion } from 'motion/react';

function DiagramRadial() {
    return (
        <svg viewBox="0 0 360 360" style={{ width: '100%', height: '100%', display: 'block' }}>
            <defs>
                <radialGradient id="rg_card" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#d4d0cc" stopOpacity="0.06" />
                    <stop offset="100%" stopColor="#d4d0cc" stopOpacity="0" />
                </radialGradient>
            </defs>
            {[148, 112, 76, 40].map((r, i) => (
                <circle key={i} cx="180" cy="180" r={r} fill="none" stroke="#232323" strokeWidth="0.6" />
            ))}
            <circle cx="180" cy="180" r="6" fill="none" stroke="#484848" strokeWidth="1" />
            <circle cx="180" cy="180" r="2" fill="#666" />
            {Array.from({ length: 48 }).map((_, i) => {
                const a = (i * 7.5 * Math.PI) / 180;
                const isMaj = i % 16 === 0, isMed = i % 4 === 0;
                return <line key={i} x1={180 + 6 * Math.cos(a)} y1={180 + 6 * Math.sin(a)} x2={180 + 148 * Math.cos(a)} y2={180 + 148 * Math.sin(a)} stroke={isMaj ? "#2e2e2e" : "#191919"} strokeWidth={isMaj ? 0.7 : 0.3} />;
            })}
            {[[180, 52], [180, 102], [180, 152], [180, 208], [180, 252], [132, 126], [228, 126], [114, 180], [246, 180], [144, 234], [216, 234]].map(([cx, cy], i) => (
                <g key={i}>
                    <circle cx={cx} cy={cy} r={i === 0 ? 5 : i < 4 ? 3.2 : 2} fill="none" stroke="#363636" strokeWidth="0.8" />
                    <circle cx={cx} cy={cy} r={i === 0 ? 1.8 : 1.1} fill="#545454" />
                </g>
            ))}
            {[[180, 52, 180, 102], [180, 102, 180, 152], [180, 152, 180, 208], [180, 208, 180, 252], [180, 102, 132, 126], [180, 102, 228, 126], [132, 126, 114, 180], [228, 126, 246, 180], [180, 208, 144, 234], [180, 208, 216, 234]].map(([x1, y1, x2, y2], i) => (
                <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#282828" strokeWidth="0.7" strokeDasharray={i > 4 ? "2 3" : "none"} />
            ))}
            {Array.from({ length: 108 }).map((_, i) => {
                const a = (i * 3.33 * Math.PI) / 180, r0 = 142, r1 = i % 36 === 0 ? 130 : i % 9 === 0 ? 136 : 139;
                return <line key={i} x1={180 + r0 * Math.cos(a)} y1={180 + r0 * Math.sin(a)} x2={180 + r1 * Math.cos(a)} y2={180 + r1 * Math.sin(a)} stroke="#202020" strokeWidth="0.4" />;
            })}
            <circle cx="180" cy="180" r="155" fill="url(#rg_card)" />
            <text x="186" y="50" fill="#363636" fontSize="5.5" fontFamily="'JetBrains Mono',monospace" letterSpacing="2">SPIRITUS</text>
            <text x="186" y="100" fill="#303030" fontSize="5" fontFamily="'JetBrains Mono',monospace" letterSpacing="1.5">CORPUS</text>
            <text x="186" y="255" fill="#2c2c2c" fontSize="5" fontFamily="'JetBrains Mono',monospace" letterSpacing="1.5">TERRA</text>
            <text x="10" y="350" fill="#262626" fontSize="5" fontFamily="'JetBrains Mono',monospace" letterSpacing="2">ANATOMIA SACRA · FIG.I · HAKKA RITUAL CORPUS</text>
            <line x1="180" y1="32" x2="180" y2="328" stroke="#1c1c1c" strokeWidth="0.4" strokeDasharray="1 6" />
            <line x1="32" y1="180" x2="328" y2="180" stroke="#1c1c1c" strokeWidth="0.4" strokeDasharray="1 6" />
        </svg>
    );
}

function Corners({ size = 14 }) {
    return (
        <>
            <span style={{ position: 'absolute', top: 0, left: 0, borderTop: '1px solid #3a3a3a', borderLeft: '1px solid #3a3a3a', width: size, height: size }} />
            <span style={{ position: 'absolute', top: 0, right: 0, borderTop: '1px solid #3a3a3a', borderRight: '1px solid #3a3a3a', width: size, height: size }} />
            <span style={{ position: 'absolute', bottom: 0, left: 0, borderBottom: '1px solid #3a3a3a', borderLeft: '1px solid #3a3a3a', width: size, height: size }} />
            <span style={{ position: 'absolute', bottom: 0, right: 0, borderBottom: '1px solid #3a3a3a', borderRight: '1px solid #3a3a3a', width: size, height: size }} />
            <span style={{ position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)', width: 1, background: '#282828', height: 8 }} />
            <span style={{ position: 'absolute', bottom: 0, left: '50%', transform: 'translateX(-50%)', width: 1, background: '#282828', height: 8 }} />
            <span style={{ position: 'absolute', left: 0, top: '50%', transform: 'translateY(-50%)', height: 1, background: '#282828', width: 8 }} />
            <span style={{ position: 'absolute', right: 0, top: '50%', transform: 'translateY(-50%)', height: 1, background: '#282828', width: 8 }} />
        </>
    );
}

export default function CardReader() {
    const [flipped, setFlipped] = useState(false);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            {/* Header */}
            <div style={{
                display: 'flex', justifyContent: 'space-between',
                width: '100%', maxWidth: 460,
                padding: '0 8px', marginBottom: 12,
            }}>
                <span style={{
                    color: '#2a2a2a', fontSize: 8, letterSpacing: '0.4em',
                    fontFamily: "'JetBrains Mono', monospace",
                }}>巫病与拣选 · ARCHIVE</span>
                <span style={{
                    color: '#242424', fontSize: 8, letterSpacing: '0.3em',
                    fontFamily: "'JetBrains Mono', monospace",
                }}>CLICK TO REVEAL</span>
            </div>

            {/* Card scene */}
            <div style={{ position: 'relative', perspective: '1600px', display: 'flex', justifyContent: 'center' }}>
                {/* Ghost cards behind */}
                <div style={{
                    position: 'absolute',
                    width: 460, height: 600,
                    transform: 'translateY(-10px) translateZ(-50px) rotateX(2deg)',
                    border: '1px solid #191919',
                    background: '#0c0c0c',
                    borderRadius: 20,
                    zIndex: 1,
                }} />
                <div style={{
                    position: 'absolute',
                    width: 460, height: 600,
                    transform: 'translateY(-20px) translateZ(-100px) rotateX(3deg)',
                    border: '1px solid #151515',
                    background: '#090909',
                    borderRadius: 20,
                    zIndex: 0,
                }} />

                {/* Main flipping card */}
                <motion.div
                    animate={{ y: [0, -8, 0] }}
                    transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
                    style={{ zIndex: 2, cursor: 'pointer' }}
                >
                    <motion.div
                        onClick={() => setFlipped((f) => !f)}
                        animate={{ rotateY: flipped ? 180 : 0 }}
                        transition={{ duration: 0.75, ease: [0.4, 0, 0.2, 1] }}
                        style={{
                            width: 460, height: 600,
                            transformStyle: 'preserve-3d',
                            position: 'relative',
                        }}
                    >
                        {/* FRONT — diagram */}
                        <div style={{
                            position: 'absolute', inset: 0,
                            border: '1px solid #222',
                            background: '#101010',
                            borderRadius: 20,
                            backfaceVisibility: 'hidden',
                            WebkitBackfaceVisibility: 'hidden',
                            boxShadow: '0 40px 100px rgba(0,0,0,0.9), 0 10px 30px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.025)',
                            overflow: 'hidden',
                        }}>
                            <Corners />
                            <div style={{
                                position: 'absolute', top: 0, left: 0, right: 0,
                                borderBottom: '1px solid #1a1a1a',
                                padding: '12px 20px',
                                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                            }}>
                                <span style={{ color: '#333', fontSize: 7, letterSpacing: '0.35em', fontFamily: "'JetBrains Mono', monospace" }}>巫病与拣选</span>
                                <span style={{ color: '#2a2a2a', fontSize: 7, letterSpacing: '0.3em', fontFamily: "'JetBrains Mono', monospace" }}>去肉身化</span>
                            </div>
                            <div style={{ position: 'absolute', inset: 0, paddingTop: 40, paddingBottom: 40, paddingLeft: 16, paddingRight: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <DiagramRadial />
                            </div>
                            <div style={{
                                position: 'absolute', bottom: 0, left: 0, right: 0,
                                borderTop: '1px solid #1a1a1a',
                                padding: '12px 20px',
                                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                            }}>
                                <span style={{ color: '#272727', fontSize: 7, letterSpacing: '0.3em', fontFamily: "'JetBrains Mono', monospace" }}>34.052°N · 108.948°E</span>
                                <span style={{ color: '#272727', fontSize: 7, letterSpacing: '0.3em', fontFamily: "'JetBrains Mono', monospace" }}>◈ FLIP</span>
                            </div>
                        </div>

                        {/* BACK — full text */}
                        <div style={{
                            position: 'absolute', inset: 0,
                            border: '1px solid #1e1e1e',
                            background: '#0d0d0d',
                            borderRadius: 20,
                            backfaceVisibility: 'hidden',
                            WebkitBackfaceVisibility: 'hidden',
                            transform: 'rotateY(180deg)',
                            boxShadow: '0 40px 100px rgba(0,0,0,0.9), 0 10px 30px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.02)',
                            overflow: 'hidden',
                        }}>
                            <Corners />
                            <div style={{
                                position: 'absolute', top: 0, left: 0, right: 0,
                                borderBottom: '1px solid #181818',
                                padding: '12px 20px',
                                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                            }}>
                                <span style={{ color: '#2e2e2e', fontSize: 7, letterSpacing: '0.35em', fontFamily: "'JetBrains Mono', monospace" }}>巫病与拣选 · 去肉身化</span>
                                <span style={{ color: '#262626', fontSize: 7, letterSpacing: '0.3em', fontFamily: "'JetBrains Mono', monospace" }}>TEXT</span>
                            </div>
                            <div style={{
                                position: 'absolute', inset: 0, top: 40, bottom: 40,
                                overflowY: 'auto', padding: '20px 28px',
                                scrollbarWidth: 'none',
                            }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 20, fontSize: 14, lineHeight: 2.1, fontWeight: 300, fontFamily: "'Noto Serif SC', serif", color: '#7a7672' }}>
                                    <p style={{ color: '#a8a4a0' }}>
                                        在《中国民间信仰研究》等文献中，这种不明原因的长期卧床、大哭、乱跑，被解释为"磨难"或"拣选"。在学术界有一个专门的术语，叫"巫病"。认定此人被地方神明（伯公、三山国王、妈祖、坛祖、五营神将）主动挑中，注定成为人间沟通媒介；病痛、精神异常并非普通灾病，是神明主动"征召"的信号。
                                    </p>
                                    <p>
                                        客家人相信，一个人要成为神明的使者，必须先经历"去肉身化"的过程。持续的病痛和精神恍惚是为了打碎原有的"凡人意识"，腾出空间让神灵进驻。这种"病"通常医药无效，只有通过宗教仪式确认身份后才会"不药而愈"。
                                    </p>
                                    <p>
                                        人类学家庄英章在《台湾客家社会与文化》中记录了多例客家"起乩"过程。其中提到，当事人经过长期的精神恍惚后，若能清晰说出要吃某种特定食物（通常是肉类或酒），便被认为神灵已经"坐位"（稳固），从此由病态转为神职状态。
                                    </p>
                                    <p>
                                        长期精神混沌、茶饭不思的准乩童，会突然产生强烈、明确的饮食诉求，点名要烈酒、猪肉、鸡肉等荤腥供品，酒、红肉属纯阳厚炁之物，是神明偏好的供养；当事人主动渴求，代表神明的神识已经能够主导肉身欲望，证明神灵不再游离、开始稳固占据躯体，民间称"神已坐位"。
                                    </p>
                                    <p>
                                        长期身心耗竭导致躯体气血亏虚，在文化心理暗示下，人体本能渴求高能量、温热性食物；这套生理需求被客家信仰体系编码为"神明显化的凭证"，成为判定能否正式开坛起乩的客观标准。
                                    </p>
                                </div>
                            </div>
                            <div style={{
                                position: 'absolute', bottom: 0, left: 0, right: 0,
                                borderTop: '1px solid #181818',
                                padding: '12px 20px',
                                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                            }}>
                                <span style={{ color: '#222', fontSize: 7, letterSpacing: '0.3em', fontFamily: "'JetBrains Mono', monospace" }}>RESEARCH ARCHIVE · 2024</span>
                                <span style={{ color: '#222', fontSize: 7, letterSpacing: '0.3em', fontFamily: "'JetBrains Mono', monospace" }}>◈ BACK</span>
                            </div>
                        </div>
                    </motion.div>
                </motion.div>
            </div>

            {/* Hint */}
            <div style={{ marginTop: 16 }}>
                <span style={{
                    color: '#1e1e1e', fontSize: 7, letterSpacing: '0.4em',
                    fontFamily: "'JetBrains Mono', monospace",
                }}>
                    {flipped ? '← CLICK TO FLIP BACK' : 'CLICK CARD TO READ →'}
                </span>
            </div>
        </div>
    );
}
