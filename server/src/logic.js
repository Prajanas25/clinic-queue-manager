export const clinicDate = (now = new Date(), timeZone = process.env.CLINIC_TZ || 'Asia/Kolkata') =>
  new Intl.DateTimeFormat('en-CA', { timeZone }).format(now);

export function averageMinutes(completed, fallback = 10) {
  const times = completed
    .map(t => (t.completedAt - t.calledAt) / 60000)
    .filter(m => m > 1);
  return times.length ? times.reduce((a, b) => a + b, 0) / times.length : fallback;
}

export function validatePatient({ patientName, phone } = {}) {
  if (typeof patientName !== 'string' || patientName.trim().length < 2 || patientName.trim().length > 60)
    return 'Enter a name between 2 and 60 characters.';
  if (typeof phone !== 'string' || !/^\d{10}$/.test(phone)) return 'Enter a 10-digit phone number.';
  return null;
}
