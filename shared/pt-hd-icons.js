/**
 * 灵签主页 AuraTab — 23 个 PT 站点专属高清矢量重绘图标库 (64x64 无限分辨率 SVG)
 * 忠实还原各站品牌视觉特征，彻底消除 16x16 老旧 .ico 放大模糊问题。
 */

const PT_HD_SVG_MAP = {
  // 1. M-Team (kp.m-team.cc / m-team.cc) - 暖金黄圆角底 + 标志性双圆点垂直立柱（直抵底边）
  'm-team.cc': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FCD34D"/><stop offset="100%" stop-color="#EAB308"/></linearGradient></defs>
    <rect width="64" height="64" rx="14" fill="url(#g)"/>
    <circle cx="21.5" cy="34" r="6.2" fill="#231F20"/>
    <circle cx="42.5" cy="34" r="6.2" fill="#231F20"/>
    <rect x="19" y="34" width="5" height="30" fill="#231F20"/>
    <rect x="40" y="34" width="5" height="30" fill="#231F20"/>
  </svg>`,

  // 2. CHDBits (ptchdbits.co / chdbits.co) - 纯白底 + 居中黑红经典方圆 C 与红芯
  'ptchdbits.co': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <rect width="64" height="64" rx="14" fill="#FFFFFF"/>
    <path d="M47 23.5v-4.5c0-3.3-2.7-6-6-6H22c-3.3 0-6 2.7-6 6v26c0 3.3 2.7 6 6 6h19c3.3 0 6-2.7 6-6v-4.5h-6.5v3.5h-18V20h18v3.5H47z" fill="#18181B"/>
    <rect x="26" y="23" width="12" height="18" rx="2.5" fill="#DC2626"/>
    <rect x="30" y="27" width="14" height="10" rx="2" fill="#DC2626"/>
    <rect x="30" y="29.5" width="6.5" height="5" rx="1" fill="#FFFFFF"/>
  </svg>`,

  // 3. HDR-资源区 (hdroute.org) - 金属深灰渐变底 + 亮黄粗体 R
  'hdroute.org': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#3F3F46"/><stop offset="100%" stop-color="#18181B"/></linearGradient></defs>
    <rect width="64" height="64" rx="14" fill="url(#g)"/>
    <rect x="4" y="4" width="56" height="56" rx="11" fill="none" stroke="#FACC15" stroke-opacity="0.25" stroke-width="1.5"/>
    <path d="M19 15h16.5c6.5 0 11 3.8 11 10 0 4.5-2.4 7.7-6.3 9.1L47.5 49h-9.2l-6.4-13.4H27V49h-8V15zm8 6.8v7.4h7.5c2.5 0 4-1.4 4-3.7s-1.5-3.7-4-3.7H27z" fill="#FDE047"/>
  </svg>`,

  // 4. SSD-PT (springsunday.net) - 清雅白底 + 深海蓝华丽 S 丝带徽标
  'springsunday.net': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <rect width="64" height="64" rx="14" fill="#F1F5F9"/>
    <path d="M44 19c-2.5-3.8-7.5-6-13.2-6-7.6 0-13.3 4.3-13.3 10.2 0 5.5 4.2 8.7 11.4 10.6l5.6 1.5c4.2 1.1 6.2 2.7 6.2 5.2 0 3.3-3.4 5.7-8.6 5.7-5.1 0-9.1-2.2-11.4-6l-6.2 4.1c3.4 5.5 9.6 8.7 17.5 8.7 9.6 0 16.5-5.1 16.5-12.5 0-6.2-4.1-9.8-11.8-11.8l-5.7-1.5c-3.8-1-5.6-2.4-5.6-4.5 0-2.5 2.5-4.3 6.2-4.3 3.7 0 6.8 1.5 8.6 4.4L44 19z" fill="#1E40AF"/>
    <path d="M14 27c8-4 28-4 36 0" fill="none" stroke="#3B82F6" stroke-width="2.5" stroke-linecap="round" opacity="0.65"/>
    <path d="M14 38c8 4 28 4 36 0" fill="none" stroke="#60A5FA" stroke-width="2.5" stroke-linecap="round" opacity="0.65"/>
  </svg>`,

  // 5. TTG (totheglory.im) - 质感黑灰金属底 + 斜向立体纯白 TTG
  'totheglory.im': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#52525B"/><stop offset="55%" stop-color="#27272A"/><stop offset="100%" stop-color="#09090B"/></linearGradient></defs>
    <rect width="64" height="64" rx="14" fill="url(#g)"/>
    <path d="M9 13h18v5.5h-6.2V34h-5.6V18.5H9V13z" fill="#FFFFFF"/>
    <path d="M23 23h18v5.5h-6.2V44h-5.6V28.5H23V23z" fill="#E4E4E7"/>
    <path d="M47.5 40.5H55v9.8c-2.2 1.4-5 2.2-8.2 2.2-6.8 0-11.5-4.4-11.5-11 0-6.7 4.8-11.2 11.7-11.2 3.8 0 6.8 1.4 8.7 3.8l-4 3.5c-1.2-1.4-2.7-2.2-4.6-2.2-3.6 0-6 2.5-6 6.1 0 3.7 2.4 6.1 6 6.1 1.2 0 2.3-.2 3-.6v-2.6h-2.6v-3.9z" fill="#FFFFFF"/>
  </svg>`,

  // 6. HDChina (hdwing.org / hdchina.org) - 经典宝蓝底 + 上下两行厚重铺满纯白 HDC / CLUB
  'hdwing.org': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0284C7"/><stop offset="100%" stop-color="#0369A1"/></linearGradient></defs>
    <rect width="64" height="64" rx="14" fill="url(#g)"/>
    <text x="32" y="33" text-anchor="middle" fill="#FFFFFF" font-family="Arial Black, Impact, Segoe UI, sans-serif" font-weight="900" font-size="25" letter-spacing="-0.8">HDC</text>
    <text x="32" y="54" text-anchor="middle" fill="#BAE6FD" font-family="Arial Black, Impact, Segoe UI, sans-serif" font-weight="900" font-size="18.5" letter-spacing="0.4">CLUB</text>
  </svg>`,

  // 7. HDSky (hdsky.me) - 暖棕色木纹质感方框 + 居中深黑褐色粗体 HD
  'hdsky.me': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#C88A4B"/><stop offset="50%" stop-color="#B07036"/><stop offset="100%" stop-color="#8C5322"/></linearGradient></defs>
    <rect width="64" height="64" rx="14" fill="url(#g)"/>
    <g stroke="#6B3E16" stroke-opacity="0.24" stroke-width="1.4">
      <line x1="0" y1="12" x2="64" y2="12"/><line x1="0" y1="24" x2="64" y2="24"/>
      <line x1="0" y1="38" x2="64" y2="38"/><line x1="0" y1="51" x2="64" y2="51"/>
    </g>
    <rect x="2.5" y="2.5" width="59" height="59" rx="12" fill="none" stroke="#F5D0A9" stroke-opacity="0.32" stroke-width="1.6"/>
    <text x="32" y="42.5" text-anchor="middle" fill="#291709" font-family="Segoe UI, Arial, sans-serif" font-weight="800" font-size="30" letter-spacing="-1">HD</text>
  </svg>`,

  // 8. PassThePopcorn (passthepopcorn.me) - 电影胶片黑框 + 彩虹竖条
  'passthepopcorn.me': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <rect width="64" height="64" rx="14" fill="#09090B"/>
    <rect x="8" y="18" width="9.6" height="28" fill="#EF4444"/>
    <rect x="17.6" y="18" width="9.6" height="28" fill="#FACC15"/>
    <rect x="27.2" y="18" width="9.6" height="28" fill="#22C55E"/>
    <rect x="36.8" y="18" width="9.6" height="28" fill="#06B6D4"/>
    <rect x="46.4" y="18" width="9.6" height="28" fill="#6366F1"/>
    <g fill="#E4E4E7">
      <rect x="9" y="9" width="6" height="5" rx="1.2"/><rect x="19" y="9" width="6" height="5" rx="1.2"/><rect x="29" y="9" width="6" height="5" rx="1.2"/><rect x="39" y="9" width="6" height="5" rx="1.2"/><rect x="49" y="9" width="6" height="5" rx="1.2"/>
      <rect x="9" y="50" width="6" height="5" rx="1.2"/><rect x="19" y="50" width="6" height="5" rx="1.2"/><rect x="29" y="50" width="6" height="5" rx="1.2"/><rect x="39" y="50" width="6" height="5" rx="1.2"/><rect x="49" y="50" width="6" height="5" rx="1.2"/>
    </g>
  </svg>`,

  // 9. BroadcasTheNet (broadcasthe.net) - 深黑底 + 科技发光蓝电源环
  'broadcasthe.net': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <rect width="64" height="64" rx="14" fill="#0B1120"/>
    <path d="M21 19.5A16 16 0 1 0 43 19.5" fill="none" stroke="#0EA5E9" stroke-width="6.5" stroke-linecap="round"/>
    <line x1="32" y1="12" x2="32" y2="30" stroke="#38BDF8" stroke-width="6.5" stroke-linecap="round"/>
  </svg>`,

  // 10. KaraGarga (karagarga.in) - 暗夜深灰底 + 展翼黑鸦艺术剪影
  'karagarga.in': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#334155"/><stop offset="100%" stop-color="#0F172A"/></linearGradient></defs>
    <rect width="64" height="64" rx="14" fill="url(#g)"/>
    <circle cx="44" cy="18" r="7" fill="#CBD5E1" fill-opacity="0.22"/>
    <path d="M13 46l13-11c2-5 6-11 13-13l6-3-3 5c3 1 5 2 7 1-3 3-6 4-9 4-1 5-4 10-10 13l4 8h-5l-3-6-8 5-5-3z" fill="#E2E8F0"/>
  </svg>`,

  // 11. OpenCD (open.cd) - 严格复刻深翠绿渐变底 + 亮天蓝五瓣皇冠与弧带 + 纯白斜体 P 音符徽标
  'open.cd': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      <linearGradient id="ocBg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#056635"/>
        <stop offset="55%" stop-color="#144D27"/>
        <stop offset="100%" stop-color="#0A2414"/>
      </linearGradient>
    </defs>
    <rect width="64" height="64" rx="14" fill="url(#ocBg)"/>
    <!-- 顶部微左倾天蓝五瓣皇冠 -->
    <g transform="translate(23.5 14) rotate(-11)" fill="none" stroke="#009CE5" stroke-width="2.2" stroke-linejoin="round">
      <path d="M0 3 C-3.2 -2 -3.2 -8.5 0 -10.5 C3.2 -8.5 3.2 -2 0 3 Z"/>
      <path d="M-2.2 3.2 C-7.2 0 -9.5 -5.5 -6.5 -7.5 C-3.5 -7.5 -2 -2 -2.2 3.2 Z"/>
      <path d="M2.2 3.2 C7.2 0 9.5 -5.5 6.5 -7.5 C3.5 -7.5 2 -2 2.2 3.2 Z"/>
      <path d="M-4.5 3.8 C-10 2.5 -12.8 -1.8 -10.2 -3.8 C-7.5 -4.2 -5.5 0 -4.5 3.8 Z"/>
      <path d="M4.5 3.8 C10 2.5 12.8 -1.8 10.2 -3.8 C7.5 -4.2 5.5 0 4.5 3.8 Z"/>
      <path d="M-11 4.2 Q0 2.2 11 4.2" stroke-linecap="round"/>
    </g>
    <!-- 皇冠下方亮天蓝渐宽流线弧带 -->
    <path d="M5 39 C4 26 19 18.5 40.5 17.5 L37.8 21.8 C20 22.5 7 29.5 6.5 39 Z" fill="#009CE5"/>
    <!-- 纯白斜体 P + 环绕椭圆丝带 + 底部音符符头 -->
    <path d="M36.5 23.5 C19 23.8 6.5 28.5 6.5 35.8 C6.5 42.2 18.5 45.2 31.5 43.2 C45.5 41 56.5 35.5 56.5 29.8 C56.5 25.5 49.5 23.8 38.5 23.8 L37.2 27.6 C45.5 27.6 50.5 28.8 50.5 31.4 C50.5 35.2 41.5 39.2 31.2 40.8 C20.5 42.4 9.5 40.2 9.5 35.4 C9.5 30.8 20.5 27.5 34.5 27.2 Z" fill="#FFFFFF"/>
    <path d="M39.2 24.5 L23.5 51.5 L20.2 49.8 L35.8 24.5 Z" fill="#FFFFFF"/>
    <ellipse cx="16.8" cy="52" rx="7.6" ry="4.4" transform="rotate(-14 16.8 52)" fill="#FFFFFF"/>
  </svg>`,

  // 12. HD4FANS (pt.hd4fans.org) - 亮蓝发光方框 + 锐利纯白 N
  'pt.hd4fans.org': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#38BDF8"/><stop offset="100%" stop-color="#1D4ED8"/></linearGradient></defs>
    <rect width="64" height="64" rx="14" fill="url(#g)"/>
    <path d="M18 48V16h7.5l13 20.5V16H46v32h-7.2L25.5 27.2V48H18z" fill="#FFFFFF"/>
  </svg>`,

  // 13. U2 分享园 (u2.dmhy.org) - 冰蓝柔光方形印章底 + 经典优雅白色「花」字
  'u2.dmhy.org': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#93C5FD"/><stop offset="55%" stop-color="#60A5FA"/><stop offset="100%" stop-color="#3B82F6"/></linearGradient></defs>
    <rect width="64" height="64" rx="14" fill="url(#g)"/>
    <rect x="4" y="4" width="56" height="56" rx="11" fill="none" stroke="#FFFFFF" stroke-opacity="0.38" stroke-width="1.5"/>
    <text x="32" y="46.5" text-anchor="middle" fill="#FFFFFF" font-family="STKaiti, KaiTi, Songti SC, SimSun, serif" font-weight="700" font-size="40">花</text>
  </svg>`,

  // 14. GazelleGames (gazellegames.net) - 暗钢蓝底 + 银白锐利 GG + 底部微光线
  'gazellegames.net': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#334155"/><stop offset="100%" stop-color="#0F172A"/></linearGradient></defs>
    <rect width="64" height="64" rx="14" fill="url(#g)"/>
    <path d="M23 30h8v12c-2.2 1.6-5.2 2.4-8.4 2.4-6.8 0-11.6-4.8-11.6-12.4S15.8 19.6 22.8 19.6c3.8 0 6.8 1.5 8.6 4l-3.8 3.2c-1.2-1.5-2.8-2.4-4.8-2.4-3.8 0-6.4 2.8-6.4 7.6s2.6 7.6 6.4 7.6c1.4 0 2.6-.3 3.4-.8V34h-3.2v-4zm23 0h8v12c-2.2 1.6-5.2 2.4-8.4 2.4-6.8 0-11.6-4.8-11.6-12.4S38.8 19.6 45.8 19.6c3.8 0 6.8 1.5 8.6 4l-3.8 3.2c-1.2-1.5-2.8-2.4-4.8-2.4-3.8 0-6.4 2.8-6.4 7.6s2.6 7.6 6.4 7.6c1.4 0 2.6-.3 3.4-.8V34H46v-4z" fill="#E2E8F0"/>
    <rect x="16" y="50" width="32" height="3" rx="1.5" fill="#38BDF8"/>
  </svg>`,

  // 15. OurBits (ourbits.club) - 深黑蓝底 + 饱满发光蓝绿黄地球
  'ourbits.club': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      <radialGradient id="ocean" cx="38%" cy="32%" r="65%"><stop offset="0%" stop-color="#38BDF8"/><stop offset="55%" stop-color="#0284C7"/><stop offset="100%" stop-color="#1E3A8A"/></radialGradient>
      <radialGradient id="halo" cx="50%" cy="50%" r="50%"><stop offset="72%" stop-color="#38BDF8" stop-opacity="0"/><stop offset="100%" stop-color="#38BDF8" stop-opacity="0.45"/></radialGradient>
    </defs>
    <rect width="64" height="64" rx="14" fill="#070B19"/>
    <circle cx="32" cy="32" r="27" fill="url(#halo)"/>
    <circle cx="32" cy="32" r="24" fill="url(#ocean)"/>
    <path d="M18 16c5-2 11 1 13 6 1 3-3 6-4 9-1 4 3 8 1 12-2 4-8 5-12 2-5-4-8-11-6-18 1-5 4-9 8-11z" fill="#84CC16" fill-opacity="0.92"/>
    <path d="M38 14c7 2 13 8 14 16 1 6-2 12-7 16-3-2-6-6-5-10 1-3 5-5 4-9-1-4-7-5-8-9 0-2 1-3 2-4z" fill="#4ADE80" fill-opacity="0.9"/>
    <ellipse cx="25" cy="21" rx="8" ry="4" transform="rotate(-28 25 21)" fill="#FFFFFF" fill-opacity="0.22"/>
  </svg>`,

  // 16. Redacted (redacted.sh) - 纯白圆角底 + 黑色耳机 + 居中鲜红点
  'redacted.sh': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <rect width="64" height="64" rx="14" fill="#F8FAFC"/>
    <path d="M16 36v-4a16 16 0 0 1 32 0v4" fill="none" stroke="#18181B" stroke-width="5.5" stroke-linecap="round"/>
    <rect x="12" y="33" width="9" height="17" rx="4.5" fill="#18181B"/>
    <rect x="43" y="33" width="9" height="17" rx="4.5" fill="#18181B"/>
    <circle cx="32" cy="37" r="6" fill="#EF4444"/>
  </svg>`,

  // 17. DICMusic (dicmusic.com) - 深蓝夜空底 + 跃起的天蓝海豚
  'dicmusic.com': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <rect width="64" height="64" rx="14" fill="#0F172A"/>
    <path d="M11 36c6-12 19-16 31-10 4 2 8 6 11 9-4 1-8 0-11-1-3 3-7 5-12 5-3 3-6 5-9 6 1-3 2-5 2-7-4 0-8 1-12 3 0-2 0-3 0-5z" fill="#38BDF8"/>
    <path d="M28 24l6-7c1 3 1 6 0 8z" fill="#7DD3FC"/>
    <circle cx="43" cy="30" r="1.6" fill="#0F172A"/>
  </svg>`,

  // 18. HAIDAN 海胆之家 (haidan.video) - 纯白圆角底 + 紫红萌系多刺海胆
  'haidan.video': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <rect width="64" height="64" rx="14" fill="#F8FAFC"/>
    <g stroke="#9333EA" stroke-width="3.2" stroke-linecap="round">
      <line x1="32" y1="10" x2="32" y2="54"/><line x1="10" y1="32" x2="54" y2="32"/>
      <line x1="16" y1="16" x2="48" y2="48"/><line x1="48" y1="16" x2="16" y2="48"/>
      <line x1="21" y1="12" x2="43" y2="52"/><line x1="43" y1="12" x2="21" y2="52"/>
      <line x1="12" y1="21" x2="52" y2="43"/><line x1="12" y1="43" x2="52" y2="21"/>
    </g>
    <circle cx="32" cy="32" r="14" fill="#A855F7"/>
    <circle cx="27" cy="30" r="2.6" fill="#FFFFFF"/><circle cx="37" cy="30" r="2.6" fill="#FFFFFF"/>
    <circle cx="27.5" cy="30" r="1.2" fill="#18181B"/><circle cx="37.5" cy="30" r="1.2" fill="#18181B"/>
  </svg>`,

  // 19. Audiences (audiences.me) - 纯白底 + 挺拔黑色几何大 A + 底部清晰 AUDIENCES 字标
  'audiences.me': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <rect width="64" height="64" rx="14" fill="#FFFFFF"/>
    <path d="M32 10L16 42h7.6l3-6.6h10.8l3 6.6H48L32 10zm-2.8 19.4L32 22.8l2.8 6.6h-5.6z" fill="#18181B"/>
    <text x="32" y="54" text-anchor="middle" fill="#18181B" font-family="Segoe UI, Arial, sans-serif" font-weight="800" font-size="9.6" letter-spacing="0.5">AUDIENCES</text>
  </svg>`,

  // 20. 葡萄 (pt.sjtu.edu.cn) - 纯白底 + 鲜亮橘橙大葡萄串 + 白色镂空圆珠颗粒 + 橙黄叶瓣
  'pt.sjtu.edu.cn': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <rect width="64" height="64" rx="14" fill="#FFFFFF"/>
    <path d="M35 16c4-6 12-7 16-3-3 5-9 7-16 3z" fill="#FBBF24"/>
    <path d="M29 10c2 2 3 5 2 8" fill="none" stroke="#F59E0B" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M11 26c0-6 6-10 18-10 13 0 21 6 21 15 0 11-11 24-21 24-11 0-18-13-18-29z" fill="#F97316"/>
    <g fill="none" stroke="#FFFFFF" stroke-width="2.4">
      <circle cx="24" cy="26" r="4.5"/><circle cx="35" cy="27" r="4.5"/><circle cx="43" cy="33" r="4.2"/>
      <circle cx="21" cy="36" r="4.5"/><circle cx="31" cy="37" r="4.5"/>
      <circle cx="27" cy="46" r="4.3"/><circle cx="37" cy="44" r="4"/>
    </g>
  </svg>`,

  // 21. KEEPFRDS (pt.keepfrds.com) - 浅白圆角底 + 展翅双翼环抱 KF
  'pt.keepfrds.com': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <rect width="64" height="64" rx="14" fill="#F8FAFC"/>
    <path d="M8 24l14 4v9L12 34l-4-10zm48 0l-14 4v9l10-3 4-10z" fill="#0EA5E9"/>
    <circle cx="32" cy="32" r="14" fill="#1E293B"/>
    <path d="M24 25h3.2v5.8l4.4-5.8h3.8l-5 6.3 5.4 7.7h-4l-3.7-5.5-1 1.2V39H24V25zm12.5 0H44v2.8h-4.3v3h3.8v2.8h-3.8V39h-3.2V25z" fill="#FFFFFF"/>
  </svg>`,

  // 22. UltraHD (ultrahd.net) - 深黑底 + 立体层叠绚丽彩虹折光扇翼
  'ultrahd.net': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      <linearGradient id="u1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#E0F2FE"/><stop offset="45%" stop-color="#38BDF8"/><stop offset="100%" stop-color="#2563EB"/></linearGradient>
      <linearGradient id="u2" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#A3E635"/><stop offset="55%" stop-color="#FACC15"/><stop offset="100%" stop-color="#F97316"/></linearGradient>
      <linearGradient id="u3" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#F43F5E"/><stop offset="60%" stop-color="#EC4899"/><stop offset="100%" stop-color="#8B5CF6"/></linearGradient>
    </defs>
    <rect width="64" height="64" rx="14" fill="#09090B"/>
    <path d="M13 42C10 25 21 12 37 11c-8 10-12 22-10 37-6-1-12-3-14-6z" fill="url(#u1)"/>
    <path d="M23 48c-1-15 6-28 21-35-4 14-2 27 5 39-9 1-19-1-26-4z" fill="url(#u2)" fill-opacity="0.94"/>
    <path d="M35 52c-2-11 3-23 16-30 2 12 0 24-6 31-3 1-7 0-10-1z" fill="url(#u3)" fill-opacity="0.92"/>
  </svg>`,

  // 23. 我好闲 (whax.net) - 翠青渐变底 + 白色交错双 W 几何丝带
  'whax.net': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#06B6D4"/><stop offset="100%" stop-color="#0F766E"/></linearGradient></defs>
    <rect width="64" height="64" rx="14" fill="url(#g)"/>
    <polyline points="12,18 22,42 32,23 42,42 52,18" fill="none" stroke="#FFFFFF" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="18" y="48" width="28" height="3.2" rx="1.6" fill="#CCFBF1" fill-opacity="0.85"/>
  </svg>`
};

// 同站多域名别名映射
const HOST_ALIASES = {
  'kp.m-team.cc': 'm-team.cc',
  'm-team.io': 'm-team.cc',
  'chdbits.co': 'ptchdbits.co',
  'hdchina.org': 'hdwing.org'
};

const encodedCache = new Map();

/**
 * 若该网址属于已高清矢量重绘的 PT 站点，返回无限高清 SVG Data URL，否则返回 null
 */
export function getPtHdRedrawnIconUrl(rawUrl) {
  if (!rawUrl) return null;
  let host = '';
  try {
    host = new URL(rawUrl).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return null;
  }

  const canonical = HOST_ALIASES[host] || host;
  let svg = PT_HD_SVG_MAP[canonical];
  if (!svg) {
    // 尝试二级主域名匹配
    const parts = canonical.split('.');
    if (parts.length > 2) {
      const root = parts.slice(-2).join('.');
      svg = PT_HD_SVG_MAP[HOST_ALIASES[root] || root];
    }
  }
  if (!svg) return null;

  if (!encodedCache.has(canonical)) {
    encodedCache.set(canonical, `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
  }
  return encodedCache.get(canonical);
}

export const PT_HD_ICON_COUNT = Object.keys(PT_HD_SVG_MAP).length;
