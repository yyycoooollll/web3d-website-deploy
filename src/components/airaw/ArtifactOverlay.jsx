'use client';

export default function ArtifactOverlay({ artifact, onClose }) {
  if (!artifact) return null;

  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        right: 0,
        width: 'clamp(280px, 35vw, 420px)',
        minWidth: 280,
        maxWidth: 420,
        height: '100%',
        zIndex: 100,
        background: 'rgba(0, 0, 0, 0.65)',
        backdropFilter: 'blur(16px)',
        borderLeft: '1px solid rgba(255,255,255,0.1)',
        display: 'flex',
        flexDirection: 'column',
        padding: '32px 24px',
        color: '#fff',
        fontFamily: 'Noto Serif SC, serif',
        boxSizing: 'border-box',
        overflowY: 'auto',
      }}
    >
      <button
        onClick={onClose}
        style={{
          position: 'absolute',
          top: 16,
          right: 16,
          background: 'rgba(255,255,255,0.1)',
          border: '1px solid rgba(255,255,255,0.2)',
          color: '#fff',
          borderRadius: 6,
          padding: '4px 12px',
          cursor: 'pointer',
          fontSize: 'clamp(10px,1.3vw,14px)',
        }}
      >
        关闭
      </button>

      {artifact.imagePath && (
        <img
          src={artifact.imagePath}
          alt={artifact.name}
          style={{
            width: '100%',
            borderRadius: 8,
            marginBottom: 20,
            marginTop: 30,
          }}
        />
      )}

      <h2
        style={{
          fontSize: 'clamp(16px,2.2vw,24px)',
          fontWeight: 400,
          margin: '0 0 16px 0',
          letterSpacing: 2,
        }}
      >
        {artifact.name}
      </h2>

      <p
        style={{
          fontSize: 'clamp(13px,1.6vw,17px)',
          lineHeight: 1.8,
          margin: 0,
          color: 'rgba(255,255,255,0.8)',
        }}
      >
        {artifact.description}
      </p>
    </div>
  );
}
