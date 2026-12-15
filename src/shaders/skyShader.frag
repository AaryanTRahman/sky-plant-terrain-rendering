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
const float planetRadius = 100.0;
const float atmosphereRadius = 1000.0;
const float H = 100.0;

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
    atmosphereDistance = isnan(atmosphereDistance) ? 0.0: atmosphereDistance;
    float groundDistance = (
        -(dot(viewDir, L)) - sqrt((dot(viewDir, L))*(dot(viewDir, L)) - (dot(L, L) - planetRadius*planetRadius))
    );
    groundDistance = isnan(groundDistance) ? 0.0 : groundDistance;
    float groundMask = step(0.000001, groundDistance);
    float combinedDistance = mix(atmosphereDistance, groundDistance, groundMask);

    // Density Accumulation Only
    float rayMarchSteps1 = 10.0;
    vec3 rayMarchStep1 = viewDir*(combinedDistance/rayMarchSteps1);
    float densityMarchAccumulate = 0.0;
    for(int i=1; i<int(rayMarchSteps1); i++){
        densityMarchAccumulate += exp(-(length(rayMarchStep1*(float(i) - 0.5) + L) - planetRadius)/H) * length(rayMarchStep1);
    }

    

    gl_FragColor = vec4(
        (gradient * 0.0) + 
        (smoothstep(0.9995, 0.9999, sunDirectionDot) * 0.0) +
        ((HG * 0.02 * 1.0) + (RLCol * 1.5 * 1.0)) * densityMarchAccumulate * 0.005,
        1.0
    );
}