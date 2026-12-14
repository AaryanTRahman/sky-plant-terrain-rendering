#ifdef GL_ES
precision mediump float;
#endif

const float PI = 3.14159265359;

varying vec3 pos;
varying vec3 viewDir;
varying vec3 vWorldPosition;

uniform vec3 sunDirection;
uniform float domeRadius;

const float g = 0.75;
const float planetRadius = 1000.0;
const float atmosphereRadius = 1500.0;

void main() {
    vec3 sunPos = sunDirection * domeRadius;
    vec3 viewDir = normalize(vWorldPosition - cameraPosition);

    vec3 gradient = mix(vec3(0.6, 0.6, 1.0), vec3(0.0, 0.0, 1.0), pos.y/domeRadius);
    vec3 sunDirectionDot = vec3(dot(sunDirection, viewDir));

    vec3 HG = 0.25*PI * (1.0-g*g) * 1.0/((1.0+g*g-2.0*g*sunDirectionDot) * sqrt((1.0+g*g-2.0*g*sunDirectionDot)));
    vec3 RL = 3.0/(16.0*PI) * (1.0 + sunDirectionDot*sunDirectionDot);

    vec3 RLCol = RL * vec3(2.162, 3.306, 5.165);

    vec3 PlanetCenter = vec3(0.0, -planetRadius, 0.0);
    vec3 L = cameraPosition - PlanetCenter;
    float atmosphereDistance = (
        -(dot(viewDir, L)) + sqrt((dot(viewDir, L))*(dot(viewDir, L)) - (dot(L, L) - atmosphereRadius*atmosphereRadius))
    );
    float groundDistance = (
        -(dot(viewDir, L)) - sqrt((dot(viewDir, L))*(dot(viewDir, L)) - (dot(L, L) - planetRadius*planetRadius))
    );
    float combinedDistance = min(atmosphereDistance, groundDistance);

    vec3 rayMarchStep = viewDir*(atmosphereDistance/4.0);
    float H = 90.0;
    float densityMarchAccumulate = 0.0;
    for(int i=1; i<=4; i++){
        densityMarchAccumulate += exp(-(length(rayMarchStep*float(i) + L) - planetRadius)/H) * length(rayMarchStep) * step(0.0, length(rayMarchStep*float(i) + L) - planetRadius);
    }

    gl_FragColor = vec4(
        (gradient * 0.0) + 
        (smoothstep(0.9995, 0.9999, sunDirectionDot) * 0.0) +
        (HG * 0.02 * 0.0) +
        (RLCol * 1.5 * 0.0) +
        vec3(groundDistance / 1000.0) * 0.0 +
        vec3(densityMarchAccumulate * 0.001) * 1.0,
        1.0
    );
}