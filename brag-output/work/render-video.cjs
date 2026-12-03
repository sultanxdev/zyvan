const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const TOOLS_DIR = path.join(process.env.TEMP, 'brag-tools', 'node_modules');
const pw = require(path.join(TOOLS_DIR, 'playwright-core'));
const ffmpegPath = require(path.join(TOOLS_DIR, 'ffmpeg-static'));

const WORK_DIR = __dirname;
const OUT_DIR = path.resolve(WORK_DIR, '..');
const FRAMES_DIR = path.join(WORK_DIR, 'frames');
const STILLS_DIR = path.join(WORK_DIR, 'stills');

const FPS = 30;
const DURATION_SEC = 20;
const TOTAL_FRAMES = FPS * DURATION_SEC; // 600

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.css': 'text/css',
  '.js': 'application/javascript',
};

function startStaticServer(rootDir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      const rel = urlPath === '/' ? 'scene.html' : urlPath.replace(/^\/+/, '');
      const fullPath = path.join(rootDir, rel);
      if (!fs.existsSync(fullPath)) {
        res.statusCode = 404;
        res.end('Not found');
        return;
      }
      const ext = path.extname(fullPath);
      res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
      fs.createReadStream(fullPath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}/scene.html` });
    });
  });
}

(async () => {
  const mode = process.argv.includes('--stills-only') ? 'stills' : 'full';
  fs.mkdirSync(STILLS_DIR, { recursive: true });
  fs.mkdirSync(FRAMES_DIR, { recursive: true });

  const { server, url } = await startStaticServer(WORK_DIR);
  const browser = await pw.chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu-sandbox'],
  });

  try {
    const page = await browser.newPage({
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor: 1,
    });
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.evaluate(async () => {
      await document.fonts.ready;
      const imgs = Array.from(document.querySelectorAll('img'));
      await Promise.all(
        imgs.map((img) =>
          img.complete ? Promise.resolve() : new Promise((r) => { img.onload = r; img.onerror = r; })
        )
      );
    });

    if (mode === 'stills') {
      const checkTimes = [
        ['01_hook_mid.png', 1.8],
        ['02_reveal_settled.png', 4.6],
        ['03_sdk_outbox.png', 8.5],
        ['03b_retry_dlx.png', 10.2],
        ['03c_delivered.png', 11.4],
        ['04_console_click.png', 13.05],
        ['04b_replayed.png', 15.2],
        ['05_outro_settled.png', 18.5],
      ];
      for (const [name, tSec] of checkTimes) {
        await page.evaluate((t) => window.renderAt(t), tSec);
        await page.screenshot({ path: path.join(STILLS_DIR, name), type: 'png' });
        console.log('Captured still:', name, 'at', tSec);
      }
      return;
    }

    // Full deterministic 600-frame render
    for (let f = 0; f < TOTAL_FRAMES; f++) {
      const t = f / FPS;
      await page.evaluate((time) => window.renderAt(time), t);
      const frameName = `frame_${String(f).padStart(4, '0')}.png`;
      await page.screenshot({ path: path.join(FRAMES_DIR, frameName), type: 'png' });
      if (f % 100 === 0) console.log(`Rendered frame ${f}/${TOTAL_FRAMES}`);
    }

    // Pull strongest settled frame (Scene 2 hero @ 4.6s OR Scene 5 @ 18.5s -> frame 555) to brag.jpg
    // Scene 5 settled frame (frame 555) shows the crisp zyvan logo + headline + pnpm install command cleanly as frame 0 poster
    const posterSrc = path.join(FRAMES_DIR, 'frame_0555.png');
    const posterJpg = path.join(OUT_DIR, 'brag.jpg');
    execFileSync(ffmpegPath, ['-y', '-i', posterSrc, '-q:v', '2', posterJpg], { stdio: 'inherit' });

    // Bake poster cleanly as frame 0 (replacing frame_0000.png without changing duration/sync)
    execFileSync(
      ffmpegPath,
      ['-y', '-i', posterJpg, '-pix_fmt', 'rgba', path.join(FRAMES_DIR, 'frame_0000.png')],
      { stdio: 'inherit' }
    );

    const rawVideo = path.join(WORK_DIR, 'video_silent.mp4');
    const audioWav = path.join(WORK_DIR, 'audio.wav');
    const finalMp4 = path.join(OUT_DIR, 'brag.mp4');

    execFileSync(
      ffmpegPath,
      [
        '-y',
        '-framerate', String(FPS),
        '-i', path.join(FRAMES_DIR, 'frame_%04d.png'),
        '-i', audioWav,
        '-c:v', 'libx264',
        '-pix_fmt', 'yuv420p',
        '-preset', 'medium',
        '-crf', '18',
        '-r', String(FPS),
        '-c:a', 'aac',
        '-b:a', '192k',
        '-shortest',
        '-movflags', '+faststart',
        finalMp4,
      ],
      { stdio: 'inherit' }
    );

    console.log('Rendered final MP4:', finalMp4);
  } finally {
    await browser.close();
    server.close();
  }
})();
