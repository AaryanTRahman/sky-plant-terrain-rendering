varying vec3 pos;
varying vec3 vWorldPosition;
varying vec2 vNdc;
varying vec2 vUv;

void main(){
    // pos = position;
    // vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    // vWorldPosition = vec3(worldPosition.xy, 1.0);
    // gl_Position = vec4(position.xy, 0.0, 1.0);

    vUv = uv;
    vNdc = position.xy;                          // -1..1 on a PlaneGeometry(2, 2)
    gl_Position = vec4(position.xy, 0.0, 1.0);
}