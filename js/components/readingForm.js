import { validateReading, classifyBloodPressure } from '../bpClassifier.js';
import {
  getTodayDateInputValue,
  getCurrentTimeInputValue,
  escapeHtml,
} from '../recordUtils.js';

/**
 * Senior-friendly Add / Edit Reading Form component.
 * Fields: Date, Time, Systolic, Diastolic, Pulse, Notes.
 */
export function renderReadingForm(
  container,
  {
    mode = 'add',
    initialValues = null,
    cancelHref = './index.html',
    onSubmit,
  }
) {
  const isEdit = mode === 'edit';
  const defaultDate = initialValues?.recordedDate || getTodayDateInputValue();
  const defaultTime = initialValues?.recordedTime || getCurrentTimeInputValue();

  container.innerHTML = `
    <h2 class="form-title">${isEdit ? 'Edit Reading' : 'Add New Reading'}</h2>
    <p class="form-subtitle">
      ${
        isEdit
          ? 'Update the numbers below and tap Save Changes.'
          : 'Enter the numbers from your blood pressure monitor.'
      }
    </p>

    <form id="bp-form" class="reading-form" novalidate>
      <div class="form-row-2">
        <div class="form-field">
          <label for="recorded-date">Date</label>
          <input
            type="date"
            id="recorded-date"
            name="recordedDate"
            value="${escapeHtml(defaultDate)}"
            required
          />
        </div>
        <div class="form-field">
          <label for="recorded-time">Time</label>
          <input
            type="time"
            id="recorded-time"
            name="recordedTime"
            value="${escapeHtml(defaultTime)}"
            required
          />
        </div>
      </div>

      <div class="form-row-3">
        <div class="form-field">
          <label for="sys">
            Systolic <span class="field-hint">(Top, mmHg)</span>
          </label>
          <input
            type="number"
            inputmode="numeric"
            id="sys"
            name="sys"
            placeholder="120"
            value="${initialValues?.sys ?? ''}"
            min="50"
            max="300"
            required
          />
        </div>
        <div class="form-field">
          <label for="dia">
            Diastolic <span class="field-hint">(Bottom, mmHg)</span>
          </label>
          <input
            type="number"
            inputmode="numeric"
            id="dia"
            name="dia"
            placeholder="80"
            value="${initialValues?.dia ?? ''}"
            min="30"
            max="200"
            required
          />
        </div>
        <div class="form-field">
          <label for="pulse">
            Pulse <span class="field-hint">(bpm)</span>
          </label>
          <input
            type="number"
            inputmode="numeric"
            id="pulse"
            name="pulse"
            placeholder="72"
            value="${initialValues?.pulse ?? ''}"
            min="30"
            max="250"
            required
          />
        </div>
      </div>

      <div id="live-preview-bar" class="live-preview-bar hidden">
        <span class="live-preview-text">Reading Status</span>
        <span id="live-preview-badge" class="badge badge-normal">Normal</span>
      </div>

      <div class="form-field">
        <label for="note">Notes <span class="field-hint">(optional)</span></label>
        <textarea
          id="note"
          name="note"
          placeholder="Example: Morning before tea, seated calmly, left arm"
          maxlength="240"
        >${escapeHtml(initialValues?.note || '')}</textarea>
      </div>

      <div class="form-actions">
        <button id="save-btn" type="submit" class="btn btn-primary btn-lg">
          ${isEdit ? 'Save Changes' : 'Save Reading'}
        </button>
        <a href="${cancelHref}" class="btn btn-secondary btn-lg">Cancel</a>
      </div>

      <p id="form-status" class="status-message info" role="status"></p>

      <div id="after-save-actions" class="after-save-actions hidden">
        <a href="./index.html" class="btn btn-primary">Go to Home</a>
        <a href="./history.html" class="btn btn-secondary">View History</a>
      </div>
    </form>
  `;

  const sysInput = container.querySelector('#sys');
  const diaInput = container.querySelector('#dia');
  const previewBar = container.querySelector('#live-preview-bar');
  const previewBadge = container.querySelector('#live-preview-badge');

  function updateLivePreview() {
    const s = Number(sysInput.value);
    const d = Number(diaInput.value);
    if (s >= 50 && s <= 300 && d >= 30 && d <= 200 && d < s) {
      const status = classifyBloodPressure(s, d);
      previewBadge.textContent = status.label;
      previewBadge.className = `badge ${status.badgeClass}`;
      previewBar.classList.remove('hidden');
    } else {
      previewBar.classList.add('hidden');
    }
  }

  sysInput?.addEventListener('input', updateLivePreview);
  diaInput?.addEventListener('input', updateLivePreview);
  updateLivePreview();

  const form = container.querySelector('#bp-form');
  form?.addEventListener('submit', async (event) => {
    event.preventDefault();

    const dateInput = container.querySelector('#recorded-date');
    const timeInput = container.querySelector('#recorded-time');
    const pulseInput = container.querySelector('#pulse');
    const noteInput = container.querySelector('#note');

    const validation = validateReading({
      sys: sysInput.value,
      dia: diaInput.value,
      pulse: pulseInput.value,
    });

    if (!validation.valid) {
      setFormStatus(container, validation.error, 'error');
      return;
    }

    const saveBtn = container.querySelector('#save-btn');
    saveBtn.disabled = true;

    try {
      const saved = await onSubmit?.({
        recordedDate: dateInput.value || getTodayDateInputValue(),
        recordedTime: timeInput.value || getCurrentTimeInputValue(),
        ...validation.values,
        note: noteInput.value.trim(),
      });

      if (saved && !isEdit) {
        form.reset();
        dateInput.value = getTodayDateInputValue();
        timeInput.value = getCurrentTimeInputValue();
        updateLivePreview();
        container.querySelector('#after-save-actions')?.classList.remove('hidden');
      }
    } finally {
      saveBtn.disabled = false;
    }
  });
}

export function setFormStatus(container, message, type = 'info') {
  const statusEl = container.querySelector('#form-status');
  if (!statusEl) return;
  statusEl.textContent = message;
  statusEl.className = `status-message ${type}`;
}
