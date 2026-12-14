/**
 * Blood pressure validation and status classification helper.
 * Status palette matches the medical color system:
 * - Normal   -> Green  (#10B981)
 * - Elevated -> Blue   (#2563EB)
 * - High     -> Orange (#F59E0B)
 * - Critical -> Red    (#EF4444)
 */
export function validateReading({ sys, dia, pulse }) {
  const systolic = Number(sys);
  const diastolic = Number(dia);
  const heartRate = Number(pulse);

  if (!Number.isFinite(systolic) || systolic < 50 || systolic > 300) {
    return { valid: false, error: 'Systolic (top number) must be between 50 and 300 mmHg.' };
  }
  if (!Number.isFinite(diastolic) || diastolic < 30 || diastolic > 200) {
    return { valid: false, error: 'Diastolic (bottom number) must be between 30 and 200 mmHg.' };
  }
  if (diastolic >= systolic) {
    return { valid: false, error: 'Diastolic (bottom number) must be lower than Systolic.' };
  }
  if (!Number.isFinite(heartRate) || heartRate < 30 || heartRate > 250) {
    return { valid: false, error: 'Pulse must be between 30 and 250 bpm.' };
  }

  return {
    valid: true,
    values: {
      sys: Math.round(systolic),
      dia: Math.round(diastolic),
      pulse: Math.round(heartRate),
    },
  };
}

export function classifyBloodPressure(sys, dia) {
  const s = Number(sys);
  const d = Number(dia);

  if (s >= 180 || d >= 120) {
    return {
      key: 'critical',
      label: 'Critical',
      badgeClass: 'badge-critical',
      accentClass: 'status-critical',
      guidance: 'Very high reading. Rest quietly for 5 minutes and consult a doctor promptly.',
    };
  }
  if (s >= 130 || d >= 80) {
    return {
      key: 'high',
      label: 'High',
      badgeClass: 'badge-high',
      accentClass: 'status-high',
      guidance: 'Above the normal range. Keep tracking regularly and share your log with your doctor.',
    };
  }
  if (s >= 120 && s <= 129 && d < 80) {
    return {
      key: 'elevated',
      label: 'Elevated',
      badgeClass: 'badge-elevated',
      accentClass: 'status-elevated',
      guidance: 'Slightly above normal. Gentle daily habits and regular checks help keep it steady.',
    };
  }
  return {
    key: 'normal',
    label: 'Normal',
    badgeClass: 'badge-normal',
    accentClass: 'status-normal',
    guidance: 'Your blood pressure is in the healthy normal range.',
  };
}
