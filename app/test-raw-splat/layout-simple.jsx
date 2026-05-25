/**
 * test-raw-splat 专用简单 Layout
 * 不渲染任何后台 Scene，避免 WebGL 上下文干扰
 */
export default function TestRawSplatLayout({ children }) {
    return <>{children}</>;
}
