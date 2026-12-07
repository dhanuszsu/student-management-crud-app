const API_BASE = '/api/students';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const state = {
  students: [],
  searchQuery: '',
  editingId: null,
  deletingStudent: null,
  isSubmitting: false,
  isDeleting: false,
};

const els = {
  totalStudents: document.getElementById('total-students'),
  totalDepartments: document.getElementById('total-departments'),
  showingStudents: document.getElementById('showing-students'),
  feedbackBanner: document.getElementById('feedback-banner'),
  feedbackMessage: document.getElementById('feedback-message'),
  feedbackClose: document.getElementById('feedback-close'),
  searchInput: document.getElementById('search-input'),
  clearSearchBtn: document.getElementById('clear-search-btn'),
  resetSearchBtn: document.getElementById('reset-search-btn'),
  refreshBtn: document.getElementById('refresh-btn'),
  retryBtn: document.getElementById('retry-btn'),
  addStudentBtn: document.getElementById('add-student-btn'),
  emptyAddBtn: document.getElementById('empty-add-btn'),
  loadingState: document.getElementById('loading-state'),
  errorState: document.getElementById('error-state'),
  errorStateText: document.getElementById('error-state-text'),
  emptyState: document.getElementById('empty-state'),
  noResultsState: document.getElementById('no-results-state'),
  noResultsQuery: document.getElementById('no-results-query'),
  tableWrapper: document.getElementById('table-wrapper'),
  tbody: document.getElementById('students-tbody'),
  studentModal: document.getElementById('student-modal'),
  modalTitle: document.getElementById('modal-title'),
  modalCloseBtn: document.getElementById('modal-close-btn'),
  modalCancelBtn: document.getElementById('modal-cancel-btn'),
  modalSubmitBtn: document.getElementById('modal-submit-btn'),
  studentForm: document.getElementById('student-form'),
  formError: document.getElementById('form-error'),
  nameInput: document.getElementById('student-name'),
  emailInput: document.getElementById('student-email'),
  ageInput: document.getElementById('student-age'),
  yearInput: document.getElementById('student-year'),
  departmentInput: document.getElementById('student-department'),
  deleteModal: document.getElementById('delete-modal'),
  deleteStudentName: document.getElementById('delete-student-name'),
  deleteError: document.getElementById('delete-error'),
  deleteCloseBtn: document.getElementById('delete-close-btn'),
  deleteCancelBtn: document.getElementById('delete-cancel-btn'),
  deleteConfirmBtn: document.getElementById('delete-confirm-btn'),
};

/**
 * Performs a JSON Fetch request and unwraps the backend { status, data } envelope.
 * @param {string} url
 * @param {RequestInit} [options]
 * @returns {Promise<any>}
 */
async function apiRequest(url, options = {}) {
  let response;
  try {
    response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });
  } catch {
    throw new Error('Network error. Please check that the server is running and try again.');
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    throw new Error(`Server returned an unexpected response (HTTP ${response.status}).`);
  }

  if (!response.ok || !payload || payload.status !== 'ok') {
    const errorMsg =
      Array.isArray(payload?.errors) && payload.errors.length > 0
        ? payload.errors.join(' ')
        : payload?.message || `Request failed with status ${response.status}.`;
    throw new Error(errorMsg);
  }

  return payload.data;
}

function showFeedback(message, isError = false) {
  els.feedbackMessage.textContent = message;
  els.feedbackBanner.classList.toggle('is-error', isError);
  els.feedbackBanner.classList.remove('hidden');
}

function hideFeedback() {
  els.feedbackBanner.classList.add('hidden');
}

function showFormError(container, message) {
  container.textContent = message;
  container.classList.remove('hidden');
}

function hideFormError(container) {
  container.textContent = '';
  container.classList.add('hidden');
}

function setDirectoryView(view) {
  els.loadingState.classList.toggle('hidden', view !== 'loading');
  els.errorState.classList.toggle('hidden', view !== 'error');
  els.emptyState.classList.toggle('hidden', view !== 'empty');
  els.noResultsState.classList.toggle('hidden', view !== 'no-results');
  els.tableWrapper.classList.toggle('hidden', view !== 'table');
}

function getFilteredStudents() {
  const query = state.searchQuery.trim().toLowerCase();
  if (!query) {
    return state.students;
  }

  return state.students.filter((student) => {
    return (
      student.name.toLowerCase().includes(query) ||
      student.email.toLowerCase().includes(query) ||
      student.department.toLowerCase().includes(query)
    );
  });
}

function updateStats(filteredCount) {
  els.totalStudents.textContent = String(state.students.length);
  const departments = new Set(
    state.students.map((s) => s.department.trim().toLowerCase()).filter(Boolean)
  );
  els.totalDepartments.textContent = String(departments.size);
  els.showingStudents.textContent = String(filteredCount);
}

function createActionButton(label, className, onClick) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = className;
  btn.textContent = label;
  btn.addEventListener('click', onClick);
  return btn;
}

function renderStudents() {
  const filtered = getFilteredStudents();
  updateStats(filtered.length);

  els.clearSearchBtn.classList.toggle('hidden', state.searchQuery.trim() === '');

  if (state.students.length === 0) {
    setDirectoryView('empty');
    return;
  }

  if (filtered.length === 0) {
    els.noResultsQuery.textContent = `"${state.searchQuery.trim()}"`;
    setDirectoryView('no-results');
    return;
  }

  els.tbody.replaceChildren();
  const fragment = document.createDocumentFragment();

  for (const student of filtered) {
    const tr = document.createElement('tr');
    tr.dataset.studentId = String(student.id);

    const nameTd = document.createElement('td');
    nameTd.className = 'cell-name';
    nameTd.textContent = student.name;

    const emailTd = document.createElement('td');
    emailTd.className = 'cell-email';
    emailTd.textContent = student.email;

    const ageTd = document.createElement('td');
    ageTd.textContent = String(student.age);

    const deptTd = document.createElement('td');
    deptTd.textContent = student.department;

    const yearTd = document.createElement('td');
    const yearBadge = document.createElement('span');
    yearBadge.className = 'year-badge';
    yearBadge.textContent = `Year ${student.year}`;
    yearTd.appendChild(yearBadge);

    const actionsTd = document.createElement('td');
    actionsTd.className = 'col-actions';
    const actionsWrap = document.createElement('div');
    actionsWrap.className = 'row-actions';
    actionsWrap.append(
      createActionButton('Edit', 'btn btn-secondary btn-sm', () => openEditModal(student.id)),
      createActionButton('Delete', 'btn btn-ghost-danger btn-sm', () => openDeleteModal(student))
    );
    actionsTd.appendChild(actionsWrap);

    tr.append(nameTd, emailTd, ageTd, deptTd, yearTd, actionsTd);
    fragment.appendChild(tr);
  }

  els.tbody.appendChild(fragment);
  setDirectoryView('table');
}

async function loadStudents() {
  setDirectoryView('loading');
  els.refreshBtn.disabled = true;

  try {
    const students = await apiRequest(API_BASE);
    state.students = Array.isArray(students) ? students : [];
    renderStudents();
  } catch (error) {
    els.errorStateText.textContent = error.message;
    setDirectoryView('error');
    updateStats(0);
  } finally {
    els.refreshBtn.disabled = false;
  }
}

function openAddModal() {
  state.editingId = null;
  els.modalTitle.textContent = 'Add Student';
  els.modalSubmitBtn.textContent = 'Save Student';
  els.studentForm.reset();
  hideFormError(els.formError);
  els.studentModal.classList.remove('hidden');
  els.nameInput.focus();
}

async function openEditModal(studentId) {
  hideFormError(els.formError);
  state.editingId = studentId;
  els.modalTitle.textContent = 'Edit Student';
  els.modalSubmitBtn.textContent = 'Update Student';
  els.studentForm.reset();
  els.studentModal.classList.remove('hidden');

  try {
    const student = await apiRequest(`${API_BASE}/${studentId}`);
    els.nameInput.value = student.name;
    els.emailInput.value = student.email;
    els.ageInput.value = String(student.age);
    els.departmentInput.value = student.department;
    els.yearInput.value = String(student.year);
    els.nameInput.focus();
  } catch (error) {
    showFormError(els.formError, error.message);
  }
}

function closeStudentModal() {
  if (state.isSubmitting) return;
  els.studentModal.classList.add('hidden');
  state.editingId = null;
  hideFormError(els.formError);
}

function validateFormFields() {
  const name = els.nameInput.value.trim();
  const email = els.emailInput.value.trim();
  const ageRaw = els.ageInput.value.trim();
  const department = els.departmentInput.value.trim();
  const yearRaw = els.yearInput.value.trim();

  const errors = [];

  if (!name) {
    errors.push('Name is required.');
  }

  if (!email || !EMAIL_REGEX.test(email)) {
    errors.push('Please enter a valid email address.');
  }

  const age = Number(ageRaw);
  if (!ageRaw || !Number.isInteger(age) || age <= 0) {
    errors.push('Age must be a valid positive integer.');
  }

  if (!department) {
    errors.push('Department is required.');
  }

  const year = Number(yearRaw);
  if (!yearRaw || !Number.isInteger(year) || year < 1 || year > 4) {
    errors.push('Year must be an integer between 1 and 4.');
  }

  if (errors.length > 0) {
    return { errors, data: null };
  }

  return {
    errors: [],
    data: { name, email, age, department, year },
  };
}

async function handleFormSubmit(event) {
  event.preventDefault();
  if (state.isSubmitting) return;

  hideFormError(els.formError);
  const { errors, data } = validateFormFields();
  if (errors.length > 0) {
    showFormError(els.formError, errors.join(' '));
    return;
  }

  const isEditing = state.editingId !== null;
  state.isSubmitting = true;
  els.modalSubmitBtn.disabled = true;
  els.modalCancelBtn.disabled = true;
  els.modalSubmitBtn.textContent = isEditing ? 'Updating...' : 'Saving...';

  try {
    if (isEditing) {
      await apiRequest(`${API_BASE}/${state.editingId}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
      showFeedback(`Updated ${data.name}'s record.`);
    } else {
      await apiRequest(API_BASE, {
        method: 'POST',
        body: JSON.stringify(data),
      });
      showFeedback(`Added ${data.name} to the directory.`);
    }

    state.isSubmitting = false;
    closeStudentModal();
    await loadStudents();
  } catch (error) {
    showFormError(els.formError, error.message);
  } finally {
    state.isSubmitting = false;
    els.modalSubmitBtn.disabled = false;
    els.modalCancelBtn.disabled = false;
    els.modalSubmitBtn.textContent = isEditing ? 'Update Student' : 'Save Student';
  }
}

function openDeleteModal(student) {
  state.deletingStudent = student;
  els.deleteStudentName.textContent = student.name;
  hideFormError(els.deleteError);
  els.deleteModal.classList.remove('hidden');
  els.deleteConfirmBtn.focus();
}

function closeDeleteModal() {
  if (state.isDeleting) return;
  els.deleteModal.classList.add('hidden');
  state.deletingStudent = null;
  hideFormError(els.deleteError);
}

async function handleDeleteConfirm() {
  if (state.isDeleting || !state.deletingStudent) return;

  const target = state.deletingStudent;
  state.isDeleting = true;
  els.deleteConfirmBtn.disabled = true;
  els.deleteCancelBtn.disabled = true;
  els.deleteConfirmBtn.textContent = 'Deleting...';
  hideFormError(els.deleteError);

  try {
    await apiRequest(`${API_BASE}/${target.id}`, {
      method: 'DELETE',
    });
    state.isDeleting = false;
    closeDeleteModal();
    showFeedback(`Removed ${target.name} from the directory.`);
    await loadStudents();
  } catch (error) {
    showFormError(els.deleteError, error.message);
  } finally {
    state.isDeleting = false;
    els.deleteConfirmBtn.disabled = false;
    els.deleteCancelBtn.disabled = false;
    els.deleteConfirmBtn.textContent = 'Delete Student';
  }
}

function clearSearch() {
  state.searchQuery = '';
  els.searchInput.value = '';
  renderStudents();
  els.searchInput.focus();
}

function bindEvents() {
  els.addStudentBtn.addEventListener('click', openAddModal);
  els.emptyAddBtn.addEventListener('click', openAddModal);
  els.refreshBtn.addEventListener('click', loadStudents);
  els.retryBtn.addEventListener('click', loadStudents);
  els.feedbackClose.addEventListener('click', hideFeedback);

  els.searchInput.addEventListener('input', (event) => {
    state.searchQuery = event.target.value;
    renderStudents();
  });
  els.clearSearchBtn.addEventListener('click', clearSearch);
  els.resetSearchBtn.addEventListener('click', clearSearch);

  els.studentForm.addEventListener('submit', handleFormSubmit);
  els.modalCloseBtn.addEventListener('click', closeStudentModal);
  els.modalCancelBtn.addEventListener('click', closeStudentModal);
  els.studentModal.addEventListener('click', (event) => {
    if (event.target === els.studentModal) closeStudentModal();
  });

  els.deleteConfirmBtn.addEventListener('click', handleDeleteConfirm);
  els.deleteCloseBtn.addEventListener('click', closeDeleteModal);
  els.deleteCancelBtn.addEventListener('click', closeDeleteModal);
  els.deleteModal.addEventListener('click', (event) => {
    if (event.target === els.deleteModal) closeDeleteModal();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (!els.studentModal.classList.contains('hidden')) {
      closeStudentModal();
    } else if (!els.deleteModal.classList.contains('hidden')) {
      closeDeleteModal();
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  bindEvents();
  loadStudents();
});
