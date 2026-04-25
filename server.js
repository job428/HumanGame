const path = require('path');
const express = require('express');
const app = express();
const PORT = process.env.PORT ? Number(process.env.PORT) : 3900;
app.use('/assets', express.static(path.join(__dirname, 'public')));
app.get('/', (req,res)=>res.type('html').send(`<!doctype html><html lang="th"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"/><title>Banished-style Tree Village</title><style>html,body{margin:0;height:100%;overflow:hidden;background:#111}#hud{position:fixed;left:10px;right:10px;top:10px;z-index:10;color:#fff;font-family:system-ui,sans-serif}#hud .box{background:rgba(0,0,0,.7);padding:10px 12px;border-radius:12px;display:inline-block}.err{position:fixed;left:10px;right:10px;bottom:10px;max-height:40vh;overflow:auto;white-space:pre-wrap;background:rgba(120,0,0,.9);color:#fff;padding:10px;border-radius:12px;z-index:20;display:none}</style></head><body><div id="hud"><div class="box"><b>Banished-style Tree Village</b><div id="status">loading banished-style scene</div></div></div><pre id="err" class="err"></pre><script>document.getElementById('status').textContent='loading bundle.js';</script><script src="/assets/bundle.js"></script></body></html>`));
app.listen(PORT, ()=> console.log(`three-gltf-test listening on :${PORT}`));
