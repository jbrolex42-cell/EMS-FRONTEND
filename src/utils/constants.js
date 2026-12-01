export const APP_NAME = 'Emergency Medical Services';

export const APP_SHORT_NAME = 'EMS';

export const APP_DESCRIPTION =
  'Smart Emergency Medical Response and Ambulance Dispatch System';

export const APP_VERSION = '1.0.0';

export const APP_ENV = import.meta.env.MODE || 'development';

export const IS_PRODUCTION = APP_ENV === 'production';

export const IS_DEVELOPMENT = APP_ENV === 'development';

export const API_URL =
  import.meta.env.VITE_API_URL ||
  'https://ems-backend-41x3.onrender.com/api';

export const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ||
  'https://ems-backend-41x3.onrender.com';

// Request configuration.
export const API_CONFIG = {
  timeout: 30000,
  retries: 2,
  retryDelay: 1000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json'
  }
};

// API response codes.
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  VALIDATION_ERROR: 422,
  SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503
};

// ============================================================
// USER ROLES & PERMISSIONS
// ============================================================

export const USER_ROLES = {
  PATIENT: 'patient',
  ADMIN: 'admin',
  SUPER_ADMIN: 'super_admin',
  EMT: 'emt',
  AMBULANCE_DRIVER: 'ambulance_driver',
  HOSPITAL: 'hospital',
  DISPATCHER: 'dispatcher'
};

export const ROLE_LABELS = {
  patient: 'Patient',
  admin: 'Administrator',
  super_admin: 'Super Administrator',
  emt: 'Emergency Medical Technician',
  ambulance_driver: 'Ambulance Driver',
  hospital: 'Hospital Administrator',
  dispatcher: 'Emergency Dispatcher'
};

export const ACCOUNT_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  SUSPENDED: 'suspended',
  PENDING: 'pending',
  BLOCKED: 'blocked'
};

// ============================================================
// EMERGENCY TYPES
// ============================================================

export const EMERGENCY_TYPES = [
  {
    value: 'cardiac',
    label: 'Cardiac Arrest',
    icon: '💔',
    severity: 'critical',
    color: '#FF3B30',
    priority: 1,
    description: 'Heart-related emergencies requiring immediate response'
  },
  {
    value: 'trauma',
    label: 'Major Trauma',
    icon: '🩹',
    severity: 'high',
    color: '#FF6B35',
    priority: 2,
    description: 'Severe injuries, bleeding and physical trauma'
  },
  {
    value: 'respiratory',
    label: 'Breathing Difficulty',
    icon: '🫁',
    severity: 'high',
    color: '#FF9500',
    priority: 2,
    description: 'Severe breathing difficulties and respiratory distress'
  },
  {
    value: 'stroke',
    label: 'Stroke',
    icon: '🧠',
    severity: 'critical',
    color: '#FF3B30',
    priority: 1,
    description: 'Suspected stroke and sudden neurological symptoms'
  },
  {
    value: 'obstetric',
    label: 'Obstetric Emergency',
    icon: '🤱',
    severity: 'high',
    color: '#FF6B35',
    priority: 2,
    description: 'Pregnancy, childbirth and maternal emergencies'
  },
  {
    value: 'poisoning',
    label: 'Poisoning/Overdose',
    icon: '☠️',
    severity: 'high',
    color: '#FF6B35',
    priority: 2,
    description: 'Poisoning, overdose and toxic substance exposure'
  },
  {
    value: 'accident',
    label: 'Road Accident',
    icon: '🚗',
    severity: 'high',
    color: '#FF9500',
    priority: 2,
    description: 'Road traffic accidents and collision injuries'
  },
  {
    value: 'general',
    label: 'General Emergency',
    icon: '🏥',
    severity: 'medium',
    color: '#34C759',
    priority: 3,
    description: 'Other medical emergencies'
  }
];

// Emergency severity levels.
export const EMERGENCY_SEVERITY = {
  CRITICAL: 'critical',
  HIGH: 'high',
  MEDIUM: 'medium',
  LOW: 'low'
};

export const SEVERITY_COLORS = {
  critical: '#FF3B30',
  high: '#FF6B35',
  medium: '#F59E0B',
  low: '#22C55E'
};

export const EMERGENCY_PRIORITY = {
  CRITICAL: 1,
  HIGH: 2,
  MEDIUM: 3,
  LOW: 4
};

// ============================================================
// EMERGENCY STATUS
// ============================================================

export const EMERGENCY_STATUS = {
  PENDING: 'pending',
  DISPATCHED: 'dispatched',
  ENROUTE: 'enroute',
  ON_SCENE: 'on_scene',
  TRANSPORTING: 'transporting',
  AT_HOSPITAL: 'at_hospital',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled'
};

export const STATUS_COLORS = {
  pending: '#F59E0B',
  dispatched: '#3B82F6',
  enroute: '#F97316',
  on_scene: '#8B5CF6',
  transporting: '#06B6D4',
  at_hospital: '#10B981',
  completed: '#22C55E',
  cancelled: '#6B7280'
};

export const STATUS_LABELS = {
  pending: 'Pending',
  dispatched: 'Ambulance Dispatched',
  enroute: 'Ambulance En Route',
  on_scene: 'Arrived at Scene',
  transporting: 'Transporting Patient',
  at_hospital: 'Arrived at Hospital',
  completed: 'Completed',
  cancelled: 'Cancelled'
};

export const ACTIVE_EMERGENCY_STATUSES = [
  'pending',
  'dispatched',
  'enroute',
  'on_scene',
  'transporting',
  'at_hospital'
];

export const TERMINAL_EMERGENCY_STATUSES = [
  'completed',
  'cancelled'
];

// ============================================================
// MEMBERSHIP PLANS
// ============================================================

export const MEMBERSHIP_PLANS = [
  {
    type: 'individual',
    label: 'Individual',
    price: 4000,
    currency: 'KES',
    billingCycle: 'yearly',
    icon: '👤',
    popular: false,
    features: [
      '1 person covered',
      'Unlimited evacuations',
      '24/7 response',
      'SHA integrated'
    ]
  },
  {
    type: 'family',
    label: 'Family',
    price: 8000,
    currency: 'KES',
    billingCycle: 'yearly',
    icon: '👨‍👩‍👧‍👦',
    popular: true,
    features: [
      'Up to 6 members',
      'Unlimited evacuations',
      '24/7 response',
      'Priority dispatch'
    ]
  },
  {
    type: 'mum_dad',
    label: 'Mum & Dad',
    price: 5000,
    currency: 'KES',
    billingCycle: 'yearly',
    icon: '👴👵',
    popular: false,
    features: [
      '2 elderly parents',
      'Priority elderly care',
      'SMS alerts',
      'Home visits'
    ]
  },
  {
    type: 'corporate',
    label: 'Corporate',
    price: 20000,
    currency: 'KES',
    billingCycle: 'yearly',
    icon: '🏢',
    popular: false,
    features: [
      'Up to 50 employees',
      'On-site EMT',
      'SLA response',
      'Monthly reports'
    ]
  },
  {
    type: 'school',
    label: 'School',
    price: 50000,
    currency: 'KES',
    billingCycle: 'yearly',
    icon: '🏫',
    popular: false,
    features: [
      'Up to 500 students',
      'School EMT on-site',
      'First aid training',
      'Annual drills'
    ]
  },
  {
    type: 'residential',
    label: 'Residential',
    price: 15000,
    currency: 'KES',
    billingCycle: 'yearly',
    icon: '🏘️',
    popular: false,
    features: [
      'Up to 20 units',
      'Estate EMT',
      '24/7 patrol',
      'AED devices'
    ]
  },
  {
    type: 'sacco',
    label: 'SACCO',
    price: 10000,
    currency: 'KES',
    billingCycle: 'yearly',
    icon: '🤝',
    popular: false,
    features: [
      'Up to 100 members',
      'Flexible premiums',
      'SHA linkage',
      'Group cover'
    ]
  }
];

// Membership statuses.
export const MEMBERSHIP_STATUS = {
  ACTIVE: 'active',
  PENDING: 'pending',
  EXPIRED: 'expired',
  CANCELLED: 'cancelled',
  SUSPENDED: 'suspended'
};

// ============================================================
// PAYMENT CONFIGURATION
// ============================================================

export const PAYMENT_METHODS = {
  MPESA: 'mpesa',
  CARD: 'card',
  BANK: 'bank',
  CASH: 'cash'
};

export const PAYMENT_STATUS = {
  PENDING: 'pending',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  FAILED: 'failed',
  CANCELLED: 'cancelled',
  REFUNDED: 'refunded'
};

export const PAYMENT_CURRENCY = 'KES';

export const PAYMENT_PROVIDER_LABELS = {
  mpesa: 'M-Pesa',
  card: 'Credit/Debit Card',
  bank: 'Bank Transfer',
  cash: 'Cash'
};

// ============================================================
// KENYAN COUNTIES
// ============================================================

export const KENYAN_COUNTIES = [
  'Nairobi',
  'Mombasa',
  'Kisumu',
  'Nakuru',
  'Eldoret',
  'Thika',
  'Machakos',
  'Meru',
  'Nyeri',
  'Garissa',
  'Turkana',
  'Mandera',
  'Wajir',
  'Marsabit',
  'Isiolo',
  'Samburu',
  'Kwale',
  'Kilifi',
  'Tana River',
  'Lamu',
  'Taita-Taveta',
  'Kajiado',
  'Makueni',
  'Kiambu',
  'Murang\'a',
  'Kirinyaga',
  'Nyandarua',
  'Laikipia',
  'Baringo',
  'Bomet',
  'Bungoma',
  'Busia',
  'Elgeyo-Marakwet',
  'Embu',
  'Homa Bay',
  'Kakamega',
  'Kericho',
  'Kisii',
  'Kitui',
  'Migori',
  'Narok',
  'Nandi',
  'Nyamira',
  'Siaya',
  'Trans-Nzoia',
  'Uasin Gishu',
  'Vihiga',
  'West Pokot'
];

// ============================================================
// AMBULANCE CONFIGURATION
// ============================================================

export const AMBULANCE_TYPES = [
  {
    value: 'ALS',
    label: 'Advanced Life Support',
    description: 'Full ICU-grade mobile unit',
    icon: '🚑',
    priority: 1
  },
  {
    value: 'BLS',
    label: 'Basic Life Support',
    description: 'Standard ambulance',
    icon: '🚑',
    priority: 2
  },
  {
    value: 'motorcycle',
    label: 'Motorcycle First Responder',
    description: 'Rapid terrain response',
    icon: '🏍️',
    priority: 3
  },
  {
    value: 'air',
    label: 'Air Evacuation',
    description: 'Helicopter/fixed-wing',
    icon: '🚁',
    priority: 1
  },
  {
    value: 'medical_taxi',
    label: 'Medical Taxi Escort',
    description: 'Non-emergency transport',
    icon: '🚕',
    priority: 4
  }
];

export const AMBULANCE_STATUS = {
  AVAILABLE: 'available',
  ASSIGNED: 'assigned',
  ENROUTE: 'enroute',
  ON_SCENE: 'on_scene',
  TRANSPORTING: 'transporting',
  AT_HOSPITAL: 'at_hospital',
  MAINTENANCE: 'maintenance',
  OFFLINE: 'offline'
};

export const AMBULANCE_STATUS_COLORS = {
  available: '#22C55E',
  assigned: '#3B82F6',
  enroute: '#F97316',
  on_scene: '#8B5CF6',
  transporting: '#06B6D4',
  at_hospital: '#10B981',
  maintenance: '#F59E0B',
  offline: '#6B7280'
};

// ============================================================
// HOSPITAL CONFIGURATION
// ============================================================

export const HOSPITAL_TYPES = {
  PUBLIC: 'public',
  PRIVATE: 'private',
  MISSION: 'mission',
  SPECIALIZED: 'specialized'
};

export const HOSPITAL_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  FULL: 'full',
  CLOSED: 'closed'
};

export const HOSPITAL_LEVELS = [
  { value: 2, label: 'Level 2 - Dispensary' },
  { value: 3, label: 'Level 3 - Health Centre' },
  { value: 4, label: 'Level 4 - Primary Hospital' },
  { value: 5, label: 'Level 5 - Secondary Hospital' },
  { value: 6, label: 'Level 6 - Tertiary Hospital' }
];

// ============================================================
// GPS & LOCATION CONFIGURATION
// ============================================================

export const GPS_CONFIG = {
  enableHighAccuracy: true,
  timeout: 15000,
  maximumAge: 5000,
  maximumAccuracy: 100,
  trackingInterval: 5000,
  minimumMovementMeters: 10
};

export const MAP_CONFIG = {
  defaultZoom: 12,
  emergencyZoom: 15,
  ambulanceZoom: 16,
  defaultCenter: {
    latitude: -1.286389,
    longitude: 36.817223
  },
  defaultLocationLabel: 'Nairobi, Kenya'
};

export const DISTANCE_UNITS = {
  KILOMETERS: 'km',
  METERS: 'm',
  MILES: 'miles'
};

// ============================================================
// ETA CONFIGURATION
// ============================================================

export const DEFAULT_VEHICLE_SPEEDS = {
  walking: 5,
  cycling: 15,
  driving: 40,
  ambulance: 50
};

export const ETA_CONFIG = {
  defaultSpeed: 50,
  updateInterval: 10000,
  minimumETA: 1,
  maximumETA: 180
};

// ============================================================
// SOCKET.IO CONFIGURATION
// ============================================================

export const SOCKET_CONFIG = {
  transports: ['websocket'],
  autoConnect: true,
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  timeout: 20000
};

export const SOCKET_EVENTS = {
  CONNECT: 'connect',
  DISCONNECT: 'disconnect',
  CONNECT_ERROR: 'connect_error',

  JOIN_EMERGENCY: 'join_emergency',
  JOIN_EMT: 'join_emt',
  JOIN_ADMIN: 'join_admin',
  JOIN_USER: 'join_user',

  STATUS_UPDATE: 'status_update',
  AMBULANCE_MOVED: 'ambulance_moved',
  NEW_EMERGENCY: 'new_emergency'
};

// ============================================================
// NOTIFICATION CONFIGURATION
// ============================================================

export const NOTIFICATION_TYPES = {
  EMERGENCY: 'emergency',
  AMBULANCE: 'ambulance',
  MEMBERSHIP: 'membership',
  PAYMENT: 'payment',
  SYSTEM: 'system',
  MESSAGE: 'message',
  ALERT: 'alert'
};

export const NOTIFICATION_STATUS = {
  UNREAD: 'unread',
  READ: 'read',
  ARCHIVED: 'archived'
};

export const NOTIFICATION_PRIORITIES = {
  LOW: 'low',
  NORMAL: 'normal',
  HIGH: 'high',
  URGENT: 'urgent'
};

// ============================================================
// FIRST AID CONFIGURATION
// ============================================================

export const FIRST_AID_CATEGORIES = [
  'Cardiac Arrest',
  'Bleeding',
  'Burns',
  'Choking',
  'Fractures',
  'Seizures',
  'Stroke',
  'Poisoning',
  'Respiratory Distress',
  'Road Accidents',
  'Pregnancy Emergencies'
];

// ============================================================
// VALIDATION RULES
// ============================================================

export const VALIDATION = {
  NAME_MIN_LENGTH: 2,
  NAME_MAX_LENGTH: 100,

  PASSWORD_MIN_LENGTH: 8,
  PASSWORD_MAX_LENGTH: 128,

  PHONE_LENGTH: 10,

  DESCRIPTION_MIN_LENGTH: 5,
  DESCRIPTION_MAX_LENGTH: 2000,

  RATING_MIN: 1,
  RATING_MAX: 5,

  MAX_FILE_SIZE: 5 * 1024 * 1024,

  ALLOWED_IMAGE_TYPES: [
    'image/jpeg',
    'image/png',
    'image/webp'
  ],

  ALLOWED_DOCUMENT_TYPES: [
    'application/pdf'
  ]
};

// Kenyan phone number validation.
// Supports 07XXXXXXXX, 01XXXXXXXX, 2547XXXXXXXX and 2541XXXXXXXX.
export const KENYAN_PHONE_REGEX =
  /^(?:\+?254|0)(?:7\d{8}|1\d{8})$/;

// ============================================================
// PAGINATION CONFIGURATION
// ============================================================

export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  ADMIN_LIMIT: 20,
  MAX_LIMIT: 100
};

// ============================================================
// DATE & TIME CONFIGURATION
// ============================================================

export const DATE_CONFIG = {
  LOCALE: 'en-KE',
  TIMEZONE: 'Africa/Nairobi',
  DATE_FORMAT: 'dd/MM/yyyy',
  TIME_FORMAT: 'HH:mm'
};

// ============================================================
// FILE UPLOAD CONFIGURATION
// ============================================================

export const UPLOAD_CONFIG = {
  MAX_IMAGE_SIZE: 5 * 1024 * 1024,
  MAX_DOCUMENT_SIZE: 10 * 1024 * 1024,

  IMAGE_TYPES: [
    'image/jpeg',
    'image/png',
    'image/webp'
  ],

  DOCUMENT_TYPES: [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
};

// ============================================================
// DASHBOARD CONFIGURATION
// ============================================================

export const DASHBOARD_REFRESH_INTERVAL = 30000;

export const DASHBOARD_STATS = [
  'totalEmergencies',
  'activeEmergencies',
  'completedEmergencies',
  'cancelledEmergencies',
  'totalAmbulances',
  'availableAmbulances',
  'totalHospitals',
  'totalPatients'
];

// ============================================================
// APPLICATION STORAGE KEYS
// ============================================================

export const STORAGE_KEYS = {
  TOKEN: 'ems_token',
  USER: 'ems_user',
  THEME: 'ems_theme',
  LANGUAGE: 'ems_language',
  LAST_LOCATION: 'ems_last_location',
  EMERGENCY_DRAFT: 'ems_emergency_draft'
};

// ============================================================
// THEME CONFIGURATION
// ============================================================

export const THEME = {
  PRIMARY: '#DC2626',
  SECONDARY: '#1E293B',
  SUCCESS: '#22C55E',
  WARNING: '#F59E0B',
  DANGER: '#EF4444',
  INFO: '#3B82F6',
  LIGHT: '#F8FAFC',
  DARK: '#0F172A'
};

// ============================================================
// CURRENCY FORMATTING
// ============================================================

export const CURRENCY_CONFIG = {
  currency: 'KES',
  locale: 'en-KE',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2
};

export const formatCurrency = (amount) => {
  if (!Number.isFinite(Number(amount))) {
    return 'KES 0';
  }

  return new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(Number(amount));
};

/**
 * Find emergency type by value.
 */
export const getEmergencyType = (value) => {
  return EMERGENCY_TYPES.find(
    (item) => item.value === value
  ) || null;
};

/**
 * Get emergency severity color.
 */
export const getSeverityColor = (severity) => {
  return SEVERITY_COLORS[String(severity).toLowerCase()] ||
    '#6B7280';
};

/**
 * Get emergency status color.
 */
export const getStatusColor = (status) => {
  return STATUS_COLORS[String(status).toLowerCase()] ||
    '#6B7280';
};

/**
 * Get emergency status label.
 */
export const getStatusLabel = (status) => {
  return STATUS_LABELS[String(status).toLowerCase()] ||
    'Unknown';
};

/**
 * Find membership plan by type.
 */
export const getMembershipPlan = (type) => {
  return MEMBERSHIP_PLANS.find(
    (plan) => plan.type === type
  ) || null;
};

/**
 * Find ambulance type by value.
 */
export const getAmbulanceType = (value) => {
  return AMBULANCE_TYPES.find(
    (type) => type.value === value
  ) || null;
};

/**
 * Check whether an emergency is active.
 */
export const isActiveEmergency = (status) => {
  return ACTIVE_EMERGENCY_STATUSES.includes(
    String(status).toLowerCase()
  );
};

/**
 * Check whether an emergency is completed.
 */
export const isCompletedEmergency = (status) => {
  return status === EMERGENCY_STATUS.COMPLETED;
};

/**
 * Check whether an emergency is cancelled.
 */
export const isCancelledEmergency = (status) => {
  return status === EMERGENCY_STATUS.CANCELLED;
};

/**
 * Get county list sorted alphabetically.
 */
export const getSortedCounties = () => {
  return [...KENYAN_COUNTIES].sort((a, b) =>
    a.localeCompare(b)
  );
};

/**
 * Validate Kenyan phone number.
 */
export const isValidKenyanPhone = (phone) => {
  return KENYAN_PHONE_REGEX.test(
    String(phone).replace(/\s+/g, '')
  );
};

/**
 * Get current application environment.
 */
export const getAppEnvironment = () => ({
  environment: APP_ENV,
  production: IS_PRODUCTION,
  development: IS_DEVELOPMENT
});

// ============================================================
// DEFAULT EXPORT
// ============================================================

const constants = {
  APP_NAME,
  APP_SHORT_NAME,
  APP_DESCRIPTION,
  APP_VERSION,
  APP_ENV,

  API_URL,
  SOCKET_URL,
  API_CONFIG,
  HTTP_STATUS,

  USER_ROLES,
  ROLE_LABELS,
  ACCOUNT_STATUS,

  EMERGENCY_TYPES,
  EMERGENCY_SEVERITY,
  SEVERITY_COLORS,
  EMERGENCY_PRIORITY,

  EMERGENCY_STATUS,
  STATUS_COLORS,
  STATUS_LABELS,
  ACTIVE_EMERGENCY_STATUSES,
  TERMINAL_EMERGENCY_STATUSES,

  MEMBERSHIP_PLANS,
  MEMBERSHIP_STATUS,

  PAYMENT_METHODS,
  PAYMENT_STATUS,
  PAYMENT_CURRENCY,
  PAYMENT_PROVIDER_LABELS,

  KENYAN_COUNTIES,

  AMBULANCE_TYPES,
  AMBULANCE_STATUS,
  AMBULANCE_STATUS_COLORS,

  HOSPITAL_TYPES,
  HOSPITAL_STATUS,
  HOSPITAL_LEVELS,

  GPS_CONFIG,
  MAP_CONFIG,
  DISTANCE_UNITS,
  DEFAULT_VEHICLE_SPEEDS,
  ETA_CONFIG,

  SOCKET_CONFIG,
  SOCKET_EVENTS,

  NOTIFICATION_TYPES,
  NOTIFICATION_STATUS,
  NOTIFICATION_PRIORITIES,

  FIRST_AID_CATEGORIES,
  VALIDATION,
  KENYAN_PHONE_REGEX,
  PAGINATION,
  DATE_CONFIG,
  UPLOAD_CONFIG,
  DASHBOARD_REFRESH_INTERVAL,
  DASHBOARD_STATS,
  STORAGE_KEYS,
  THEME,
  CURRENCY_CONFIG,

  formatCurrency,
  getEmergencyType,
  getSeverityColor,
  getStatusColor,
  getStatusLabel,
  getMembershipPlan,
  getAmbulanceType,
  isActiveEmergency,
  isCompletedEmergency,
  isCancelledEmergency,
  getSortedCounties,
  isValidKenyanPhone,
  getAppEnvironment
};

export default constants;