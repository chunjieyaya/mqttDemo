const { app, BrowserWindow } = require("electron");
const path = require("path");

async function captureView(win, name, width, height) {
  win.setSize(width, height);
  await new Promise((resolve) => setTimeout(resolve, 300));
  const image = await win.webContents.capturePage();
  const out = path.join(__dirname, `tmp-ui-${name}.png`);
  require("fs").writeFileSync(out, image.toPNG());
}

async function capture() {
  const win = new BrowserWindow({
    width: 1440,
    height: 1190,
    show: false,
    backgroundColor: "#f3f6f8",
    webPreferences: {
      preload: path.join(__dirname, "tmp-ui-preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  await win.loadFile(path.join(__dirname, "src", "index.html"));
  await new Promise((resolve) => setTimeout(resolve, 900));
  await captureView(win, "mqtt", 1440, 1190);
  await win.webContents.executeJavaScript("document.querySelector('[data-tool=\"json\"]').click()");
  await captureView(win, "json", 1440, 1190);
  await win.webContents.executeJavaScript("document.querySelector('[data-tool=\"converter\"]').click()");
  await captureView(win, "converter", 1440, 1190);
  await win.webContents.executeJavaScript("document.querySelector('[data-tool=\"lan\"]').click()");
  await captureView(win, "lan", 1440, 1190);
  await win.webContents.executeJavaScript("document.querySelector('[data-tool=\"mqtt\"]').click()");
  await captureView(win, "mobile", 390, 844);
  const overflow = await win.webContents.executeJavaScript(`
    (() => {
      const nodes = [];
      for (const node of document.querySelectorAll("*")) {
        const rect = node.getBoundingClientRect();
        const maxWidth = Math.max(rect.right, node.scrollWidth || 0);
        if (maxWidth > window.innerWidth) {
          nodes.push([
            node.tagName,
            node.id || "",
            typeof node.className === "string" ? node.className : "",
            Math.round(rect.width),
            Math.round(rect.right),
            node.scrollWidth || 0
          ]);
        }
      }
      return nodes.sort((a, b) => Math.max(b[4], b[5]) - Math.max(a[4], a[5])).slice(0, 12);
    })()
  `);
  require("fs").writeFileSync(
    path.join(__dirname, "tmp-ui-overflow.json"),
    JSON.stringify({
      innerWidth: await win.webContents.executeJavaScript("window.innerWidth"),
      bodyScrollWidth: await win.webContents.executeJavaScript("document.body.scrollWidth"),
      overflow,
    }, null, 2)
  );
  await win.close();
  app.quit();
}

app.whenReady().then(capture).catch((error) => {
  console.error(error);
  app.exit(1);
});
