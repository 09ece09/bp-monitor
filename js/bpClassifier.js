/**
 * Blood pressure validation and AHA category classification helper.
 */
export function validateReading({ sys, dia, pulse }) {
  const systolic = Number(sys);
  const diastolic = Number(dia);
  const heartRate = Number(pulse);

  if (!Number.isFinite(systolic) || systolic < 50 || systolic > 300) {
    return { valid: false, error: 'Systolic must be between 50 and 300 mmHg.' };
  }
  if (!Number.isFinite(diastolic) || diastolic < 30 || diastolic > 200) {
    return { valid: false, error: 'Diastolic must be between 30 and 200 mmHg.' };
  }
  if (diastolic >= systolic) {
    return { valid: false, error: 'Diastolic should be lower than Systolic.' };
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

  if (s > 180 || d > 120) {
    return { label: 'Crisis', badgeClass: 'badge-crisis' };
  }
  if (s >= 140 || d >= 90) {
    return { label: 'High (Stage 2)', badgeClass: 'badge-stage2' };
  }
  if ((s >= 130 && s <= 139) || (d >= 80 && d <= 89)) {
    return { label: 'High (Stage 1)', badgeClass: 'badge-stage1' };
  }
  if (s >= 120 && s <= 129 && d < 80) {
    return { label: 'Elevated', badgeClass: 'badge-elevated' };
  }
  return { label: 'Normal', badgeClass: 'badge-normal' };
}
