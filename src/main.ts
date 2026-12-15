import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/Addons.js';

//sky shader
import skyVert from './shaders/skyShader.vert?raw';
import skyFrag from './shaders/skyShader.frag?raw';

const scene = new THREE.Scene();

//VARIABLES
const sunDirection = new THREE.Vector3(-1.0, 0.1, -1.0);
const domeRadius = 100.0;

sunDirection.normalize();

//renderer
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

// Camera: (fov in degrees, aspect ratio, near, far)
const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(10, 3, 20);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

//sky shader
const skyShader = new THREE.ShaderMaterial({
  uniforms: {
    sunDirection: { value: sunDirection },
    domeRadius: { value: domeRadius}
  },
  vertexShader: skyVert,
  fragmentShader: skyFrag,
  side: THREE.DoubleSide,
  depthTest: false,
  depthWrite: false
});

//Meshes and lights
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(domeRadius, 32, 24), skyShader);

const dirLight = new THREE.DirectionalLight(0xFDF5C4, 5);
dirLight.position.copy(sunDirection);
dirLight.castShadow = true;
const envLight = new THREE.AmbientLight(0x6767FF, 0.3);

const box = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshStandardMaterial);
box.castShadow = true;
box.receiveShadow = true;
const plane = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshStandardMaterial);
plane.castShadow = true;
plane.receiveShadow = true;

plane.rotation.x = -Math.PI / 2;
box.position.y = 1;

scene.add(skyDome);
scene.add(dirLight);
scene.add(envLight);

scene.add(box);
scene.add(plane);

// Render loop

const timer = new THREE.Timer(); 

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  skyDome.position.copy(camera.position);
  renderer.render(scene, camera);
  timer.update();
}
animate();

// Resize
window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix(); 
});