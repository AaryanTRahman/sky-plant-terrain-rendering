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
    }