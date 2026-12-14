import { validateReading } from '../bpClassifier.js';

/**
 * Senior-friendly Reading Form component.
 * Collects Systolic, Diastolic, Pulse, and an optional Note.
 */
export function renderReadingForm(container, { onSubmit }) {
  container.innerHTML = `
    <h2>Add New Blood Pressure Reading</h2>
    <form id="bp-form" class="reading-form" novalidate>
      <div class="form-grid">
        <div class="form-field">
          <label for="sys">
            Systolic (Top Number)
            <span class="field-hint">mmHg</span>
          </label>
          <input
            type="number"
            inputmode="numeric"
            id="sys"
            name="sys"
            placeholder="e.g., 120"
            min="50"
            max="300"
            required
          />
        </div>
        <div class="form-field">
          <label for="dia">
            Diastolic (Bottom Number)
            <span class="field-hint">mmHg</span>
          </label>
          <input
            type="number"
            inputmode="numeric"
            id="dia"
            name="dia"
            placeholder="e.g., 80"
            min="30"
            max="200"
            required
          />
        </div>
        <div class="form-field">
          <label for="pulse">
            Pulse (Heart Rate)
            <span class="field-hint">bpm</span>
          </label>
          <input
            type="number"
            inputmode="numeric"
            id="pulse"
            name="pulse"
            placeholder="e.g., 72"
            min="30"
            max="250"
            required
          />
        </div>
      </div>

      <div class="form-field">
        <label for="note">Note (optional)</label>
        <input
          type="text"
          id="note"
          name="note"
          placeholder="e.g., Morning before tea, after lunch"
          maxlength="120"
        />
      </div>

      <div class="form-actions">
        <button id="save-btn" type="submit" class="btn btn-primary btn-lg">
          Save to Google Drive
        </button>
        <a href="./index.html" class="btn btn-secondary btn-lg">Cancel</a>
      </div>

      <p id="form-status" class="status-message info" role="status"></p>

      <div id="after-save-actions" class="after-save-actions hidden">
        <a href="./index.html" class="btn btn-primary">View All Readings (Home)</a>
      </div>
    </form>
  `;

  const form = container.querySelector('#bp-form');
  form?.addEventListener('submit', async (event) => {
    event.preventDefault();

    const sysInput = container.querySelector('#sys');
    const diaInput = container.querySelector('#dia');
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
        ...validation.values,
        note: noteInput.value.trim(),
      });
      if (saved) {
        form.reset();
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
