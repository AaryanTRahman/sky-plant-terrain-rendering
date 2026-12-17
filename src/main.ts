import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/Addons.js';
import GUI from 'lil-gui';

//sky shader
import skyVert from './shaders/skyShader.vert?raw';
import skyFrag from './shaders/skyShader.frag?raw';

//scenes
const scene = new THREE.Scene();
const quadScene = new THREE.Scene();

//GUI & VARIABLES
const gui = new GUI({title: 'Scene Controls', width: 280});
const sunParam = {elevation: 20.0, azimuth: 30.0};

const sunDirection = new THREE.Vector3();
const uCamPosition = new THREE.Vector3();
const domeRadius = 100.0;

function updateSunDirection() {
  const phi = THREE.MathUtils.degToRad(sunParam.elevation);
  const theta = THREE.MathUtils.degToRad(sunParam.azimuth);

  const cosPhi = Math.cos(phi);
  sunDirection
    .set(
      cosPhi * Math.sin(theta),
      Math.sin(phi),
      cosPhi * Math.cos(theta)
    )
    .normalize();
}

updateSunDirection(); // Set initial direction

gui.add(sunParam, 'elevation', -10.0, 90.0, 0.5).name('Elevation').onChange(updateSunDirection);
gui.add(sunParam, 'azimuth', 0.0, 360.0, 0.5).name('Azimuth').onChange(updateSunDirection);
//VARIABLES

sunDirection.normalize();

//renderer
const renderer = new THREE.WebGLRenderer();
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

const size = renderer.getDrawingBufferSize(new THREE.Vector2());
const rt = new THREE.WebGLRenderTarget(size.x, size.y, {
  type: THREE.HalfFloatType,
  depthTexture: new THREE.DepthTexture(size.x, size.y),
    samples: 4,
});

// Cameras
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(-20, 5, -20);

const quadCamera = new THREE.OrthographicCamera();
quadCamera.position.set(0, 1, 0);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

//sky shader
const skyShader = new THREE.ShaderMaterial({
  uniforms: {
    uProjInv:  { value: camera.projectionMatrixInverse },
    uCamWorld: { value: camera.matrixWorld }, 
    uCamPosition: { value: uCamPosition},

    sunDirection: { value: sunDirection },
    tScene: { value: rt.texture },
    tDepth: { value: rt.depthTexture },
  },
  vertexShader: skyVert,
  fragmentShader: skyFrag,
  side: THREE.DoubleSide,
  depthTest: false,
  depthWrite: false
});

//Meshes and lights
// const skyDome = new THREE.Mesh(new THREE.SphereGeometry(domeRadius, 32, 24), skyShader);
const skyQuad = new THREE.Mesh(new THREE.PlaneGeometry(2,2), skyShader);
skyQuad.frustumCulled = false;

const dirLight = new THREE.DirectionalLight(0xFDF5C4, 5);
dirLight.position.copy(sunDirection);
dirLight.castShadow = true;
const envLight = new THREE.AmbientLight(0x6767FF, 0.5);

const box = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshStandardMaterial);
box.castShadow = true;
box.receiveShadow = true;
const plane = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshStandardMaterial);
plane.castShadow = true;
plane.receiveShadow = true;

plane.rotation.x = -Math.PI / 2;
box.position.y = 1;

// scene.add(skyDome);
quadScene.add(skyQuad);
scene.add(dirLight);
scene.add(envLight);

scene.add(box);
scene.add(plane);

// Render loop

const timer = new THREE.Timer(); 

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  uCamPosition.copy(camera.position);
  dirLight.position.copy(sunDirection);
  
  renderer.setRenderTarget(rt);
  renderer.render(scene, camera);

  renderer.setRenderTarget(null);
  renderer.render(quadScene, quadCamera);
  
  timer.update();
}
animate();

// Resize
window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.getDrawingBufferSize(size);
  rt.setSize(size.x, size.y);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix(); 
});