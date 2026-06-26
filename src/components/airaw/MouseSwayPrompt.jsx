'use client';

import React from 'react';

export default function MouseSwayPrompt() {
    return (
        <>
            <style>{`
                @keyframes sway {
                    0%   { transform: translateX(-28px) rotate(-12deg); }
                    50%  { transform: translateX(28px)  rotate(12deg);  }
                    100% { transform: translateX(-28px) rotate(-12deg); }
                }
                @keyframes arrowLeft2 {
                    0%, 100% { opacity: 0.15; transform: translateX(0); }
                    25%       { opacity: 0.85; transform: translateX(-6px); }
                    50%       { opacity: 0.15; transform: translateX(0); }
                }
                @keyframes arrowRight2 {
                    0%, 50%  { opacity: 0.15; transform: translateX(0); }
                    75%      { opacity: 0.85; transform: translateX(6px); }
                    100%     { opacity: 0.15; transform: translateX(0); }
                }
            `}</style>

            {/* Mouse + arrows row */}
            <div className="flex items-center justify-center gap-6" style={{ marginTop: '28px' }}>

                {/* Left arrows */}
                <div className="flex gap-1 items-center">
                    {[0, 1, 2].map((i) => (
                        <svg
                            key={i}
                            width="10"
                            height="16"
                            viewBox="0 0 10 16"
                            fill="none"
                            style={{
                                animation: `arrowLeft2 2s ease-in-out infinite`,
                                animationDelay: `${i * 0.15}s`,
                                opacity: 0.15,
                            }}
                        >
                            <path
                                d="M8 2L2 8L8 14"
                                stroke="white"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        </svg>
                    ))}
                </div>

                {/* Animated mouse icon */}
                <div style={{ animation: "sway 2s ease-in-out infinite" }}>
                    <MouseIcon />
                </div>

                {/* Right arrows */}
                <div className="flex gap-1 items-center">
                    {[0, 1, 2].map((i) => (
                        <svg
                            key={i}
                            width="10"
                            height="16"
                            viewBox="0 0 10 16"
                            fill="none"
                            style={{
                                animation: `arrowRight2 2s ease-in-out infinite`,
                                animationDelay: `${i * 0.15}s`,
                                opacity: 0.15,
                            }}
                        >
                            <path
                                d="M2 2L8 8L2 14"
                                stroke="white"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        </svg>
                    ))}
                </div>
            </div>
        </>
    );
}

function MouseIcon() {
    return (
        <svg
            width="42"
            height="62"
            viewBox="0 0 42 62"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            {/* Mouse body */}
            <rect
                x="1.5"
                y="1.5"
                width="39"
                height="59"
                rx="19.5"
                stroke="white"
                strokeOpacity="0.75"
                strokeWidth="1.5"
            />
            {/* Center divider */}
            <line
                x1="21"
                y1="1.5"
                x2="21"
                y2="26"
                stroke="white"
                strokeOpacity="0.4"
                strokeWidth="1.5"
            />
            {/* Scroll wheel */}
            <rect
                x="18"
                y="10"
                width="6"
                height="12"
                rx="3"
                fill="white"
                fillOpacity="0.7"
            >
                <animate
                    attributeName="opacity"
                    values="0.7;0.2;0.7"
                    dur="2s"
                    repeatCount="indefinite"
                />
            </rect>
        </svg>
    );
}
