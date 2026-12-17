import * as THREE from 'three';

export interface AtmosphereParams {
  planetRadius: number;
  atmosphereRadius: number;
  sunDirection: THREE.Vector3;
  sunIntensity: number;
  BrScat: THREE.Vector3;
  BrExt: THREE.Vector3;
  BmScat: THREE.Vector3;
  BmExt: THREE.Vector3;
  Hr: number;
  Hm: number;
  g: number;
}

// Reusable scratch vectors to avoid allocating new Vector3s every frame
const _planetCenter = new THREE.Vector3();
const _relOrigin = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _posView = new THREE.Vector3();
const _posSun = new THREE.Vector3();
const _optDepth = new THREE.Vector3();
const _sunOptDepth = new THREE.Vector3();
const _transView = new THREE.Vector3();
const _transSun = new THREE.Vector3();
const _scattered = new THREE.Vector3();
const _stepContrib = new THREE.Vector3();

function getDensityR(h: number, Hr: number): number {
  return Math.exp(-h / Hr);
}

function getDensityM(h: number, Hm: number): number {
  return Math.exp(-h / Hm);
}

// Rayleigh phase function
function phaseR(mu: number): number {
  return (3.0 / (16.0 * Math.PI)) * (1.0 + mu * mu);
}

// Cornette-Shanks / Henyey-Greenstein Mie phase function
function phaseM(mu: number, g: number): number {
  const g2 = g * g;
  const denom = 1.0 + g2 - 2.0 * g * mu;
  return (1.0 / (4.0 * Math.PI)) * ((1.0 - g2) / (denom * Math.sqrt(denom)));
}

/**
 * Ray-sphere intersection from origin `ro` along normalized `rd`.
 * Returns { x: tNear, y: tFar }, or { x: -1, y: -1 } on miss.
 */
function intersectSphere(
  ro: THREE.Vector3,
  rd: THREE.Vector3,
  radius: number,
  out = new THREE.Vector2()
): THREE.Vector2 {
  const b = ro.dot(rd);
  const c = ro.lengthSq() - radius * radius;
  const h = b * b - c;

  if (h < 0.0) {
    return out.set(-1.0, -1.0);
  }

  const sqrtH = Math.sqrt(h);
  return out.set(-b - sqrtH, -b + sqrtH);
}

/**
 * Computes atmospheric transmittance T(origin -> along direction through atmosphere)
 * using midpoint raymarching over `steps` samples.
 */
export function transmittance(
  origin: THREE.Vector3,
  direction: THREE.Vector3,
  steps: number,
  params: AtmosphereParams,
  target = new THREE.Vector3()
): THREE.Vector3 {
  _planetCenter.set(0, -params.planetRadius, 0);
  _relOrigin.copy(origin).sub(_planetCenter);
  _rayDir.copy(direction).normalize();

  const atmoHit = intersectSphere(_relOrigin, _rayDir, params.atmosphereRadius);
  const groundHit = intersectSphere(_relOrigin, _rayDir, params.planetRadius);

  // Blocked by planet surface if there's a positive intersection
  if (groundHit.x > 0.0 || atmoHit.y <= 0.0) {
    return target.set(0, 0, 0);
  }

  const tStart = Math.max(atmoHit.x, 0.0);
  const tEnd = atmoHit.y;
  const dt = (tEnd - tStart) / steps;

  _optDepth.set(0, 0, 0);

  for (let i = 0; i < steps; i++) {
    const t = tStart + (i + 0.5) * dt;
    // _posView = _relOrigin + _rayDir * t
    _posView.copy(_relOrigin).addScaledVector(_rayDir, t);
    const h = _posView.length() - params.planetRadius;

    const rhoR = getDensityR(h, params.Hr);
    const rhoM = getDensityM(h, params.Hm);

    // opticalDepth += (BrExt * rhoR + BmExt * rhoM) * dt
    const extR = rhoR * dt;
    const extM = rhoM * dt;

    _optDepth.x += params.BrExt.x * extR + params.BmExt.x * extM;
    _optDepth.y += params.BrExt.y * extR + params.BmExt.y * extM;
    _optDepth.z += params.BrExt.z * extR + params.BmExt.z * extM;
  }

  return target.set(
    Math.exp(-_optDepth.x),
    Math.exp(-_optDepth.y),
    Math.exp(-_optDepth.z)
  );
}

/**
 * Computes single-scattered sky radiance along `direction` from `origin`.
 */
export function skyRadiance(
  origin: THREE.Vector3,
  direction: THREE.Vector3,
  stepsView: number,
  stepsSun: number,
  params: AtmosphereParams,
  target = new THREE.Vector3()
): THREE.Vector3 {
  _planetCenter.set(0, -params.planetRadius, 0);
  _relOrigin.copy(origin).sub(_planetCenter);
  _rayDir.copy(direction).normalize();

  const atmoHit = intersectSphere(_relOrigin, _rayDir, params.atmosphereRadius);
  if (atmoHit.y <= 0.0) {
    return target.set(0, 0, 0);
  }

  const groundHit = intersectSphere(_relOrigin, _rayDir, params.planetRadius);
  const tStart = Math.max(atmoHit.x, 0.0);
  let tEnd = atmoHit.y;

  if (groundHit.x > 0.0) {
    tEnd = Math.min(tEnd, groundHit.x);
  }

  if (tEnd <= tStart) {
    return target.set(0, 0, 0);
  }

  const dt = (tEnd - tStart) / stepsView;
  const mu = params.sunDirection.dot(_rayDir);
  const pR = phaseR(mu);
  const pM = phaseM(mu, params.g);

  _optDepth.set(0, 0, 0);
  target.set(0, 0, 0);

  for (let i = 0; i < stepsView; i++) {
    const t = tStart + (i + 0.5) * dt;
    _posView.copy(_relOrigin).addScaledVector(_rayDir, t);
    const h = _posView.length() - params.planetRadius;

    const rhoR = getDensityR(h, params.Hr);
    const rhoM = getDensityM(h, params.Hm);

    const extR = rhoR * dt;
    const extM = rhoM * dt;

    _optDepth.x += params.BrExt.x * extR + params.BmExt.x * extM;
    _optDepth.y += params.BrExt.y * extR + params.BmExt.y * extM;
    _optDepth.z += params.BrExt.z * extR + params.BmExt.z * extM;

    _transView.set(
      Math.exp(-_optDepth.x),
      Math.exp(-_optDepth.y),
      Math.exp(-_optDepth.z)
    );

    // Secondary ray toward the sun
    const sunAtmoHit = intersectSphere(
      _posView,
      params.sunDirection,
      params.atmosphereRadius
    );
    const sunGroundHit = intersectSphere(
      _posView,
      params.sunDirection,
      params.planetRadius
    );

    const blockedByGround = sunGroundHit.x > 0.0;
    _transSun.set(0, 0, 0);

    if (!blockedByGround && sunAtmoHit.y > 0.0) {
      const sunEnd = sunAtmoHit.y;
      const dtSun = sunEnd / stepsSun;
      _sunOptDepth.set(0, 0, 0);

      for (let j = 0; j < stepsSun; j++) {
        const tSun = (j + 0.5) * dtSun;
        _posSun.copy(_posView).addScaledVector(params.sunDirection, tSun);
        const hSun = _posSun.length() - params.planetRadius;

        const sRhoR = getDensityR(hSun, params.Hr);
        const sRhoM = getDensityM(hSun, params.Hm);
        const sExtR = sRhoR * dtSun;
        const sExtM = sRhoM * dtSun;

        _sunOptDepth.x += params.BrExt.x * sExtR + params.BmExt.x * sExtM;
        _sunOptDepth.y += params.BrExt.y * sExtR + params.BmExt.y * sExtM;
        _sunOptDepth.z += params.BrExt.z * sExtR + params.BmExt.z * sExtM;
      }

      _transSun.set(
        Math.exp(-_sunOptDepth.x),
        Math.exp(-_sunOptDepth.y),
        Math.exp(-_sunOptDepth.z)
      );
    }

    // Scattered radiance at sample point
    _scattered.set(
      params.BrScat.x * rhoR * pR + params.BmScat.x * rhoM * pM,
      params.BrScat.y * rhoR * pR + params.BmScat.y * rhoM * pM,
      params.BrScat.z * rhoR * pR + params.BmScat.z * rhoM * pM
    );

    // totalLight += transmittanceView * transmittanceSun * scatteredRadiance * sunIntensity * dt
    const scale = params.sunIntensity * dt;
    _stepContrib
      .copy(_scattered)
      .multiply(_transView)
      .multiply(_transSun)
      .multiplyScalar(scale);

    target.add(_stepContrib);
  }

  return target;
}