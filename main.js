//
// main.js

//////////////////////////////
// GLOBALS
//////////////////////////////
let scene, camera, renderer;
let earthGroup, earthMesh;

// Arrays for LEO, MEO, GEO
let leoSats = [];
let meoSats = [];
let geoSats = [];

// Sliders
let leoCount = 300;
let meoCount = 200;
let geoCount = 10;
let satScale = 1;

// Earth daily spin
const EARTH_DAY_FRAMES = 600;
const EARTH_SPIN_SPEED = (2 * Math.PI) / EARTH_DAY_FRAMES;
const EARTH_TILT = THREE.MathUtils.degToRad(23.5);

// We'll move Earth group with keyboard
let earthPos = { x: 0, y: 0, z: 0 };
let earthRot = { x: 0, y: 0, z: 0 };

// Manual mouse rotation
let isDragging = false;
let lastMouseX = 0, lastMouseY = 0;
let manualRotX = 0, manualRotY = 0;

// Camera
let cameraZ = 15;

//////////////////////////////
// INIT & ANIMATE
//////////////////////////////
init();
animate();

function init() {
  // 1) Scene
  scene = new THREE.Scene();

  // 2) Camera
  const fov = 45;
  const aspect = window.innerWidth / window.innerHeight;
  const near = 0.1;
  const far = 100;
  camera = new THREE.PerspectiveCamera(fov, aspect, near, far);
  camera.position.set(0, 0, cameraZ);

  // 3) Renderer
  const canvas = document.getElementById('myCanvas');
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);

  // 4) Background
  const texLoader = new THREE.TextureLoader();
  const bgTex = texLoader.load('textures/background.jpg');
  scene.background = bgTex;

  // 5) Lights
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.3);
  scene.add(ambientLight);
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
  dirLight.position.set(5, 5, 5);
  scene.add(dirLight);

  // 6) Earth group
  earthGroup = new THREE.Group();
  scene.add(earthGroup);

  // 7) Earth mesh
  const earthGeo = new THREE.SphereGeometry(1, 40, 40);
  const earthTex = texLoader.load('textures/earth.jpg');
  const earthMat = new THREE.MeshPhongMaterial({ map: earthTex, shininess: 10 });
  earthMesh = new THREE.Mesh(earthGeo, earthMat);
  earthGroup.add(earthMesh);

  // tilt Earth ~23.5°
  earthMesh.rotation.x = EARTH_TILT;

  // 8) Create satellites
  createLEOSats(leoCount);
  createMEOSats(meoCount);
  createGEOSats(geoCount);

  // 9) Keyboard
  window.addEventListener('keydown', handleKeyDown);

  // 10) Sliders
  setupSliders();

  // 11) Mouse
  canvas.addEventListener('mousedown', onMouseDown, false);
  canvas.addEventListener('mousemove', onMouseMove, false);
  canvas.addEventListener('mouseup', onMouseUp, false);
  canvas.addEventListener('wheel', onMouseWheel, { passive: false });

  // 12) Resize
  window.addEventListener('resize', onWindowResize, false);
}

function animate() {
  requestAnimationFrame(animate);

  // Earth daily spin
  earthMesh.rotation.y += EARTH_SPIN_SPEED;

  // Update LEO, MEO
  updateSats(leoSats);
  updateSats(meoSats);

  // Update GEO (equatorial, 24-hour)
  updateGeoSats(geoSats);

  // Manual Earth group rotation
  earthGroup.rotation.x = manualRotX;
  earthGroup.rotation.y = manualRotY;

  // Camera
  camera.position.set(0, 0, cameraZ);

  renderer.render(scene, camera);
}

//////////////////////////////
// CREATE LEO / MEO / GEO
//////////////////////////////

function createLEOSats(count) {
  // LEO orbit radius ~ [1.03..1.31]
  // random speeds for demonstration
  for (let i = 0; i < count; i++) {
    let orbitRadius = randomRange(1.03, 1.31);
    let orbitSpeed = randomRange(0.002, 0.05); // random
    let inc = randomRange(0, Math.PI);
    let ascNode = randomRange(0, 2 * Math.PI);
    let angle = randomRange(0, 2 * Math.PI);

    let satMesh = makeSatMesh(0x00ff00); // green
    earthGroup.add(satMesh);

    leoSats.push({
      mesh: satMesh,
      orbitRadius,
      orbitSpeed,
      inclination: inc,
      ascNode,
      angle
    });
  }
}

function createMEOSats(count) {
  // MEO orbit radius ~ [1.31..6.62]
  for (let i = 0; i < count; i++) {
    let orbitRadius = randomRange(1.31, 6.62);
    let orbitSpeed = randomRange(0.001, 0.02); 
    let inc = randomRange(0, Math.PI);
    let ascNode = randomRange(0, 2 * Math.PI);
    let angle = randomRange(0, 2 * Math.PI);

    let satMesh = makeSatMesh(0xff9900); // orange
    earthGroup.add(satMesh);

    meoSats.push({
      mesh: satMesh,
      orbitRadius,
      orbitSpeed,
      inclination: inc,
      ascNode,
      angle
    });
  }
}

function createGEOSats(count) {
  // GEO => ~6.6, equatorial => inclination=0, 1-day orbit => 2π/600
  for (let i = 0; i < count; i++) {
    let orbitRadius = randomRange(6.58, 6.62);
    let orbitSpeed  = (2 * Math.PI) / EARTH_DAY_FRAMES; 
    let inc = 0;
    let ascNode = randomRange(0, 2 * Math.PI);
    let angle = randomRange(0, 2 * Math.PI);

    let satMesh = makeSatMesh(0xffffff);
    earthGroup.add(satMesh);

    geoSats.push({
      mesh: satMesh,
      orbitRadius,
      orbitSpeed,
      inclination: inc,
      ascNode,
      angle
    });
  }
}

//////////////////////////////
// UPDATE
//////////////////////////////

function updateSats(satsArray) {
  satsArray.forEach(s => {
    s.angle += s.orbitSpeed;
    let xPrime = s.orbitRadius * Math.cos(s.angle);
    let zPrime = s.orbitRadius * Math.sin(s.angle);

    let pos = new THREE.Vector3(xPrime, 0, zPrime);
    pos.applyAxisAngle(new THREE.Vector3(1, 0, 0), s.inclination);
    pos.applyAxisAngle(new THREE.Vector3(0, 1, 0), s.ascNode);

    s.mesh.position.copy(pos);
  });
}

function updateGeoSats(satsArray) {
  satsArray.forEach(s => {
    s.angle += s.orbitSpeed;
    let xPrime = s.orbitRadius * Math.cos(s.angle);
    let zPrime = s.orbitRadius * Math.sin(s.angle);

    let pos = new THREE.Vector3(-xPrime, 0, zPrime);
    // no inclination => skip that
    pos.applyAxisAngle(new THREE.Vector3(0, 1, 0), s.ascNode);

    s.mesh.position.copy(pos);
  });
}

//////////////////////////////
// SLIDERS
//////////////////////////////

function setupSliders() {
  // LEO
  const leoSlider = document.getElementById('leoSlider');
  const leoLabel  = document.getElementById('leoCountLabel');
  leoLabel.textContent = leoCount;
  leoSlider.addEventListener('input', e => {
    const val = parseInt(e.target.value);
    leoLabel.textContent = val;
    resetLEO(val);
  });

  // MEO
  const meoSlider = document.getElementById('meoSlider');
  const meoLabel  = document.getElementById('meoCountLabel');
  meoLabel.textContent = meoCount;
  meoSlider.addEventListener('input', e => {
    const val = parseInt(e.target.value);
    meoLabel.textContent = val;
    resetMEO(val);
  });

  // GEO
  const geoSlider = document.getElementById('geoSlider');
  const geoLabel  = document.getElementById('geoCountLabel');
  geoLabel.textContent = geoCount;
  geoSlider.addEventListener('input', e => {
    const val = parseInt(e.target.value);
    geoLabel.textContent = val;
    resetGEO(val);
  });

  // Satellite Size
  const sizeSlider = document.getElementById('sizeSlider');
  const sizeLabel  = document.getElementById('sizeLabel');
  sizeLabel.textContent = satScale;
  sizeSlider.addEventListener('input', e => {
    let val = parseFloat(e.target.value);
    sizeLabel.textContent = val;
    updateSatScale(val);
  });
}

function resetLEO(newCount) {
  leoSats.forEach(s => earthGroup.remove(s.mesh));
  leoSats = [];
  createLEOSats(newCount);
}
function resetMEO(newCount) {
  meoSats.forEach(s => earthGroup.remove(s.mesh));
  meoSats = [];
  createMEOSats(newCount);
}
function resetGEO(newCount) {
  geoSats.forEach(s => earthGroup.remove(s.mesh));
  geoSats = [];
  createGEOSats(newCount);
}

// Satellite scale factor update
function updateSatScale(newVal) {
  satScale = newVal;
  // scale existing satellites
  leoSats.forEach(s => s.mesh.scale.set(satScale, satScale, satScale));
  meoSats.forEach(s => s.mesh.scale.set(satScale, satScale, satScale));
  geoSats.forEach(s => s.mesh.scale.set(satScale, satScale, satScale));
}

//////////////////////////////
// KEYBOARD
//////////////////////////////
function handleKeyDown(e) {
  switch (e.key) {
    case 'w': earthPos.y += 0.1; break;
    case 's': earthPos.y -= 0.1; break;
    case 'a': earthPos.x -= 0.1; break;
    case 'd': earthPos.x += 0.1; break;
    case 'q': earthPos.z += 0.1; break;
    case 'e': earthPos.z -= 0.1; break;
    case 'r': earthRot.z += 0.05; break;
    case 'f': earthRot.z -= 0.05; break;
    default: return;
  }
  earthGroup.position.set(earthPos.x, earthPos.y, earthPos.z);
  earthGroup.rotation.set(earthRot.x, earthRot.y, earthRot.z);
}

//////////////////////////////
// MOUSE
//////////////////////////////
function onMouseDown(e) {
  isDragging = true;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
}
function onMouseMove(e) {
  if (!isDragging) return;
  const dx = e.clientX - lastMouseX;
  const dy = e.clientY - lastMouseY;
  manualRotY += dx * 0.005;
  manualRotX += dy * 0.005;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
}
function onMouseUp(e) {
  isDragging = false;
}
function onMouseWheel(e) {
  e.preventDefault();
  cameraZ += e.deltaY * 0.01;
  if (cameraZ < 2) cameraZ = 2;
  if (cameraZ > 50) cameraZ = 50;
}

//////////////////////////////
// RESIZE
//////////////////////////////
function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

//////////////////////////////
// UTILITY
//////////////////////////////
function makeSatMesh(color) {
  // base sphere radius=0.02, scaled by satScale
  const geo = new THREE.SphereGeometry(0.02, 8, 8);
  const mat = new THREE.MeshBasicMaterial({ color });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.scale.set(satScale, satScale, satScale);
  return mesh;
}

function randomRange(min, max) {
  return Math.random() * (max - min) + min;
}
