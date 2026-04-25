(function(){
  var status = document.getElementById('status');
  var err = document.getElementById('err');
  function setStatus(t){ if(status) status.textContent = t; }
  function showErr(m){ if(err){ err.style.display='block'; err.textContent = (m && m.stack) ? m.stack : String(m); } setStatus('error'); console.error(m); }
  window.addEventListener('error', function(ev){ showErr(ev.error || ev.message || ev); });
  window.addEventListener('unhandledrejection', function(ev){ showErr(ev.reason || ev); });
  setStatus('plain script running');
  if(!window.THREE){ throw new Error('THREE global missing'); }
  setStatus('three script loaded: true');
  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1a2125);
  setStatus('scene created');
  var camera = new THREE.PerspectiveCamera(55, window.innerWidth/window.innerHeight, 0.1, 100);
  camera.position.set(5,4,7);
  camera.lookAt(0,0,0);
  setStatus('camera created');
  var renderer = new THREE.WebGLRenderer({ antialias:true });
  setStatus('renderer created');
  renderer.setSize(window.innerWidth, window.innerHeight);
  document.body.appendChild(renderer.domElement);
  setStatus('canvas attached');
  var light = new THREE.HemisphereLight(0xffffff, 0x445544, 1.4); scene.add(light);
  var ground = new THREE.Mesh(new THREE.PlaneGeometry(10,10), new THREE.MeshBasicMaterial({color:0x4d6b44})); ground.rotation.x = -Math.PI/2; scene.add(ground);
  var box = new THREE.Mesh(new THREE.BoxGeometry(1,1,1), new THREE.MeshBasicMaterial({color:0xff0000})); box.position.y = 0.5; scene.add(box);
  setStatus('rendering');
  function animate(){ box.rotation.y += 0.01; renderer.render(scene,camera); requestAnimationFrame(animate); }
  animate();
  window.addEventListener('resize', function(){ camera.aspect = window.innerWidth/window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); });
})();
