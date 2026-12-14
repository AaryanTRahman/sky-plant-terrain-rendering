#ifdef GL_ES
precision mediump float;
#endif

varying vec3 pos;
varying vec3 viewDir;
varying vec3 vWorldPosition;

uniform vec3 sunDirection;
uniform float domeRadius;

uniform float g;

void main() {
    vec3 sunPos = sunDirection * domeRadius;
    vec3 viewDir = normalize(vWorldPosition - cameraPosition);

    vec3 gradient = mix(vec3(0.6, 0.6, 1.0), vec3(0.0, 0.0, 1.0), pos.y/domeRadius);
    vec3 sunDirectionDot = vec3(dot(sunDirection, viewDir));

    // vec3 hg = 

    gl_FragColor = vec4(gradient + smoothstep(0.999, 0.9995, sunDirectionDot), 1.0);
}