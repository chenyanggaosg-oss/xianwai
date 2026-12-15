// Electron shell for the Steam build of 弦外 Beyond the Strings
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

let steam = null;
try {
  // steamworks.js is optional: the game runs without Steam (e.g. for itch.io or testing)
  const sw = require('steamworks.js');
  const appId = Number(process.env.STEAM_APP_ID || require('fs').readFileSync(path.join(__dirname, '..', 'steam_appid.txt'), 'utf8').trim());
  steam = sw.init(appId);
  sw.electronEnableSteamOverlay();
} catch (e) { console.log('[steam] not available:', e.message); }

let win;
function create() {
  win = new BrowserWindow({
    width: 1280, height: 720, minWidth: 960, minHeight: 540,
    backgroundColor: '#0c0b0a', autoHideMenuBar: true, show: false,
    title: '弦外 · Beyond the Strings',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, backgroundThrottling: false },
  });
  win.setMenu(null);
  win.loadFile(path.join(__dirname, '..', 'index.html'));
  win.once('ready-to-show', () => win.show());
}
ipcMain.on('xw:fullscreen', (_e, v) => win && win.setFullScreen(!!v));
ipcMain.on('xw:quit', () => app.quit());
ipcMain.on('xw:achievement', (_e, id) => {
  try { if (steam && !steam.achievement.isActivated(id)) steam.achievement.activate(id); } catch (e) { console.log('[steam] achievement failed', e.message); }
});
app.whenReady().then(create);
app.on('window-all-closed', () => app.quit());
