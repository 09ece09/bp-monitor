/**
 * Shared helpers for formatting greetings, dates, times, and normalizing
 * both legacy and new BP records stored in Google Drive.
 */
export function getTimeGreeting(now = new Date()) {
  const hour = now.getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export function getTodayDateInputValue(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getCurrentTimeInputValue(now = new Date()) {
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function formatDisplayDate(dateStr) {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) return dateStr;
  const dt = new Date(year, month - 1, day);
  return dt.toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDisplayTime(timeStr) {
  if (!timeStr) return '';
  const [hours, minutes] = timeStr.split(':').map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return timeStr;
  const dt = new Date();
  dt.setHours(hours, minutes, 0, 0);
  return dt.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

/**
 * Extracts clean displayDate, displayTime, inputDate, and inputTime
 * for both newly created records (with recordedDate/recordedTime)
 * and existing records saved previously (with only a locale `date` string).
 */
export function parseRecordDateTime(record) {
  if (record?.recordedDate) {
    return {
      displayDate: formatDisplayDate(record.recordedDate),
      displayTime: record.recordedTime ? formatDisplayTime(record.recordedTime) : '',
      inputDate: record.recordedDate,
      inputTime: record.recordedTime || '',
    };
  }

  if (record?.date) {
    const parsed = new Date(record.date);
    if (!Number.isNaN(parsed.getTime())) {
      const inputDate = getTodayDateInputValue(parsed);
      const inputTime = getCurrentTimeInputValue(parsed);
      return {
        displayDate: formatDisplayDate(inputDate),
        displayTime: formatDisplayTime(inputTime),
        inputDate,
        inputTime,
      };
    }
    return {
      displayDate: String(record.date),
      displayTime: '',
      inputDate: getTodayDateInputValue(),
      inputTime: getCurrentTimeInputValue(),
    };
  }

  const now = new Date();
  const inputDate = getTodayDateInputValue(now);
  const inputTime = getCurrentTimeInputValue(now);
  return {
    displayDate: formatDisplayDate(inputDate),
    displayTime: formatDisplayTime(inputTime),
    inputDate,
    inputTime,
  };
}

export function buildRecordTimestamp(recordedDate, recordedTime) {
  const displayDate = formatDisplayDate(recordedDate);
  const displayTime = formatDisplayTime(recordedTime);
  return displayTime ? `${displayDate}, ${displayTime}` : displayDate;
}

export function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = String(text ?? '');
  return div.innerHTML;
}
