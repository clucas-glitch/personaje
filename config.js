// Todas las constantes con nombre: rangos del mouse, suavizado, cámara y escena

export const CFG = {
  // Pantalla y rendimiento
  PIXEL_RATIO_MAX: 2,
  DT_MAX: 0.05,
  NARROW_SCREEN: 720,
  COMPOSITION_X: 0.14, // fracción del ancho que se desplaza la escena a la derecha (el texto vive a la izquierda)

  // Suavizado (lambda por segundo)
  SMOOTH_POINTER: 5,
  SMOOTH_HERO: 6,
  SMOOTH_PROGRESS: 3.7,
  SMOOTH_FIST: 7.5,
  SMOOTH_LOUPE: 13,
  SMOOTH_MARK: 2.4,
  PULSE_DECAY: 4.3,

  // Rangos mouse -> propiedad (el mouse va de -1 a 1)
  HEAD_YAW: 0.9,
  HEAD_PITCH: 0.6,
  ORBIT_YAW: 0.8,
  ORBIT_PITCH: 0.4,
  ORBIT_RADIUS: 5.5,
  ORBIT_LIFT: 3,
  PEEK_X: 1.8,
  PEEK_Y: 1.2,
  DRAG_X: 2.2,
  DRAG_Y: 1.8,
  LIGHT_X: 1,
  LIGHT_Y: 0.8,
  LIGHT_Z: 0.8,
  LIGHT_LIFT: 0.3,
  TITLE_SHIFT_PX: 14,

  // Cámara
  FOV: 50,
  CAM_HEIGHT: 0.3,
  CAM_DISTANCE: 5.5,
  LOOK_AHEAD_PEEK: 2,
  LOOK_AHEAD_DRAG: 1,

  // Avance por el pasillo de portales
  AUTO_SPEED: 0.6,
  WHEEL_SPEED: 0.004,
  KEY_STEP: 0.5,
  Z_MAX: 3,
  RESPAWN_Z: 1.5,

  // Portales
  PORTAL_W: 3.2,
  PORTAL_H: 6.4,
  PORTAL_START: -4,
  PORTAL_GAP: 3.2,
  PORTAL_TILT: 0.2,
  PORTAL_STAGGER: 0.35,
  CROSS_HALF_W: 1.7,
  CROSS_HALF_H: 3.3,
  END_MARGIN: 3,

  // Marca que deja el portal en la mano
  MARK_BLEND: 0.65,
  MARK_STEP: 0.34,

  // Lupa
  LOUPE_RADIUS_PX: 120,
  LOUPE_ZOOM: 2.4,

  // Mano: [x, y, largo, radio, inclinación en z]
  FINGERS: [
    [-0.27, 0.3, 0.34, 0.068, 0.1],
    [-0.09, 0.35, 0.44, 0.078, 0.04],
    [0.09, 0.36, 0.47, 0.08, 0],
    [0.27, 0.32, 0.4, 0.074, -0.05],
  ],
  THUMB: [0.3, -0.1, 0.36, 0.085, -0.95],
  THUMB_FORWARD: 0.35,
  PHALANX_SPLIT: [0.45, 0.32, 0.23],
  PHALANX_TAPER: 0.13,
  JOINT_CURL: [1, 1.15, 0.8],
  THUMB_JOINT_CURL: [0.6, 0.9, 0.7],
  IDLE_CURL: 0.08,
  IDLE_WIGGLE: 0.07,
  WIGGLE_SPEED: 2,
  WIGGLE_PHASE: 0.8,
  FIST_CURL: 1.1,
  THUMB_IDLE_CURL: 0.12,
  THUMB_FIST_CURL: 0.8,
  WAVE_AMP: 0.08,
  WAVE_SPEED: 1.5,
  HAND_LIFT: -0.1,
};
