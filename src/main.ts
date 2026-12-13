import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/Addons.js';

const scene = new THREE.Scene();

//VARIABLES
const sunDirection = new THREE.Vector3(-1.0, 0.5, -1.0);
sunDirection.normalize();

const domeRadius = 600.0;


// Renderer: owns the canvas
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

// Camera: (fov in degrees, aspect ratio, near, far)
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 1, 5);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

//sky shader
const gradientShader = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 } },
  vertexShader: `
    varying vec2 vUv;          // handed to the fragment shader, interpolated per pixel

    void main() {
      vUv = uv;
      gl_Position = vec4(position, 1.0); //cover whole screen
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    #ifdef GL_ES
    precision mediump float;
    #endif

    varying vec2 vUv;
    uniform float uTime;

    void main() {
        vec3 skyCol = mix(vec3(1.0, 0.5, 0.0), vec3(0.5, 0.0, 1.0), vUv.y);
	      gl_FragColor = vec4(skyCol, 1.0);
    }
  `,   // a string
  depthTest: false,
  depthWrite: false,
});
const skyShader = new THREE.ShaderMaterial({
  uniforms: {
    sunDirection: { value: sunDirection },
    domeRadius: { value: domeRadius}
  },
  vertexShader: `
    varying vec3 pos;

    void main(){
      pos = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    #ifdef GL_ES
    precision mediump float;
    #endif

    varying vec3 pos;
    uniform vec3 sunDirection;
    uniform float domeRadius;

    void main() {
      vec3 sunDirection = sunDirection * domeRadius;
      vec3 gradient = mix(vec3(0.6, 0.6, 1.0), vec3(0.0, 0.0, 1.0), pos.y/domeRadius);
      vec3 sunPointGradient = vec3(distance(sunDirection, pos)) * 20.0/domeRadius; 


      gl_FragColor = vec4(gradient + max(1.0 - sunPointGradient, 0.0), 1.0);
      // gl_FragColor = vec4(1.0 - sunPointGradient, 1.0);
    }
  `,
  side: THREE.DoubleSide
});


// const gradientPlane = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), gradientShader);

const skyDome = new THREE.Mesh(new THREE.SphereGeometry(domeRadius, 32, 24), skyShader);

const dirLight = new THREE.DirectionalLight(0xFDF5C4, 5);
dirLight.position.copy(sunDirection);
dirLight.castShadow = true;
const envLight = new THREE.AmbientLight(0x6767FF, 0.3);

const box = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshStandardMaterial);
box.castShadow = true;
box.receiveShadow = true;
const plane = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshStandardMaterial);
plane.castShadow = true;
plane.receiveShadow = true;

plane.rotation.x = -Math.PI / 2;
box.position.y = 1;

// scene.add(gradientPlane); 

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
  renderer.render(scene, camera);
  timer.update();
  gradientShader.uniforms.uTime.value = timer.getElapsed(); 
}
animate();

// Resize
window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();   // easy to forget
});