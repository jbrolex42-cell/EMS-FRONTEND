export const LEVEL_LABEL = {
  level_2: 'Dispensary',
  level_3: 'Health Centre',
  level_4: 'Sub-County',
  level_5: 'County',
  level_6: 'National Referral',
};

export const HOSPITAL_TYPE_LABELS = {
  public: 'Public Hospital',
  private: 'Private Hospital',
  mission: 'Faith-Based / Mission Hospital',
};

export const HOSPITAL_CAPABILITY_LABELS = {
  icu: 'Intensive Care Unit',
  emergency: 'Emergency Services',
  surgery: 'Surgical Services',
  maternity: 'Maternity Services',
  dialysis: 'Dialysis',
};

export const HOSPITAL_TYPE_OPTIONS = [
  { value: 'all', label: 'All Hospital Types' },
  { value: 'public', label: 'Public' },
  { value: 'private', label: 'Private' },
  { value: 'mission', label: 'Mission / Faith-Based' },
];

export const HOSPITAL_LEVEL_OPTIONS = [
  { value: 'all', label: 'All Levels' },
  { value: 'level_2', label: 'Level 2 - Dispensary' },
  { value: 'level_3', label: 'Level 3 - Health Centre' },
  { value: 'level_4', label: 'Level 4 - Sub-County' },
  { value: 'level_5', label: 'Level 5 - County' },
  { value: 'level_6', label: 'Level 6 - National Referral' },
];

export const HOSPITAL_SHA_STATUS = {
  VERIFIED: 'verified',
  NOT_EMPANELLED: 'not_empanelled',
  UNVERIFIED: 'unverified',
};

export const ALL_HOSPITALS = (() => {
  const hospitals = new Map();

  [...HOSPITALS_DATA, ...ADDITIONAL_HOSPITALS].forEach((hospital) => {
    if (!hospital?._id) return;

    const id = String(hospital._id);

    if (!hospitals.has(id)) {
      hospitals.set(id, hospital);
    }
  });

  return Array.from(hospitals.values());
})();

/**
 * Preserve the original export name.
 * Only explicitly confirmed emergency capability is included.
 */
export const EMERGENCY_HOSPITALS = ALL_HOSPITALS.filter(
  (hospital) => hospital.capabilities?.emergency === true
);

// ============================================================
// NORMALIZATION AND VALIDATION
// ============================================================

export const normalizeText = (value) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export const normalizeHospitalId = (id) =>
  id === null || id === undefined ? '' : String(id).trim();

export const isValidHospital = (hospital) =>
  Boolean(
    hospital &&
    typeof hospital === 'object' &&
    normalizeHospitalId(hospital._id) &&
    typeof hospital.name === 'string' &&
    hospital.name.trim()
  );

export const isValidHospitalType = (type) =>
  ['public', 'private', 'mission'].includes(type);

export const isValidHospitalLevel = (level) =>
  Object.prototype.hasOwnProperty.call(LEVEL_LABEL, level);

export const isValidCapability = (capability) =>
  Object.prototype.hasOwnProperty.call(
    HOSPITAL_CAPABILITY_LABELS,
    capability
  );

// ============================================================
// HOSPITAL LOOKUPS
// ============================================================

export const getHospitalById = (
  id,
  hospitals = ALL_HOSPITALS
) => {
  const target = normalizeHospitalId(id);

  if (!target) return null;

  return (
    hospitals.find(
      (hospital) => normalizeHospitalId(hospital._id) === target
    ) || null
  );
};

export const getHospitalByName = (
  name,
  hospitals = ALL_HOSPITALS
) => {
  const target = normalizeText(name);

  if (!target) return null;

  return (
    hospitals.find(
      (hospital) => normalizeText(hospital.name) === target
    ) || null
  );
};

export const getHospitalsByCounty = (
  county,
  hospitals = ALL_HOSPITALS
) => {
  const target = normalizeText(county);

  if (!target) return [...hospitals];

  return hospitals.filter(
    (hospital) => normalizeText(hospital.county) === target
  );
};

export const getHospitalsByType = (
  type,
  hospitals = ALL_HOSPITALS
) => {
  if (!type || type === 'all') return [...hospitals];

  return hospitals.filter(
    (hospital) => hospital.type === type
  );
};

export const getHospitalsByLevel = (
  level,
  hospitals = ALL_HOSPITALS
) => {
  if (!level || level === 'all') return [...hospitals];

  return hospitals.filter(
    (hospital) => hospital.level === level
  );
};

export const searchHospitals = (
  query,
  hospitals = ALL_HOSPITALS
) => {
  const term = normalizeText(query);

  if (!term) return [...hospitals];

  return hospitals.filter((hospital) => {
    const searchable = [
      hospital.name,
      hospital.county,
      hospital.address,
      hospital.phone,
      hospital.type,
      hospital.level,
      getHospitalLevelLabel(hospital.level),
    ]
      .map(normalizeText)
      .join(' ');

    return searchable.includes(term);
  });
};

/**
 * Search using multiple words.
 * Every word must match somewhere in the hospital record.
 */
export const advancedSearchHospitals = (
  query,
  hospitals = ALL_HOSPITALS
) => {
  const terms = normalizeText(query)
    .split(/\s+/)
    .filter(Boolean);

  if (!terms.length) return [...hospitals];

  return hospitals.filter((hospital) => {
    const searchable = normalizeText([
      hospital.name,
      hospital.county,
      hospital.address,
      hospital.phone,
      hospital.type,
      hospital.level,
      getHospitalLevelLabel(hospital.level),
    ].join(' '));

    return terms.every((term) => searchable.includes(term));
  });
};

// ============================================================
// SHA EMPANELMENT
// ============================================================

export const getSHAHospitals = (
  hospitals = ALL_HOSPITALS
) =>
  hospitals.filter(
    (hospital) => hospital.shaEmpanelled === true
  );

export const getNonSHAHospitals = (
  hospitals = ALL_HOSPITALS
) =>
  hospitals.filter(
    (hospital) => hospital.shaEmpanelled === false
  );

export const getUnverifiedSHAHospitals = (
  hospitals = ALL_HOSPITALS
) =>
  hospitals.filter(
    (hospital) => hospital.shaEmpanelled == null
  );

export const getHospitalSHAStatus = (hospital) => {
  if (hospital?.shaEmpanelled === true) {
    return {
      value: HOSPITAL_SHA_STATUS.VERIFIED,
      label: 'SHA Empanelled',
      verified: true,
    };
  }

  if (hospital?.shaEmpanelled === false) {
    return {
      value: HOSPITAL_SHA_STATUS.NOT_EMPANELLED,
      label: 'Not SHA Empanelled',
      verified: true,
    };
  }

  return {
    value: HOSPITAL_SHA_STATUS.UNVERIFIED,
    label: 'SHA Status Unverified',
    verified: false,
  };
};

// ============================================================
// CLINICAL CAPABILITIES
// ============================================================

export const getHospitalsByCapability = (
  capability,
  hospitals = ALL_HOSPITALS
) => {
  if (!capability) return [...hospitals];

  return hospitals.filter(
    (hospital) => hospital.capabilities?.[capability] === true
  );
};

export const getHospitalsByCapabilities = (
  capabilities = [],
  hospitals = ALL_HOSPITALS
) => {
  if (!Array.isArray(capabilities) || !capabilities.length) {
    return [...hospitals];
  }

  return hospitals.filter((hospital) =>
    capabilities.every(
      (capability) => hospital.capabilities?.[capability] === true
    )
  );
};

/**
 * Hospitals supporting at least one requested capability.
 */
export const getHospitalsByAnyCapability = (
  capabilities = [],
  hospitals = ALL_HOSPITALS
) => {
  if (!Array.isArray(capabilities) || !capabilities.length) {
    return [...hospitals];
  }

  return hospitals.filter((hospital) =>
    capabilities.some(
      (capability) => hospital.capabilities?.[capability] === true
    )
  );
};

export const getHospitalCapabilities = (hospital) => {
  if (!hospital?.capabilities) return [];

  return Object.entries(hospital.capabilities)
    .filter(([, available]) => available === true)
    .map(([key]) => ({
      key,
      label: HOSPITAL_CAPABILITY_LABELS[key] || key,
    }));
};

export const hasHospitalCapability = (
  hospital,
  capability
) =>
  hospital?.capabilities?.[capability] === true;

// ============================================================
// DISPLAY HELPERS
// ============================================================

export const getHospitalLevelLabel = (level) =>
  LEVEL_LABEL[level] || 'Level not verified';

export const getHospitalTypeLabel = (type) =>
  HOSPITAL_TYPE_LABELS[type] || 'Other';

export const getHospitalName = (hospital) =>
  hospital?.name?.trim() || 'Unknown Hospital';

export const getHospitalCounty = (hospital) =>
  hospital?.county?.trim() || 'County not specified';

export const getHospitalAddress = (hospital) =>
  hospital?.address?.trim() || 'Address not available';

export const hasHospitalPhone = (hospital) =>
  Boolean(String(hospital?.phone ?? '').trim());

export const getHospitalPhoneLink = (hospital) => {
  if (!hasHospitalPhone(hospital)) return null;

  const phone = String(hospital.phone).trim();

  return `tel:${phone.replace(/[^\d+]/g, '')}`;
};

export const getHospitalMapsUrl = (hospital) => {
  if (!hospital) return null;

  const query = [
    hospital.name,
    hospital.address,
    hospital.county,
    'Kenya',
  ]
    .filter(Boolean)
    .join(', ');

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
};

export const getHospitalWhatsAppUrl = (hospital) => {
  if (!hasHospitalPhone(hospital)) return null;

  const phone = String(hospital.phone).replace(/\D/g, '');

  return `https://wa.me/${phone}`;
};

// ============================================================
// SORTING
// ============================================================

export const sortHospitalsByName = (
  hospitals = ALL_HOSPITALS,
  direction = 'asc'
) =>
  [...hospitals].sort((a, b) => {
    const comparison = normalizeText(a.name).localeCompare(
      normalizeText(b.name)
    );

    return direction === 'desc' ? -comparison : comparison;
  });

export const sortHospitalsByLevel = (
  hospitals = ALL_HOSPITALS,
  direction = 'desc'
) =>
  [...hospitals].sort((a, b) => {
    const levelA =
      Number(String(a.level || '').replace('level_', '')) || 0;

    const levelB =
      Number(String(b.level || '').replace('level_', '')) || 0;

    const comparison = levelA - levelB;

    return direction === 'asc'
      ? comparison || a.name.localeCompare(b.name)
      : -comparison || a.name.localeCompare(b.name);
  });

export const sortHospitalsByCounty = (
  hospitals = ALL_HOSPITALS,
  direction = 'asc'
) =>
  [...hospitals].sort((a, b) => {
    const comparison = normalizeText(a.county).localeCompare(
      normalizeText(b.county)
    );

    return direction === 'desc' ? -comparison : comparison;
  });

export const sortHospitalsByType = (
  hospitals = ALL_HOSPITALS
) => {
  const order = {
    public: 1,
    mission: 2,
    private: 3,
  };

  return [...hospitals].sort(
    (a, b) =>
      (order[a.type] || 99) - (order[b.type] || 99) ||
      a.name.localeCompare(b.name)
  );
};

export const filterHospitals = (
  hospitals = ALL_HOSPITALS,
  filters = {}
) => {
  const {
    search = '',
    county = 'all',
    type = 'all',
    level = 'all',
    capability = '',
    capabilities = [],
    capabilityMode = 'all',
    shaOnly = false,
    shaStatus = 'all',
    emergencyOnly = false,
    sortBy = '',
    sortDirection = 'asc',
  } = filters;

  let result = [...hospitals];

  if (search) {
    result = advancedSearchHospitals(search, result);
  }

  if (county && county !== 'all') {
    result = getHospitalsByCounty(county, result);
  }

  if (type && type !== 'all') {
    result = getHospitalsByType(type, result);
  }

  if (level && level !== 'all') {
    result = getHospitalsByLevel(level, result);
  }

  if (capability) {
    result = getHospitalsByCapability(capability, result);
  }

  if (Array.isArray(capabilities) && capabilities.length) {
    result =
      capabilityMode === 'any'
        ? getHospitalsByAnyCapability(capabilities, result)
        : getHospitalsByCapabilities(capabilities, result);
  }

  if (shaOnly || shaStatus === HOSPITAL_SHA_STATUS.VERIFIED) {
    result = result.filter(
      (hospital) => hospital.shaEmpanelled === true
    );
  } else if (shaStatus === HOSPITAL_SHA_STATUS.NOT_EMPANELLED) {
    result = result.filter(
      (hospital) => hospital.shaEmpanelled === false
    );
  } else if (shaStatus === HOSPITAL_SHA_STATUS.UNVERIFIED) {
    result = result.filter(
      (hospital) => hospital.shaEmpanelled == null
    );
  }

  if (emergencyOnly) {
    result = result.filter(
      (hospital) => hospital.capabilities?.emergency === true
    );
  }

  switch (sortBy) {
    case 'name':
      return sortHospitalsByName(result, sortDirection);

    case 'level':
      return sortHospitalsByLevel(result, sortDirection);

    case 'county':
      return sortHospitalsByCounty(result, sortDirection);

    case 'type':
      return sortHospitalsByType(result);

    default:
      return result;
  }
};

// ============================================================
// PAGINATION
// ============================================================

export const paginateHospitals = (
  hospitals = ALL_HOSPITALS,
  page = 1,
  pageSize = 10
) => {
  const safePageSize = Math.max(1, Number(pageSize) || 10);
  const total = hospitals.length;
  const totalPages = Math.ceil(total / safePageSize);
  const currentPage = Math.min(
    Math.max(1, Number(page) || 1),
    Math.max(1, totalPages)
  );

  const startIndex = (currentPage - 1) * safePageSize;

  return {
    data: hospitals.slice(startIndex, startIndex + safePageSize),
    total,
    page: currentPage,
    pageSize: safePageSize,
    totalPages,
    hasNextPage: currentPage < totalPages,
    hasPreviousPage: currentPage > 1,
    startIndex: total ? startIndex + 1 : 0,
    endIndex: Math.min(startIndex + safePageSize, total),
  };
};

export const searchAndPaginateHospitals = (
  filters = {},
  page = 1,
  pageSize = 10,
  hospitals = ALL_HOSPITALS
) => {
  const filtered = filterHospitals(hospitals, filters);

  return {
    ...paginateHospitals(filtered, page, pageSize),
    filteredTotal: filtered.length,
  };
};

// ============================================================
// COUNTY DIRECTORY
// ============================================================

export const HOSPITAL_COUNTIES = [
  ...new Set(
    ALL_HOSPITALS
      .map((hospital) => hospital.county)
      .filter(Boolean)
  ),
].sort((a, b) => a.localeCompare(b));

export const getHospitalsGroupedByCounty = (
  hospitals = ALL_HOSPITALS
) =>
  hospitals.reduce((groups, hospital) => {
    const county = hospital.county || 'Unknown County';

    if (!groups[county]) groups[county] = [];

    groups[county].push(hospital);

    return groups;
  }, {});

export const getCountyHospitalStatistics = (
  county,
  hospitals = ALL_HOSPITALS
) => {
  const countyHospitals = getHospitalsByCounty(county, hospitals);

  return getHospitalStatistics(countyHospitals);
};

// ============================================================
// STATISTICS
// ============================================================

export const getHospitalStatistics = (
  hospitals = ALL_HOSPITALS
) => {
  const count = (callback) => hospitals.filter(callback).length;

  return {
    total: hospitals.length,

    public: count((hospital) => hospital.type === 'public'),
    private: count((hospital) => hospital.type === 'private'),
    mission: count((hospital) => hospital.type === 'mission'),

    shaEmpanelled: count(
      (hospital) => hospital.shaEmpanelled === true
    ),

    notSHAEmpanelled: count(
      (hospital) => hospital.shaEmpanelled === false
    ),

    shaUnverified: count(
      (hospital) => hospital.shaEmpanelled == null
    ),

    emergencyCapable: count(
      (hospital) => hospital.capabilities?.emergency === true
    ),

    icuCapable: count(
      (hospital) => hospital.capabilities?.icu === true
    ),

    surgeryCapable: count(
      (hospital) => hospital.capabilities?.surgery === true
    ),

    maternityCapable: count(
      (hospital) => hospital.capabilities?.maternity === true
    ),

    dialysisCapable: count(
      (hospital) => hospital.capabilities?.dialysis === true
    ),

    countiesCovered: new Set(
      hospitals.map((hospital) => hospital.county).filter(Boolean)
    ).size,

    hospitalsWithPhone: count(hasHospitalPhone),

    hospitalsWithoutPhone: count(
      (hospital) => !hasHospitalPhone(hospital)
    ),
  };
};

export const findDuplicateHospitalIds = (
  hospitals = ALL_HOSPITALS
) => {
  const seen = new Set();
  const duplicates = new Set();

  hospitals.forEach((hospital) => {
    const id = normalizeHospitalId(hospital?._id);

    if (!id) return;

    if (seen.has(id)) {
      duplicates.add(id);
    } else {
      seen.add(id);
    }
  });

  return [...duplicates];
};

export const validateHospitalDirectory = (
  hospitals = ALL_HOSPITALS
) => {
  const invalidRecords = [];
  const missingPhones = [];
  const missingAddresses = [];
  const unverifiedSHA = [];
  const invalidTypes = [];
  const invalidLevels = [];

  hospitals.forEach((hospital) => {
    const id = normalizeHospitalId(hospital?._id);

    if (!isValidHospital(hospital)) {
      invalidRecords.push(hospital);
    }

    if (!hasHospitalPhone(hospital)) {
      missingPhones.push(id);
    }

    if (!hospital?.address?.trim()) {
      missingAddresses.push(id);
    }

    if (hospital?.shaEmpanelled == null) {
      unverifiedSHA.push(id);
    }

    if (!isValidHospitalType(hospital?.type)) {
      invalidTypes.push(id);
    }

    if (!isValidHospitalLevel(hospital?.level)) {
      invalidLevels.push(id);
    }
  });

  return {
    total: hospitals.length,
    invalidRecords,
    duplicateIds: findDuplicateHospitalIds(hospitals),
    missingPhones,
    missingAddresses,
    unverifiedSHA,
    invalidTypes,
    invalidLevels,
    isValid:
      invalidRecords.length === 0 &&
      findDuplicateHospitalIds(hospitals).length === 0,
  };
};

// ============================================================
// EXPORT UTILITIES
// ============================================================

export const getEmergencyHospitals = (
  hospitals = ALL_HOSPITALS
) =>
  hospitals.filter(
    (hospital) => hospital.capabilities?.emergency === true
  );

export const getHospitalsWithICU = (
  hospitals = ALL_HOSPITALS
) => getHospitalsByCapability('icu', hospitals);

export const getHospitalsWithSurgery = (
  hospitals = ALL_HOSPITALS
) => getHospitalsByCapability('surgery', hospitals);

export const getHospitalsWithMaternity = (
  hospitals = ALL_HOSPITALS
) => getHospitalsByCapability('maternity', hospitals);

export const getHospitalsWithDialysis = (
  hospitals = ALL_HOSPITALS
) => getHospitalsByCapability('dialysis', hospitals);

// Preserve a convenient default import.
export default ALL_HOSPITALS;