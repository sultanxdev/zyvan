const path = require('path');
const toolsDir = path.join(process.env.TEMP, 'brag-tools', 'node_modules');
const ffmpeg = require(path.join(toolsDir, 'ffmpeg-static'));
const pw = require(path.join(toolsDir, 'playwright-core'));
const fs = require('fs');

console.log('ffmpeg exists:', fs.existsSync(ffmpeg), ffmpeg);

(async () => {
  const browser = await pw.chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu-sandbox'],
  });
  console.log('chrome version:', browser.version());
  await browser.close();
})();
