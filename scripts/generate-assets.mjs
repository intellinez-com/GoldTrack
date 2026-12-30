import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const RES_DIR = path.join(ROOT, 'android', 'app', 'src', 'main', 'res');

// ============================================================
// 1. APP ICON — Adaptive Icon Foreground (just the chart arrow)
// ============================================================
// Android adaptive icons use a 108dp canvas with 72dp safe zone centered.
// We create the foreground layer with the icon art centered in the safe zone.

const iconForegroundSvg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 432 432" fill="none">
  <defs>
    <linearGradient id="goldGrad" x1="0" y1="0" x2="432" y2="432" gradientUnits="userSpaceOnUse">
      <stop stop-color="#f59e0b"/>
      <stop offset="1" stop-color="#d97706"/>
    </linearGradient>
  </defs>
  <!-- Arrow chart centered in the 288px safe zone (72px padding on each side at 432px) -->
  <path d="M112 280L180 212L232 264L330 166M330 166H278M330 166V218" 
        stroke="url(#goldGrad)" stroke-width="32" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`;

// Legacy icon (full icon with background baked in, rounded corners)
const legacyIconSvg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none">
  <rect width="512" height="512" rx="100" fill="#0b1222"/>
  <defs>
    <linearGradient id="goldGrad2" x1="0" y1="0" x2="512" y2="512" gradientUnits="userSpaceOnUse">
      <stop stop-color="#f59e0b"/>
      <stop offset="1" stop-color="#d97706"/>
    </linearGradient>
  </defs>
  <path d="M128 340L200 268L260 328L390 198M390 198H330M390 198V258" 
        stroke="url(#goldGrad2)" stroke-width="36" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`;

// Round legacy icon
const legacyRoundIconSvg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none">
  <circle cx="256" cy="256" r="256" fill="#0b1222"/>
  <defs>
    <linearGradient id="goldGrad3" x1="0" y1="0" x2="512" y2="512" gradientUnits="userSpaceOnUse">
      <stop stop-color="#f59e0b"/>
      <stop offset="1" stop-color="#d97706"/>
    </linearGradient>
  </defs>
  <path d="M140 320L200 260L252 312L376 188M376 188H320M376 188V244" 
        stroke="url(#goldGrad3)" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`;

// ============================================================
// 2. SPLASH SCREEN — Dark background with centered logo + text
// ============================================================
function createSplashSvg(width, height) {
    const logoSize = Math.min(width, height) * 0.2;
    const cx = width / 2;
    const cy = height / 2 - logoSize * 0.5;
    const fontSize = Math.min(width, height) * 0.06;
    const subFontSize = fontSize * 0.5;

    return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" fill="none">
  <rect width="${width}" height="${height}" fill="#0b1222"/>
  
  <!-- Logo icon -->
  <defs>
    <linearGradient id="splashGrad" x1="${cx - logoSize / 2}" y1="${cy - logoSize / 2}" x2="${cx + logoSize / 2}" y2="${cy + logoSize / 2}" gradientUnits="userSpaceOnUse">
      <stop stop-color="#f59e0b"/>
      <stop offset="1" stop-color="#d97706"/>
    </linearGradient>
  </defs>
  
  <rect x="${cx - logoSize / 2}" y="${cy - logoSize / 2}" width="${logoSize}" height="${logoSize}" rx="${logoSize * 0.22}" fill="url(#splashGrad)"/>
  
  <!-- Arrow chart inside the logo -->
  <path d="M${cx - logoSize * 0.3} ${cy + logoSize * 0.15} L${cx - logoSize * 0.12} ${cy - logoSize * 0.02} L${cx + logoSize * 0.05} ${cy + logoSize * 0.12} L${cx + logoSize * 0.3} ${cy - logoSize * 0.15} M${cx + logoSize * 0.3} ${cy - logoSize * 0.15} H${cx + logoSize * 0.17} M${cx + logoSize * 0.3} ${cy - logoSize * 0.15} V${cy - logoSize * 0.02}" 
        stroke="white" stroke-width="${logoSize * 0.08}" stroke-linecap="round" stroke-linejoin="round"/>
  
  <!-- App name -->
  <text x="${cx}" y="${cy + logoSize * 0.75}" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-weight="700" font-size="${fontSize}" fill="#fbbf24">GoldTrack</text>
  
  <!-- Subtitle -->
  <text x="${cx}" y="${cy + logoSize * 0.75 + subFontSize * 1.8}" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-weight="400" font-size="${subFontSize}" fill="#94a3b8">Investment Tracker</text>
</svg>
`;
}

// ============================================================
// 3. GENERATE ALL ASSETS
// ============================================================

// Android icon density sizes
// Foreground: 108dp * density (used with adaptive icon)
// Legacy: 48dp * density
const iconSizes = {
    'mipmap-mdpi': { foreground: 108, legacy: 48 },
    'mipmap-hdpi': { foreground: 162, legacy: 72 },
    'mipmap-xhdpi': { foreground: 216, legacy: 96 },
    'mipmap-xxhdpi': { foreground: 324, legacy: 144 },
    'mipmap-xxxhdpi': { foreground: 432, legacy: 192 },
};

// Splash screen sizes for different densities and orientations
const splashSizes = {
    'drawable-port-mdpi': { w: 320, h: 480 },
    'drawable-port-hdpi': { w: 480, h: 800 },
    'drawable-port-xhdpi': { w: 720, h: 1280 },
    'drawable-port-xxhdpi': { w: 960, h: 1600 },
    'drawable-port-xxxhdpi': { w: 1280, h: 1920 },
    'drawable-land-mdpi': { w: 480, h: 320 },
    'drawable-land-hdpi': { w: 800, h: 480 },
    'drawable-land-xhdpi': { w: 1280, h: 720 },
    'drawable-land-xxhdpi': { w: 1600, h: 960 },
    'drawable-land-xxxhdpi': { w: 1920, h: 1280 },
};

async function generateIcons() {
    console.log('🎨 Generating app icons...');

    for (const [folder, sizes] of Object.entries(iconSizes)) {
        const dir = path.join(RES_DIR, folder);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

        // Foreground (for adaptive icon)
        await sharp(Buffer.from(iconForegroundSvg))
            .resize(sizes.foreground, sizes.foreground)
            .png()
            .toFile(path.join(dir, 'ic_launcher_foreground.png'));

        // Legacy icon
        await sharp(Buffer.from(legacyIconSvg))
            .resize(sizes.legacy, sizes.legacy)
            .png()
            .toFile(path.join(dir, 'ic_launcher.png'));

        // Legacy round icon
        await sharp(Buffer.from(legacyRoundIconSvg))
            .resize(sizes.legacy, sizes.legacy)
            .png()
            .toFile(path.join(dir, 'ic_launcher_round.png'));

        console.log(`  ✅ ${folder}: foreground ${sizes.foreground}px, legacy ${sizes.legacy}px`);
    }
}

async function generateSplashScreens() {
    console.log('🖼️  Generating splash screens...');

    for (const [folder, size] of Object.entries(splashSizes)) {
        const dir = path.join(RES_DIR, folder);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

        const svg = createSplashSvg(size.w, size.h);
        await sharp(Buffer.from(svg))
            .resize(size.w, size.h)
            .png()
            .toFile(path.join(dir, 'splash.png'));

        console.log(`  ✅ ${folder}: ${size.w}x${size.h}`);
    }

    // Also generate the default drawable splash
    const defaultDir = path.join(RES_DIR, 'drawable');
    if (!fs.existsSync(defaultDir)) fs.mkdirSync(defaultDir, { recursive: true });
    const defaultSvg = createSplashSvg(480, 800);
    await sharp(Buffer.from(defaultSvg))
        .resize(480, 800)
        .png()
        .toFile(path.join(defaultDir, 'splash.png'));
    console.log('  ✅ drawable (default): 480x800');
}

async function generateWebIcons() {
    console.log('🌐 Generating web/PWA icons...');

    const publicDir = path.join(ROOT, 'public');

    // 192x192 for PWA
    await sharp(Buffer.from(legacyIconSvg))
        .resize(192, 192)
        .png()
        .toFile(path.join(publicDir, 'android-chrome-192x192.png'));

    // 512x512 for PWA
    await sharp(Buffer.from(legacyIconSvg))
        .resize(512, 512)
        .png()
        .toFile(path.join(publicDir, 'android-chrome-512x512.png'));

    // Apple touch icon
    await sharp(Buffer.from(legacyIconSvg))
        .resize(180, 180)
        .png()
        .toFile(path.join(publicDir, 'apple-touch-icon.png'));

    // Favicon 32x32
    await sharp(Buffer.from(legacyIconSvg))
        .resize(32, 32)
        .png()
        .toFile(path.join(publicDir, 'favicon-32x32.png'));

    // Favicon (general)
    await sharp(Buffer.from(legacyIconSvg))
        .resize(64, 64)
        .png()
        .toFile(path.join(publicDir, 'favicon.png'));

    console.log('  ✅ PWA icons (192, 512, 180, 32, 64)');
}

async function main() {
    console.log('');
    console.log('🏗️  GoldTrack Asset Generator');
    console.log('================================');
    console.log('');

    await generateIcons();
    console.log('');
    await generateSplashScreens();
    console.log('');
    await generateWebIcons();

    console.log('');
    console.log('✨ All assets generated successfully!');
    console.log('');
    console.log('Run "npm run cap:sync" to copy assets to the native project.');
}

main().catch(console.error);
