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

const sunIntensity = 1.0;

const planetRadius = 6360000.0;
const atmosphereRadius = 6620000.0;

const BrScat = new THREE.Vector3(5.8e-6, 13.5e-6, 33.1e-6);
const BrExt = BrScat;
const BmScat = new THREE.Vector3().setScalar(21.0e-6);
const BmExt = BmScat.clone().multiplyScalar(1.1);
const Hr = 8000.0;
const Hm = 1200.0;
const g = 0.76;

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

    sunIntensity: { value: sunIntensity },
    planetRadius: { value: planetRadius },
    atmosphereRadius: { value: atmosphereRadius },
    BrScat: { value: BrScat },
    BrExt: { value: BrExt },
    BmScat: { value: BmScat },
    BmExt: { value: BmExt },
    Hr: { value: Hr },
    Hm: { value: Hm },
    G: { value: g },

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

import {
  transmittance,
  skyRadiance,
  type AtmosphereParams,
} from './atmoMaths';

const atmoParams: AtmosphereParams = {
  planetRadius,
  atmosphereRadius,
  sunDirection,
  sunIntensity,
  BrScat,
  BrExt,
  BmScat,
  BmExt,
  Hr,
  Hm,
  g,
};

const sunTransmittance = new THREE.Vector3();
const skyAmbientRadiance = new THREE.Vector3();
const secondaryAmbientRadiance = new THREE.Vector3();
const combinedAmbient = new THREE.Vector3();
const skySampleDir = new THREE.Vector3();
const altSampleDir = new THREE.Vector3();

// const skyDome = new THREE.Mesh(new THREE.SphereGeometry(domeRadius, 32, 24), skyShader);
const skyQuad = new THREE.Mesh(new THREE.PlaneGeometry(2,2), skyShader);
skyQuad.frustumCulled = false;

const dirLight = new THREE.DirectionalLight(0xFDF5C4, 5);
dirLight.position.copy(sunDirection);
dirLight.castShadow = true;
// const envLight = new THREE.AmbientLight(0x6767FF, 0.5);
const hemiLight = new THREE.HemisphereLight(0x6767ff, 0x333333, 1.0);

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
scene.add(hemiLight);

scene.add(box);
scene.add(plane);

// Render loop

const timer = new THREE.Timer(); 

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  uCamPosition.copy(camera.position);
  dirLight.position.copy(sunDirection);

  // 1st raymarch: direct sun transmittance
  transmittance(uCamPosition, sunDirection, 16, atmoParams, sunTransmittance);
  dirLight.color.setRGB(
    sunTransmittance.x,
    sunTransmittance.y,
    sunTransmittance.z
  );
  // Boost intensity slightly if you want stronger scene lighting at higher sun angles
  dirLight.intensity = 5.0 * sunIntensity;
  
  // 2nd raymarch: upper sky radiance -> hemiLight.color
  skySampleDir
    .set(sunDirection.x * 0.25, 0.7, sunDirection.z * 0.25)
    .normalize();
  skyRadiance(uCamPosition, skySampleDir, 16, 8, atmoParams, skyAmbientRadiance);

  // 3rd raymarch: lower/opposite sky or bounce sample -> hemiLight.groundColor
  altSampleDir
    .set(-sunDirection.x * 0.5, 0.2, -sunDirection.z * 0.5)
    .normalize();
  skyRadiance(
    uCamPosition,
    altSampleDir,
    12,
    6,
    atmoParams,
    secondaryAmbientRadiance
  );

  const ambientExposure = 50.0;

  // Sky color (upward-facing surfaces)
  hemiLight.color.setRGB(
    1.0 - Math.exp(-skyAmbientRadiance.x * ambientExposure),
    1.0 - Math.exp(-skyAmbientRadiance.y * ambientExposure),
    1.0 - Math.exp(-skyAmbientRadiance.z * ambientExposure)
  );

  // Ground/lower fill color (downward-facing surfaces)
  hemiLight.groundColor.setRGB(
    1.0 - Math.exp(-secondaryAmbientRadiance.x * ambientExposure),
    1.0 - Math.exp(-secondaryAmbientRadiance.y * ambientExposure),
    1.0 - Math.exp(-secondaryAmbientRadiance.z * ambientExposure)
  );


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