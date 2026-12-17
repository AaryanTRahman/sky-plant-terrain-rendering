#ifdef GL_ES
precision highp float;
#endif

const float PI = 3.14159265359;

varying vec3 pos;
// varying vec3 viewDir;
varying vec3 vWorldPosition;

uniform mat4 uProjInv;
uniform mat4 uCamWorld;
uniform vec3 uCamPosition;
varying vec2 vNdc;

uniform sampler2D tScene;
uniform sampler2D tDepth;
varying vec2 vUv;

uniform vec3 sunDirection;

const float sunIntensity = 1.0;

const float planetRadius = 6360000.0;
const float atmosphereRadius = 6620000.0;

const vec3 BrScat = vec3(5.8e-6, 13.5e-6, 33.1e-6);
const vec3 BrExt = BrScat;
const vec3 BmScat = vec3(21.0e-6);
const vec3 BmExt = 1.1*BmScat;
const float Hr = 8000.0;
const float Hm = 1200.0;
const float g = 0.76;




//Density Maps
float getDensityR(float h){
    return exp(-h/Hr);
}
float getDensityM(float h){
    return exp(-h/Hm);
}
//Phase functions
float Pr(float m){
    return 3.0/(16.0*PI) * (1.0+m*m);
}
float Pm(float m, float g){
    return 1.0/(4.0*PI) * (1.0-g*g)/((1.0+g*g-2.0*g*m)*sqrt(1.0+g*g-2.0*g*m));
}

vec2 intersectSphere(vec3 ro, vec3 rd, float rad) {
    float b = dot(ro, rd);
    float c = dot(ro, ro) - rad * rad;
    float h = b * b - c;
    if (h < 0.0) return vec2(-1.0);
    h = sqrt(h);
    return vec2(-b - h, -b + h);
}

void main() {
    vec3 sceneColor = texture2D(tScene, vUv).rgb;
    float depth = texture2D(tDepth, vUv).r;
    
    // screen position -> camera space
    vec4 ndc = vec4(vec3(vUv, depth) * 2.0 - 1.0, 1.0);
    vec4 p = uProjInv * ndc;
    vec3 viewPoint = p.xyz / p.w;

    // camera space -> world direction
    vec3 viewDir = normalize((uCamWorld * vec4(viewPoint, 0.0)).xyz);

    // scene depth as a distance along the ray
    float sceneDist = length(viewPoint);
    bool hitsMesh = depth < 1.0;

    float sunDirectionDot = dot(sunDirection, viewDir);

    vec3 PlanetCenter = vec3(0.0, -planetRadius, 0.0);
    vec3 L = uCamPosition - PlanetCenter;

    vec2 atmoHitDistance = intersectSphere(L, viewDir, atmosphereRadius);
    bool hitsAtmo = atmoHitDistance.y < 0.0;

    vec2 groundHitDistance = intersectSphere(L, viewDir, planetRadius);
    float tStart = max(atmoHitDistance.x, 0.0);
    float tEnd = max(atmoHitDistance.y, 0.0);
    bool hitsGround = groundHitDistance.x > 0.0;
    
    if(hitsGround){
        tEnd = min(tEnd, groundHitDistance.x);
    }
    if(hitsMesh){
        tEnd = sceneDist;
    }

    const int viewSteps = 16;
    const int sunSteps = 8;

    float dt = (tEnd - tStart) / float(viewSteps);
    vec3 viewOpticalDepth = vec3(0.0);
    vec3 totalLight = vec3(0.0);
    vec3 transmittanceView = vec3(0.0);

    //Ray 1 loop
    for(int i=0; i<viewSteps; i++){
        float t = tStart + (float(i) + 0.5) * dt;
        vec3 currentPos1 = L + viewDir*t;
        float h = length(currentPos1) - planetRadius;

        float rhoR = getDensityR(h);
        float rhoM = getDensityM(h);

        viewOpticalDepth += (
            (BrExt*rhoR + BmExt*rhoM) * dt
        );
        transmittanceView = exp(-viewOpticalDepth);

        //Ray 2 math

        vec2 sunAtmoHitDistance = intersectSphere(currentPos1, sunDirection, atmosphereRadius);
        vec2 sunGroundHitDistance = intersectSphere(currentPos1, sunDirection, planetRadius);

        bool blockedByGround = (sunGroundHitDistance.x > 0.0);
        vec3 transmittanceSun = vec3(0.0);

        if(!blockedByGround && sunAtmoHitDistance.y > 0.0){
            float sunEnd = sunAtmoHitDistance.y;
            float dtSun = sunEnd / float(sunSteps);
            vec3 sunOpticalDepth = vec3(0.0);

            for(int j=0; j<sunSteps; j++){
                float tSun = (float(j) + 0.5) * dtSun;
                vec3 currentPos2 = currentPos1 + sunDirection * tSun;
                float hSun = length(currentPos2) - planetRadius;

                sunOpticalDepth += (
                    BrExt * getDensityR(hSun) + BmExt * getDensityM(hSun)
                ) * dtSun;
            }
            transmittanceSun += exp(-sunOpticalDepth);
        }

        vec3 scatteredRadiance = (
            BrScat*rhoR*Pr(sunDirectionDot) +
            BmScat*rhoM*Pm(sunDirectionDot, g)
        );

        totalLight += (
            transmittanceView * transmittanceSun * scatteredRadiance * sunIntensity * dt
        );

    }
    if(!hitsMesh && !hitsGround){
        totalLight += sunIntensity * transmittanceView * smoothstep(0.99995, 0.999999, sunDirectionDot);
    }
    

    // gl_FragColor = vec4(
    //     (smoothstep(0.9995, 0.9999, sunDirectionDot) * 0.0) +
    //     ((HG * 0.02 * 1.0) + (RLCol * 1.5 * 1.0)) * densityMarchAccumulate * 0.005,
    //     1.0
    // );
    // gl_FragColor = vec4(
    //     vec3(transmittance),
    //     1.0
    // );

    // Simple Reinhard tone mapping + gamma

    const float exposure = 12.5;

    vec3 color = vec3(1.0) - exp(-totalLight * exposure);
    color = pow(max(color, vec3(0.0)), vec3(1.0 / 2.2));

    gl_FragColor = vec4(
        sceneColor + color * 1.0,
        1.0
    );
    // gl_FragColor = vec4(vec3(depth), 1.0);
}