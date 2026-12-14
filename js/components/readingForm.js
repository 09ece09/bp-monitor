import { validateReading } from '../bpClassifier.js';

/**
 * Reading form component: collects Systolic, Diastolic, Pulse, and optional Note.
 */
export function renderReadingForm(container, { onSubmit }) {
  container.innerHTML = `
    <h3>Add New Reading</h3>
    <form id="bp-form" class="reading-form" novalidate>
      <div class="form-grid">
        <div class="form-field">
          <label for="sys">Systolic (mmHg)</label>
          <input type="number" id="sys" name="sys" placeholder="e.g., 120" min="50" max="300" required />
        </div>
        <div class="form-field">
          <label for="dia">Diastolic (mmHg)</label>
          <input type="number" id="dia" name="dia" placeholder="e.g., 80" min="30" max="200" required />
        </div>
        <div class="form-field">
          <label for="pulse">Pulse (bpm)</label>
          <input type="number" id="pulse" name="pulse" placeholder="e.g., 72" min="30" max="250" required />
        </div>
      </div>

      <div class="form-field">
        <label for="note">Note (optional)</label>
        <input type="text" id="note" name="note" placeholder="e.g., Morning before coffee, left arm" maxlength="120" />
      </div>

      <div class="form-actions">
        <button id="save-btn" type="submit" class="btn btn-primary">Save to Google Drive</button>
        <p id="form-status" class="status-message info" role="status"></p>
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
      await onSubmit?.({
        ...validation.values,
        note: noteInput.value.trim(),
      });
      form.reset();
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
