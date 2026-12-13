import * as THREE from 'three';

const scene = new THREE.Scene();

// Renderer: owns the canvas
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// Camera: (fov in degrees, aspect ratio, near, far)
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 0, 2);

//sky shader
const skyShader = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 } },
  vertexShader: `
    varying vec2 vUv;          // handed to the fragment shader, interpolated per pixel

    void main() {
      vUv = uv;
      gl_Position = vec4(position, 1.0);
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



// A mesh = geometry + material, added to a scene
const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), skyShader);
scene.add(mesh);   // you need to create `scene` first: new THREE.Scene()

// Render loop

const timer = new THREE.Timer(); 

function animate() {
  requestAnimationFrame(animate);
  renderer.render(scene, camera);
  timer.update();
  skyShader.uniforms.uTime.value = timer.getElapsed(); 
}
animate();

// Resize
window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();   // easy to forget
});