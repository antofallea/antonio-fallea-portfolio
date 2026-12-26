// Central runtime-tunable parameters for ROOT_CITADEL v5 Next-Gen
// Exposed on window.CITADEL_CONFIG so visuals and timing can be tuned live.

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
    rainCount: 3200,
    sprayCount: 340,
    moteCount: 220,
    skyTrafficCount: 10,
    envIntensity: 0.58,
    exposure: 0.96,
    bloomStrength: 0.36,
    bloomRadius: 0.48,
    bloomThreshold: 1.28,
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
    rainCount: 1800,
    sprayCount: 180,
    moteCount: 120,
    skyTrafficCount: 7,
    envIntensity: 0.52,
    exposure: 0.96,
    bloomStrength: 0.38,
    bloomRadius: 0.48,
    bloomThreshold: 1.22,
    clearcoat: true,
    volumetricCones: true,
    skyHolograms: true,
  },
  eco: {
    id: 'eco',
    label: 'ECO',
    maxDpr: 1.15,
    shadows: false,
    shadowMapSize: 512,
    postProcessing: false,
    msaaSamples: 0,
    planarReflections: false,
    reflectorResolution: 128,
    rainCount: 850,
    sprayCount: 0,
    moteCount: 0,
    skyTrafficCount: 4,
    envIntensity: 0.42,
    exposure: 0.92,
    bloomStrength: 0.0,
    bloomRadius: 0.4,
    bloomThreshold: 1.35,
    clearcoat: false,
    volumetricCones: false,
    skyHolograms: false,
  },
};

export const CITADEL_CONFIG = {
  // Lighting & Color Pipeline
  toneMappingExposure: 0.96,
  envIntensity: 0.58,
  fogColor: '#04090e',
  fogDensity: 0.0086,
  heightFogOpacity: 0.24,

  // Selective HDR Bloom
  bloomStrength: 0.36,
  bloomRadius: 0.48,
  bloomThreshold: 1.28,

  // Film & Optics
  filmGrain: 0.018,
  vignetteStrength: 0.44,
  chromaticAberration: 0.0011,

  // Rain & Wet Surfaces
  rainIntensity: 1.0,
  puddleReflectivity: 0.9,
  rippleStrength: 1.0,

  // Camera & Cinematic Transitions (seconds)
  baseFov: 50,
  sprintFov: 62,
  warpPeakFov: 78,
  introSwoopDuration: 1.35,
  warpDuration: 1.05,
  inspectTransitionDuration: 0.78,
  visionWaveDuration: 0.85,
  sonarWaveDuration: 2.1,

  // Accessibility
  reducedMotion: Boolean(reducedMotionQuery.matches),

  // Live hooks populated by Engine / Environment / CityBuilder
  _listeners: new Set(),
  onChange(fn) {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  },
  set(key, value) {
    if (!(key in this)) return;
    this[key] = value;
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
