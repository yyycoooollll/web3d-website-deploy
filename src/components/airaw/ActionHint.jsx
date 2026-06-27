'use client';

export default function ActionHint({ text, style }) {
  return (
    <div
      style={{
        color: 'rgba(255, 255, 255, 0.6)',
        fontSize: 'clamp(10px, 1.5vw, 16px)',
        letterSpacing: '3px',
        pointerEvents: 'none',
        textTransform: 'uppercase',
        ...style,
      }}
    >
      <style>
        {`
        @keyframes pulseHint {
          0% { opacity: 0.3; }
          50% { opacity: 0.8; }
          100% { opacity: 0.3; }
        }
        `}
      </style>
      <span style={{ animation: 'pulseHint 2s infinite ease-in-out' }}>
        [ {text} ]
      </span>
    </div>
  );
}
