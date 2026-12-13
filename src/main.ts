import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/Addons.js';

const scene = new THREE.Scene();

// Renderer: owns the canvas
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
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

    void main() {
      vec3 gradient = mix(vec3(0.6, 0.6, 1.0), vec3(0.0, 0.0, 1.0), pos.y/100.0);
      gl_FragColor = vec4(gradient, 1.0);
    }
  `,
  side: THREE.DoubleSide
});


// A mesh = geometry + material, added to a scene
const gradientPlane = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), gradientShader);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 24), skyShader);
// scene.add(gradientPlane); 
scene.add(skyDome);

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