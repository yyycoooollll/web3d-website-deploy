'use client';

import React from 'react';

export default function MagazineReader({ onClose }) {
    return (
        <div style={{
            position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
            backgroundColor: 'rgba(15, 15, 15, 0.85)', backdropFilter: 'blur(8px)',
            display: 'flex', justifyContent: 'center', alignItems: 'center',
            zIndex: 999999, opacity: 1, animation: 'fadeIn 0.5s ease'
        }}>
            {/* 点击背景蒙版即可关闭 */}
            <div style={{ position: 'absolute', inset: 0 }} onClick={onClose} />

            {/* 文章主体容器 */}
            <div style={{
                position: 'relative', width: '90%', maxWidth: '720px', maxHeight: '80vh',
                backgroundColor: 'rgba(30, 30, 30, 0.6)', border: '1px solid rgba(255,255,255,0.08)',
                boxShadow: '0 25px 50px rgba(0,0,0,0.5)', padding: '50px 60px',
                overflowY: 'auto',
                fontFamily: '"Noto Serif SC", "SimSun", "Songti SC", serif',
                color: 'rgba(230, 230, 230, 0.9)', boxSizing: 'border-box'
            }}>
                {/* 关闭按钮 */}
                <div onClick={onClose} style={{
                    position: 'absolute', top: '20px', right: '20px', cursor: 'pointer',
                    width: '30px', height: '30px', display: 'flex', justifyContent: 'center', alignItems: 'center',
                    opacity: 0.5, transition: 'opacity 0.2s'
                }} onMouseEnter={(e) => e.currentTarget.style.opacity = 1} onMouseLeave={(e) => e.currentTarget.style.opacity = 0.5}>
                    <svg viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1" fill="none"><path d="M18 6L6 18M6 6l12 12" /></svg>
                </div>

                {/* 文章标题与分隔线 */}
                <h2 style={{ fontSize: '22px', fontWeight: 'normal', letterSpacing: '4px', textAlign: 'center', marginBottom: '15px', color: '#fff' }}>
                    巫病与拣选：去肉身化
                </h2>
                <div style={{ width: '40px', height: '1px', backgroundColor: 'rgba(255,255,255,0.3)', margin: '0 auto 40px auto' }} />

                {/* 正文排版 */}
                <div style={{ fontSize: '15px', lineHeight: '1.9', letterSpacing: '1.5px', textAlign: 'justify' }}>
                    <p style={{ textIndent: '2em', marginBottom: '20px' }}>
                        在《中国民间信仰研究》等文献中，这种不明原因的长期卧床、大哭、乱跑，被解释为"磨难"或"拣选"。在学术界有一个专门的术语，叫"巫病"。认定此人被地方神明（伯公、三山国王、妈祖、坛祖、五营神将）主动挑中，注定成为人间沟通媒介；病痛、精神异常并非普通灾病，是神明主动"征召"的信号。
                    </p>
                    <p style={{ textIndent: '2em', marginBottom: '20px' }}>
                        客家人相信，一个人要成为神明的使者，必须先经历"去肉身化"的过程。持续的病痛和精神恍惚是为了打碎原有的"凡人意识"，腾出空间让神灵进驻。这种"病"通常医药无效，只有通过宗教仪式确认身份后才会"不药而愈"。
                    </p>
                    <p style={{ textIndent: '2em', marginBottom: '20px' }}>
                        人类学家庄英章在《台湾客家社会与文化》中记录了多例客家"起乩"过程。其中提到，当事人经过长期的精神恍惚后，若能清晰说出要吃某种特定食物（通常是肉类或酒），便被认为神灵已经"坐位"（稳固），从此由病态转为神职状态。
                    </p>
                    <p style={{ textIndent: '2em', marginBottom: '20px' }}>
                        长期精神混沌、茶饭不思的准乩童，会突然产生强烈、明确的饮食诉求，点名要烈酒、猪肉、鸡肉等荤腥供品，酒、红肉属纯阳厚炁之物，是神明偏好的供养；当事人主动渴求，代表神明的神识已经能够主导肉身欲望，证明神灵不再游离、开始稳固占据躯体，民间称"神已坐位"。
                    </p>
                    <p style={{ textIndent: '2em' }}>
                        长期身心耗竭导致躯体气血亏虚，在文化心理暗示下，人体本能渴求高能量、温热性食物；这套生理需求被客家信仰体系编码为"神明显化的凭证"，成为判定能否正式开坛起乩的客观标准。
                    </p>
                </div>
            </div>

            <style>
                {'@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }'}
            </style>
        </div>
    );
}
