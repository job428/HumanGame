(async function () {
  const status = document.getElementById('status');
  const errBox = document.getElementById('err');
  const buildBar = document.getElementById('buildBar');
  const resText = document.getElementById('resText');
  const showErr = (err) => {
    console.error(err);
    status.textContent = 'bundle error';
    errBox.style.display = 'block';
    errBox.textContent = String(err && (err.stack || err.message) || err);
  };

  try {
    const THREE = await import('https://unpkg.com/three@0.171.0/build/three.module.js');
    const OrbitControlsMod = await import('https://unpkg.com/three@0.171.0/examples/jsm/controls/OrbitControls.js?module');
    const GLTFLoaderMod = await import('https://unpkg.com/three@0.171.0/examples/jsm/loaders/GLTFLoader.js?module');
    const OrbitControls = OrbitControlsMod.OrbitControls;
    const GLTFLoader = GLTFLoaderMod.GLTFLoader;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xc7d0c1);
    scene.fog = new THREE.Fog(0xc7d0c1, 40, 88);

    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.01, 120);
    camera.position.set(15, 13, 14);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    document.body.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableRotate = false;
    controls.touches.ONE = THREE.TOUCH.PAN;
    controls.touches.TWO = THREE.TOUCH.DOLLY;
    controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
    controls.mouseButtons.RIGHT = THREE.MOUSE.PAN;
    controls.enableDamping = true;
    controls.target.set(0, 2, 0);
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.minPolarAngle = Math.PI * 0.18;
    controls.minDistance = 6;
    controls.maxDistance = 42;
    controls.enablePan = true;
    controls.screenSpacePanning = false;
    controls.panSpeed = 1.1;
    controls.maxTargetRadius = 18;

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let threeTouchRotate = false;
    let lastThreeCenterX = 0;
    let lastThreeCenterY = 0;
    let pinchZooming = false;
    let lastPinchDistance = 0;

    function avgTouch(touches) {
      let x = 0, y = 0;
      for (let i = 0; i < touches.length; i++) { x += touches[i].clientX; y += touches[i].clientY; }
      return { x: x / touches.length, y: y / touches.length };
    }

    window.addEventListener('mousemove', (e) => {
      mouseX = e.clientX; mouseY = e.clientY;
      if (dragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        controls.target.x -= dx * 0.02;
        controls.target.z += dy * 0.02;
        lastX = e.clientX; lastY = e.clientY;
      }
    });

    renderer.domElement.addEventListener('pointerdown', (e) => {
      if (e.button === 1 || e.button === 2 || (e.button === 0 && e.shiftKey)) {
        dragging = true; lastX = e.clientX; lastY = e.clientY;
      }
    });
    window.addEventListener('pointerup', () => { dragging = false; });
    renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

    renderer.domElement.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) {
        pinchZooming = true;
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        lastPinchDistance = Math.hypot(dx, dy);
      }
      if (e.touches.length === 3) {
        threeTouchRotate = true;
        const c = avgTouch(e.touches);
        lastThreeCenterX = c.x; lastThreeCenterY = c.y;
      }
    }, { passive: false });

    renderer.domElement.addEventListener('touchmove', (e) => {
      if (e.touches.length === 2 && pinchZooming) {
        e.preventDefault();
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        const delta = dist - lastPinchDistance;
        const offset = camera.position.clone().sub(controls.target);
        const len = offset.length();
        const nextLen = THREE.MathUtils.clamp(len - delta * 0.07, controls.minDistance, controls.maxDistance);
        offset.setLength(nextLen);
        camera.position.copy(controls.target).add(offset);
        lastPinchDistance = dist;
      }
      if (e.touches.length === 3 && threeTouchRotate) {
        e.preventDefault();
        const c = avgTouch(e.touches);
        const dx = c.x - lastThreeCenterX;
        const dy = c.y - lastThreeCenterY;
        const offset = camera.position.clone().sub(controls.target);
        const spherical = new THREE.Spherical().setFromVector3(offset);
        spherical.theta -= dx * 0.01;
        spherical.phi -= dy * 0.008;
        spherical.phi = Math.max(0.35, Math.min(Math.PI * 0.48, spherical.phi));
        offset.setFromSpherical(spherical);
        camera.position.copy(controls.target).add(offset);
        camera.lookAt(controls.target);
        lastThreeCenterX = c.x; lastThreeCenterY = c.y;
      }
    }, { passive: false });

    renderer.domElement.addEventListener('touchend', (e) => {
      if (e.touches.length < 3) threeTouchRotate = false;
      if (e.touches.length < 2) pinchZooming = false;
    });

    scene.add(new THREE.AmbientLight(0xf6f0e2, 1.22));
    const sun = new THREE.DirectionalLight(0xffefd6, 2.45);
    sun.position.set(12, 20, 10);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -20;
    sun.shadow.camera.right = 20;
    sun.shadow.camera.top = 20;
    sun.shadow.camera.bottom = -20;
    scene.add(sun);
    const fill = new THREE.DirectionalLight(0xbfd0e0, 0.85);
    fill.position.set(-12, 10, -8);
    scene.add(fill);

    function canvasTex(draw, w = 96, h = 96) {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d'); draw(g, w, h);
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
    }
    const grassTex = canvasTex((g,w,h)=>{ g.fillStyle='#6e825b'; g.fillRect(0,0,w,h); for(let i=0;i<900;i++){ g.fillStyle=['#617450','#7f946c','#576848','#88a073','#4d6040'][i%5]; g.fillRect(Math.random()*w,Math.random()*h,2,4);} }); grassTex.repeat.set(16,16);
    const dirtTex = canvasTex((g,w,h)=>{ g.fillStyle='#7a644f'; g.fillRect(0,0,w,h); for(let i=0;i<450;i++){ g.fillStyle=['#8d755d','#685440','#5f4b3a','#987e64'][i%4]; g.fillRect(Math.random()*w,Math.random()*h,3,2);} }); dirtTex.repeat.set(10,10);
    const woodTex = canvasTex((g,w,h)=>{ g.fillStyle='#7b5b42'; g.fillRect(0,0,w,h); for(let y=0;y<h;y+=10){ g.fillStyle='#634934'; g.fillRect(0,y,w,2);} for(let i=0;i<120;i++){ g.fillStyle='#8f6d4f'; g.fillRect(Math.random()*w,Math.random()*h,10,1);} });
    const roofTex = canvasTex((g,w,h)=>{ g.fillStyle='#5d4631'; g.fillRect(0,0,w,h); for(let y=0;y<h;y+=8){ g.fillStyle='#71563d'; g.fillRect(0,y,w,3);} });
    const stoneTex = canvasTex((g,w,h)=>{ g.fillStyle='#908b84'; g.fillRect(0,0,w,h); for(let i=0;i<180;i++){ g.fillStyle=['#a49f97','#7f7a73','#b9b4ad','#6f6b65'][i%4]; g.fillRect(Math.random()*w,Math.random()*h,10,7);} });

    const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1, color: 0xe6efe0 });
    const pathMat = new THREE.MeshStandardMaterial({ map: dirtTex, roughness: 1, color: 0xf2e6d7 });
    const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.95 });
    const roofMat = new THREE.MeshStandardMaterial({ map: roofTex, roughness: 1 });
    const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 1 });
    const clothMat = new THREE.MeshStandardMaterial({ color: 0x7c8966, roughness: 1 });
    const wheatMat = new THREE.MeshStandardMaterial({ color: 0xb89f62, roughness: 1 });
    const waterMat = new THREE.MeshStandardMaterial({ color: 0x73889a, roughness: 0.22 });
    const fireMat = new THREE.MeshStandardMaterial({ color: 0xff9148, emissive: 0xff6a1a, emissiveIntensity: 1.5, roughness: 0.6 });
    const previewMatGreen = new THREE.MeshStandardMaterial({ color: 0x66c27a, transparent: true, opacity: 0.45 });
    const previewMatRed = new THREE.MeshStandardMaterial({ color: 0xd96b6b, transparent: true, opacity: 0.45 });

    const world = new THREE.Group();
    scene.add(world);
    const villagers = [];
    const windTargets = [];
    const animatedWater = [];
    const focusTargets = [];
    const placedBuildings = [];
    const lotRadius = 12.0;
    const lotFadeStart = 8.8;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0,1,0), 0);
    let buildMode = null;
    let preview = null;
    let previewValid = false;
    const resources = { wood: 120, stone: 80, food: 60 };

    function updateResources() {
      resText.textContent = `Wood ${resources.wood} · Stone ${resources.stone} · Food ${resources.food}`;
    }
    updateResources();

    function add(mesh, target = world) { target.add(mesh); return mesh; }
    function yAt(x, z) {
      const hill1 = Math.exp(-((x + 6) ** 2 + (z - 7) ** 2) / 70) * 0.9;
      const hill2 = Math.exp(-((x - 7) ** 2 + (z + 5) ** 2) / 64) * 0.7;
      const ridge = Math.sin(x * 0.22) * 0.16 + Math.cos(z * 0.18) * 0.14;
      const riverDip = -Math.exp(-((x - 8.5) ** 2) / 14) * 0.3;
      return hill1 + hill2 + ridge + riverDip;
    }

    function addFocusTarget(obj, baseColorScale = 1) {
      if (!obj) return;
      if (obj.isMesh) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        focusTargets.push({ mesh: obj, mats, baseColors: mats.map(m => m.color ? m.color.clone() : null), baseColorScale });
      } else if (obj.traverse) {
        obj.traverse((m) => {
          if (m.isMesh) {
            const mats = Array.isArray(m.material) ? m.material : [m.material];
            focusTargets.push({ mesh: m, mats, baseColors: mats.map(mm => mm.color ? mm.color.clone() : null), baseColorScale });
          }
        });
      }
    }

    const terrainGeo = new THREE.PlaneGeometry(54, 54, 56, 56);
    const pos = terrainGeo.attributes.position;
    for (let i=0;i<pos.count;i++) {
      const x = pos.getX(i), z = pos.getY(i); pos.setZ(i, yAt(x, z));
    }
    terrainGeo.rotateX(-Math.PI / 2); terrainGeo.computeVertexNormals();
    const terrain = new THREE.Mesh(terrainGeo, grassMat); terrain.receiveShadow = true; scene.add(terrain); addFocusTarget(terrain, 1);
    const river = add(new THREE.Mesh(new THREE.PlaneGeometry(7, 48), waterMat)); river.rotation.x = -Math.PI/2; river.rotation.z = 0.03; river.position.set(8.5, 0.12, 0); animatedWater.push(river); addFocusTarget(river, 1);

    function addPath(x, z, sx, sz, rot = 0, yOff = 0.05) {
      const m = add(new THREE.Mesh(new THREE.BoxGeometry(sx, 0.08, sz), pathMat));
      m.position.set(x, yAt(x, z) + yOff, z); m.rotation.y = rot; m.receiveShadow = true; addFocusTarget(m, 1); return m;
    }
    function addHouse(x, z, s = 1, tint = 0xffffff) {
      const y = yAt(x, z);
      const base = add(new THREE.Mesh(new THREE.BoxGeometry(2.7*s, 1.6*s, 2.3*s), woodMat.clone()));
      base.material.color = new THREE.Color(tint); base.position.set(x, y + 0.8*s, z); base.castShadow = true; base.receiveShadow = true;
      const roof = add(new THREE.Mesh(new THREE.ConeGeometry(2.25*s, 1.75*s, 4), roofMat)); roof.rotation.y = Math.PI/4; roof.position.set(x, y + 2.05*s, z); roof.castShadow = true;
      addFocusTarget(base,1); addFocusTarget(roof,1); placedBuildings.push({ x, z, r: 1.8 * s }); return { base, roof };
    }
    function addBarn(x, z, s = 1) {
      const y = yAt(x, z);
      const base = add(new THREE.Mesh(new THREE.BoxGeometry(3.8*s, 2.0*s, 2.7*s), woodMat));
      base.position.set(x, y + 1.0*s, z); base.castShadow = true; base.receiveShadow = true;
      const roof = add(new THREE.Mesh(new THREE.ConeGeometry(2.8*s, 1.9*s, 4), roofMat)); roof.rotation.y = Math.PI/4; roof.position.set(x, y + 2.45*s, z); roof.castShadow = true;
      addFocusTarget(base,1); addFocusTarget(roof,1); placedBuildings.push({ x, z, r: 2.4 * s }); return { base, roof };
    }
    function addStockpile(x, z, sx = 2.2, sz = 1.5) {
      const y = yAt(x, z);
      const base = add(new THREE.Mesh(new THREE.BoxGeometry(sx, 0.3, sz), woodMat));
      base.position.set(x, y + 0.15, z); base.castShadow = true; base.receiveShadow = true; addFocusTarget(base,1); placedBuildings.push({ x, z, r: Math.max(sx, sz) * 0.65 });
      addLogPile(x - 0.3, z, 4); addLogPile(x + 0.3, z + 0.2, 3);
    }
    function addSimpleBox(x, z, sx, sy, sz, mat) { const y=yAt(x,z); const m=add(new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat)); m.position.set(x,y+sy/2,z); m.castShadow=true; m.receiveShadow=true; addFocusTarget(m,1); return m; }
    function addLogPile(x, z, count = 4) { const y=yAt(x,z); for(let i=0;i<count;i++){ const log=add(new THREE.Mesh(new THREE.CylinderGeometry(0.11,0.11,1.0,7), woodMat)); log.rotation.z=Math.PI/2; log.position.set(x+(i%2)*0.08,y+0.16+Math.floor(i/2)*0.16,z+(i-count/2)*0.16); log.castShadow=true; addFocusTarget(log,1);} }
    function addFenceRun(x,z,count,axis='x'){ for(let i=0;i<count;i++){ const px=axis==='x'?x+i*0.9:x; const pz=axis==='x'?z:z+i*0.9; const y=yAt(px,pz); const post=add(new THREE.Mesh(new THREE.BoxGeometry(0.1,0.7,0.1),woodMat)); post.position.set(px,y+0.35,pz); const rail=add(new THREE.Mesh(new THREE.BoxGeometry(axis==='x'?0.9:0.08,0.08,axis==='x'?0.08:0.9),woodMat)); rail.position.copy(post.position).add(axis==='x'?new THREE.Vector3(0.45,0.18,0):new THREE.Vector3(0,0.18,0.45)); addFocusTarget(post,1); addFocusTarget(rail,1);} }
    function addWheatPatch(x,z,cols,rows,spacing=0.38){ for(let ix=0;ix<cols;ix++){ for(let iz=0;iz<rows;iz++){ const px=x+(ix-cols/2)*spacing+Math.random()*0.06; const pz=z+(iz-rows/2)*spacing+Math.random()*0.06; const y=yAt(px,pz); const stalk=add(new THREE.Mesh(new THREE.BoxGeometry(0.05,0.5+Math.random()*0.12,0.05),wheatMat)); stalk.position.set(px,y+0.22,pz); stalk.castShadow=true; addFocusTarget(stalk,1); } } }
    function addVillager(x,z,color,radius=0.3){ const y=yAt(x,z); const body=add(new THREE.Mesh(new THREE.CapsuleGeometry(0.2,0.72,4,8), new THREE.MeshStandardMaterial({color}))); body.position.set(x,y+0.82,z); body.castShadow=true; const head=add(new THREE.Mesh(new THREE.SphereGeometry(0.2,10,10), new THREE.MeshStandardMaterial({color:0xe0ba96}))); head.position.set(x,y+1.4,z); head.castShadow=true; addFocusTarget(body,1); addFocusTarget(head,1); villagers.push({body,head,phase:Math.random()*Math.PI*2,baseX:x,baseZ:z,radius}); }
    function addMarketStall(x,z){ const y=yAt(x,z); const table=add(new THREE.Mesh(new THREE.BoxGeometry(1.8,0.16,1.2),woodMat)); table.position.set(x,y+0.85,z); table.castShadow=true; const canopy=add(new THREE.Mesh(new THREE.BoxGeometry(2.0,0.1,1.4),clothMat)); canopy.position.set(x,y+1.55,z); canopy.castShadow=true; addFocusTarget(table,1); addFocusTarget(canopy,1); }
    function addCampfire(x,z){ const y=yAt(x,z); const fire=add(new THREE.Mesh(new THREE.ConeGeometry(0.24,0.6,7),fireMat)); fire.position.set(x,y+0.45,z); addFocusTarget(fire,1); const glow=new THREE.PointLight(0xff9a3d,1.4,6); glow.position.set(x,y+0.9,z); scene.add(glow); }
    function registerWindTarget(root){ root.traverse((obj)=>{ if(!obj.isMesh) return; const mat=obj.material; const name=((obj.name||'')+' '+(mat&&mat.name||'')).toLowerCase(); const isLeaves=name.includes('leaf')||name.includes('leaves'); windTargets.push({obj,isLeaves,baseRotX:obj.rotation.x,baseRotY:obj.rotation.y,baseRotZ:obj.rotation.z,basePosX:obj.position.x,basePosY:obj.position.y,phase:Math.random()*Math.PI*2,strength:isLeaves?0.8:0.22}); addFocusTarget(obj,1); }); }

    addPath(-2.5, 0.1, 18, 2.8, 0.12); addPath(-6.5, 5.2, 8, 2.1, -0.28); addPath(4.6, -3.5, 9, 2.0, 0.48); addPath(0.8, 7.8, 7, 1.7, 0.04);
    addHouse(-6.8, 1.4, 1.05, 0xf2ede2); addHouse(-0.8, -1.3, 0.96, 0xf8f4ea); addHouse(5.6, 3.1, 0.86, 0xf0ebe1); addBarn(4.2, -5.8, 0.95); addBarn(-5.8, 8.0, 0.75);
    addSimpleBox(10.5, 4.4, 2.0, 1.5, 1.8, woodMat); addSimpleBox(-12.0, 2.0, 1.8, 1.3, 1.5, woodMat); addSimpleBox(-13.0, 6.6, 1.7, 1.2, 1.4, woodMat);
    addStockpile(0.0, 2.3, 2.2, 1.5);
    addMarketStall(1.6, 5.6); addCampfire(-3.6, 3.0); addFenceRun(-1.2, -8.0, 9, 'x'); addFenceRun(-1.2, -4.2, 9, 'x'); addFenceRun(-1.2, -8.0, 5, 'z'); addFenceRun(6.0, -8.0, 5, 'z'); addWheatPatch(2.4, -6.2, 8, 3);
    addVillager(-1.4, 0.3, 0x6f7f5f, 0.34); addVillager(2.8, -1.8, 0x7e6757, 0.3); addVillager(5.8, 2.1, 0x5b6d82, 0.28); addVillager(-5.0, 4.9, 0x8a745d, 0.26); addVillager(-11.6, 2.0, 0x775f4d, 0.2);

    const loader = new GLTFLoader();
    const treeTemplate = await new Promise((resolve, reject) => loader.load('/assets/tree.glb', g => resolve(g.scene), undefined, reject));
    const box = new THREE.Box3().setFromObject(treeTemplate);
    const center = box.getCenter(new THREE.Vector3());
    const minY = box.min.y;
    const forestGroup = new THREE.Group(); world.add(forestGroup);
    const placements = [[-16,-11,1.3],[-12,-12,1.05],[-8,-10,0.9],[14,-10,1.22],[15,-6,1.0],[10,9,1.18],[-14,9,1.14],[-10,11,0.98],[8,11,1.05],[-15,0,0.96],[14,0,0.92],[-12,5,0.88],[11,5,0.86]];
    for (const [x,z,s] of placements) {
      const inst = treeTemplate.clone(true); inst.scale.setScalar(s); inst.rotation.y = Math.random() * Math.PI * 2; inst.position.set(x - center.x * s, yAt(x,z) - minY * s, z - center.z * s); inst.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; }}); forestGroup.add(inst); registerWindTarget(inst);
    }

    const previewGroup = new THREE.Group(); scene.add(previewGroup);
    function makePreview(type) {
      previewGroup.clear();
      let mesh;
      if (type === 'house') mesh = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.6, 2.3), previewMatGreen.clone());
      else if (type === 'barn') mesh = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.0, 2.7), previewMatGreen.clone());
      else if (type === 'stockpile') mesh = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.3, 1.5), previewMatGreen.clone());
      else return null;
      mesh.castShadow = false; mesh.receiveShadow = false; previewGroup.add(mesh); return mesh;
    }
    function buildCost(type) {
      if (type === 'house') return { wood: 20, stone: 8 };
      if (type === 'barn') return { wood: 30, stone: 12 };
      if (type === 'stockpile') return { wood: 12, stone: 4 };
      return { wood: 0, stone: 0 };
    }
    function canAfford(type) {
      const c = buildCost(type);
      return resources.wood >= c.wood && resources.stone >= c.stone;
    }
    function spend(type) {
      const c = buildCost(type);
      resources.wood -= c.wood; resources.stone -= c.stone; updateResources();
    }
    function buildingRadius(type) {
      if (type === 'house') return 1.8;
      if (type === 'barn') return 2.4;
      if (type === 'stockpile') return 1.6;
      return 1.5;
    }
    function isValidPlacement(type, x, z) {
      const r = buildingRadius(type);
      const lotD = Math.abs(x) + Math.abs(z);
      if (lotD > lotFadeStart - 1.0) return false;
      for (const b of placedBuildings) {
        if (Math.hypot(x - b.x, z - b.z) < r + b.r) return false;
      }
      return true;
    }
    function placeBuilding(type, x, z) {
      if (type === 'house') addHouse(x, z, 1, 0xf6f1e7);
      else if (type === 'barn') addBarn(x, z, 1);
      else if (type === 'stockpile') addStockpile(x, z, 2.2, 1.5);
    }
    function setBuildMode(type) {
      buildMode = type === 'cancel' ? null : type;
      [...buildBar.querySelectorAll('button')].forEach(btn => btn.classList.toggle('active', btn.dataset.build === buildMode));
      preview = buildMode ? makePreview(buildMode) : null;
      status.textContent = buildMode ? `build mode: ${buildMode}` : 'free camera';
    }
    buildBar.addEventListener('click', (e) => {
      const btn = e.target.closest('button'); if (!btn) return; setBuildMode(btn.dataset.build);
    });

    function worldPointFromClient(clientX, clientY) {
      pointer.x = (clientX / window.innerWidth) * 2 - 1;
      pointer.y = -(clientY / window.innerHeight) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const p = new THREE.Vector3();
      raycaster.ray.intersectPlane(groundPlane, p);
      p.y = yAt(p.x, p.z);
      return p;
    }

    renderer.domElement.addEventListener('pointermove', (e) => {
      if (!preview || dragging) return;
      const p = worldPointFromClient(e.clientX, e.clientY);
      preview.position.set(p.x, p.y + (buildMode === 'stockpile' ? 0.15 : buildMode === 'barn' ? 1.0 : 0.8), p.z);
      previewValid = isValidPlacement(buildMode, p.x, p.z) && canAfford(buildMode);
      preview.material = previewValid ? previewMatGreen : previewMatRed;
    });

    renderer.domElement.addEventListener('click', (e) => {
      if (!buildMode || dragging) return;
      const p = worldPointFromClient(e.clientX, e.clientY);
      if (!isValidPlacement(buildMode, p.x, p.z) || !canAfford(buildMode)) return;
      spend(buildMode); placeBuilding(buildMode, p.x, p.z); setBuildMode(buildMode);
    });

    const diamondShape = new THREE.Shape(); diamondShape.moveTo(0, lotRadius); diamondShape.lineTo(lotRadius, 0); diamondShape.lineTo(0, -lotRadius); diamondShape.lineTo(-lotRadius, 0); diamondShape.closePath();
    const diamondHole = new THREE.Path(); diamondHole.moveTo(0, lotFadeStart); diamondHole.lineTo(lotFadeStart, 0); diamondHole.lineTo(0, -lotFadeStart); diamondHole.lineTo(-lotFadeStart, 0); diamondHole.closePath(); diamondShape.holes.push(diamondHole);
    const lotRing = new THREE.Mesh(new THREE.ShapeGeometry(diamondShape), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, side: THREE.DoubleSide })); lotRing.rotation.x=-Math.PI/2; lotRing.position.y=0.18; lotRing.rotation.z=Math.PI/4; scene.add(lotRing);
    const activeLotTint = new THREE.Mesh(new THREE.PlaneGeometry(lotFadeStart*1.7, lotFadeStart*1.7), new THREE.MeshBasicMaterial({ color: 0xf4f0e2, transparent: true, opacity: 0.12, blending: THREE.MultiplyBlending, depthWrite:false })); activeLotTint.rotation.x=-Math.PI/2; activeLotTint.rotation.z=Math.PI/4; activeLotTint.position.y=0.16; scene.add(activeLotTint);

    status.textContent = 'prototype loaded · placement ready';

    window.addEventListener('resize', () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); });

    const clock = new THREE.Clock();
    function animate() {
      requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const edge = 28, edgeSpeed = 0.09;
      if (!dragging && !buildMode) {
        if (mouseX < edge) controls.target.x -= edgeSpeed;
        if (mouseX > window.innerWidth - edge) controls.target.x += edgeSpeed;
        if (mouseY < edge) controls.target.z -= edgeSpeed;
        if (mouseY > window.innerHeight - edge) controls.target.z += edgeSpeed;
      }
      const len = Math.hypot(controls.target.x, controls.target.z);
      if (len > 18) { controls.target.x = controls.target.x / len * 18; controls.target.z = controls.target.z / len * 18; }

      villagers.forEach((v, idx) => {
        const px = v.baseX + Math.sin(t * (0.55 + idx * 0.08) + v.phase) * v.radius;
        const pz = v.baseZ + Math.cos(t * (0.42 + idx * 0.06) + v.phase) * (v.radius * 0.65);
        const py = yAt(px, pz);
        v.body.position.set(px, py + 0.82, pz);
        v.head.position.set(px, py + 1.4 + Math.sin(t * 2.1 + v.phase) * 0.025, pz);
      });
      animatedWater.forEach((w, i) => { w.position.y = 0.12 + Math.sin(t * 1.2 + i) * 0.01; });
      for (const item of windTargets) {
        const a = item.phase, s = item.strength;
        const sway1 = Math.sin(t * 1.0 + a) * 0.02 * s;
        const sway2 = Math.sin(t * 1.8 + a * 1.6) * 0.008 * s;
        item.obj.rotation.z = item.baseRotZ + sway1 + sway2;
        item.obj.rotation.x = item.baseRotX + Math.cos(t * 1.2 + a * 0.6) * 0.008 * s;
        if (item.isLeaves) item.obj.position.y = item.basePosY + Math.sin(t * 1.8 + a * 2.1) * 0.008;
      }
      for (const item of focusTargets) {
        const p = item.mesh.getWorldPosition(new THREE.Vector3());
        const diamondD = Math.abs(p.x) + Math.abs(p.z);
        let colorScale = item.baseColorScale;
        if (diamondD > lotFadeStart) {
          const k = Math.min(1, (diamondD - lotFadeStart) / (lotRadius - lotFadeStart));
          colorScale = THREE.MathUtils.lerp(item.baseColorScale, item.baseColorScale * 0.72, k);
        }
        if (diamondD > lotRadius) colorScale = item.baseColorScale * 0.62;
        item.mats.forEach((mat, idx) => { const base = item.baseColors[idx]; if (base && mat.color) mat.color.copy(base).multiplyScalar(colorScale); });
      }
      controls.update();
      renderer.render(scene, camera);
    }
    animate();
  } catch (err) { showErr(err); }
})();
