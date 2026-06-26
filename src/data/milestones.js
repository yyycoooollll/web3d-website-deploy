// 全局体验里程碑 ID 列表（按顺序，每个占一份进度）
export const GLOBAL_MILESTONES = [
    // 启动页阶段
    'audio_unlocked',         // 1. 解锁音频
    'main_entered',           // 2. 进入主内容

    // Intro → 地图阶段
    'intro_shown',            // 3. Chapter1 标题
    'map_dissolved',          // 4. 地图溶解

    // 深度视频阶段
    'depth_primary',          // 5. 第一段深度视频
    'depth_jimeng',           // 6. 即梦
    'depth_video',            // 7. 视频深度
    'depth_circle',           // 8. 圆形

    // Chapter 2 阶段
    'chapter2_shown',         // 9. 受伤的医者
    'door_entered',           // 10. 进入门场景

    // Chapter 3 阶段
    'chapter3_reached',       // 11. 神明规则
    'scene2_entered',         // 12. 进入场景二

    // POI 探索（7个）
    'red_cloth_shrine',       // 13. 红布神位
    'paper_money',            // 14. 纸钱
    'jiao_blocks',            // 15. 筊杯
    'lord_lao_seal',          // 16. 太上老君印
    'offerings',              // 17. 供品
    'wooden_clapper',         // 18. 惊堂木
    'article_wubing',         // 19. 学术档案
];

export const TOTAL_MILESTONES = GLOBAL_MILESTONES.length;
