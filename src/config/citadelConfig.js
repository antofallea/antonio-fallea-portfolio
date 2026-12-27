// Central runtime-tunable parameters for ROOT_CITADEL v6 Ultra-Clear + 7 Interactive Realms
// Exposed on window.CITADEL_CONFIG for instant real-time tuning.

const reducedMotionQuery =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false, addEventListener: null };

export const QUALITY_PRESETS = {
  ultra: {
    id: 'ultra',
    label: 'ULTRA',
    maxDpr: 2.0,
    shadows: true,
    shadowMapSize: 2048,
    postProcessing: true,
    msaaSamples: 4,
    planarReflections: true,
    reflectorResolution: 512,
    rainCount: 2800,
    sprayCount: 300,
    moteCount: 160,
    skyTrafficCount: 10,
    envIntensity: 0.66,
    exposure: 1.02,
    bloomStrength: 0.28,
    bloomRadius: 0.38,
    bloomThreshold: 1.35,
    clearcoat: true,
    volumetricCones: true,
    skyHolograms: true,
  },
  high: {
    id: 'high',
    label: 'HIGH',
    maxDpr: 1.5,
    shadows: true,
    shadowMapSize: 1024,
    postProcessing: true,
    msaaSamples: 2,
    planarReflections: true,
    reflectorResolution: 256,
    rainCount: 1600,
    sprayCount: 160,
    moteCount: 90,
    skyTrafficCount: 7,
    envIntensity: 0.58,
    exposure: 1.01,
    bloomStrength: 0.24,
    bloomRadius: 0.36,
    bloomThreshold: 1.36,
    clearcoat: true,
    volumetricCones: true,
    skyHolograms: true,
  },
  eco: {
    id: 'eco',
    label: 'ECO',
    maxDpr: 1.2,
    shadows: false,
    shadowMapSize: 512,
    postProcessing: false,
    msaaSamples: 0,
    planarReflections: false,
    reflectorResolution: 128,
    rainCount: 750,
    sprayCount: 0,
    moteCount: 0,
    skyTrafficCount: 4,
    envIntensity: 0.52,
    exposure: 0.98,
    bloomStrength: 0.0,
    bloomRadius: 0.38,
    bloomThreshold: 1.4,
    clearcoat: false,
    volumetricCones: false,
    skyHolograms: false,
  },
};

export const CITADEL_CONFIG = {
  // Lighting & Ultra-Clear Color Pipeline
  exposure: 1.02,
  toneMappingExposure: 1.02,
  envIntensity: 0.66,
  rimLightIntensity: 0.95,
  fogColor: '#03070d',
  fogDensity: 0.0036,
  heightFogOpacity: 0.05,

  // Surgical Selective HDR Bloom
  bloomStrength: 0.28,
  bloomRadius: 0.38,
  bloomThreshold: 1.35,

  // Optical Post-FX (crystal clear at rest; CA only activates during Sprint / Warp / Portal)
  filmGrain: 0.006,
  vignetteStrength: 0.24,
  chromaticAberration: 0.0,

  // Rain & Mirror-Wet Surfaces
  rainIntensity: 0.92,
  puddleIntensity: 0.96,
  puddleReflectivity: 0.96,
  rippleStrength: 0.92,

  // Camera & Cinematic Transitions (seconds)
  baseFov: 50,
  sprintFov: 62,
  warpPeakFov: 78,
  portalPeakFov: 82,
  introSwoopDuration: 1.3,
  warpDuration: 1.05,
  portalDuration: 1.1,
  inspectTransitionDuration: 0.72,
  visionWaveDuration: 0.85,
  sonarWaveDuration: 2.1,

  // Dedicated 3D Worlds (Realms) Director Settings
  defaultRealmPace: 1.0, // 0.5 | 1 | 1.5 | 2 | 'step'
  realmChapterDuration: 9.0, // base seconds per chapter at 1x

  // Accessibility
  reducedMotion: Boolean(reducedMotionQuery.matches),

  // Live reactive config pub/sub
  _listeners: new Set(),
  onChange(fn) {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  },
  set(key, value) {
    if (!(key in this)) return;
    this[key] = value;
    // Keep friendly aliases synced
    if (key === 'exposure') this.toneMappingExposure = value;
    if (key === 'toneMappingExposure') this.exposure = value;
    if (key === 'puddleIntensity') this.puddleReflectivity = value;
    if (key === 'puddleReflectivity') this.puddleIntensity = value;

    for (const fn of this._listeners) {
      try {
        fn(key, value, this);
      } catch {
        // ignore listener errors
      }
    }
  },
  apply(patch = {}) {
    for (const [k, v] of Object.entries(patch)) {
      this.set(k, v);
    }
  },
};

if (reducedMotionQuery.addEventListener) {
  reducedMotionQuery.addEventListener('change', (e) => {
    CITADEL_CONFIG.set('reducedMotion', Boolean(e.matches));
  });
}

if (typeof window !== 'undefined') {
  window.CITADEL_CONFIG = CITADEL_CONFIG;
  window.CITADEL_PRESETS = QUALITY_PRESETS;
}
