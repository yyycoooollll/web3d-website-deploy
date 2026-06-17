import React from 'react';

export function getPOIIcon(id) {
  const baseProps = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'rgba(255, 255, 255, 0.8)',
    strokeWidth: '1.5',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    style: { width: '80%', height: '80%' },
  };

  switch (id) {
    case 'red_cloth_shrine':
      return (
        <svg {...baseProps}>
          <path d="M7 21h10M9 21V7l3-3 3 3v14M7 7h10" />
        </svg>
      );
    case 'paper_money':
      return (
        <svg {...baseProps}>
          <rect x="5" y="4" width="14" height="16" rx="1" />
          <circle cx="12" cy="12" r="3.5" />
          <rect x="11" y="11" width="2" height="2" />
        </svg>
      );
    case 'jiao_blocks':
      return (
        <svg {...baseProps}>
          <path d="M11 6 C5 6, 5 18, 11 18 C9 14, 9 10, 11 6 Z" />
          <path d="M13 6 C19 6, 19 18, 13 18 C15 14, 15 10, 13 6 Z" />
        </svg>
      );
    case 'lord_lao_seal':
      return (
        <svg {...baseProps}>
          <rect x="6" y="12" width="12" height="7" rx="1" />
          <path d="M10 12 V7 c0 -1.5, 4 -1.5, 4 0 v5" />
          <path d="M8 19 v2 M12 19 v2 M16 19 v2" />
        </svg>
      );
    case 'offerings':
      return (
        <svg {...baseProps}>
          <path d="M5 14 c0 4, 14 4, 14 0 Z" />
          <circle cx="12" cy="10" r="3" />
          <circle cx="8" cy="12" r="2.5" />
          <circle cx="16" cy="12" r="2.5" />
        </svg>
      );
    case 'wooden_clapper':
      return (
        <svg {...baseProps}>
          <path d="M5 10 L17 6 L21 11 L9 15 Z" />
          <path d="M9 15 L9 18 L21 14 L21 11" />
        </svg>
      );
    default:
      return (
        <svg {...baseProps}>
          <circle cx="12" cy="12" r="3" />
          <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
        </svg>
      );
  }
}
