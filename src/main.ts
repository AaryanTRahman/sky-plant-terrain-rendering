import * as THREE from 'three';

const scene = new THREE.Scene();

// Renderer: owns the canvas
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// Camera: (fov in degrees, aspect ratio, near, far)
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 1, 5);

//sky shader
const skyShader = new THREE.ShaderMaterial({
  vertexShader: `
    varying vec2 vUv;          // handed to the fragment shader, interpolated per pixel

    void main() {
        vUv = uv;
        gl_Position = /* a vec4 you build */;
    }
  `,
  fragmentShader: `
    void main(){
      
    }
  `,   // a string
  depthTest: false,
  depthWrite: false,
});



// A mesh = geometry + material, added to a scene
const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), skyShader);
scene.add(mesh);   // you need to create `scene` first: new THREE.Scene()

// Render loop
function animate() {
  requestAnimationFrame(animate);
  renderer.render(scene, camera);
}
animate();

// Resize
window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();   // easy to forget
});