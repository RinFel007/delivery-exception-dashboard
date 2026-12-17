'use strict';

document.addEventListener('DOMContentLoaded', function () {
  const form = document.querySelector('#exception-form');
  const tableBody = document.querySelector('#exceptions-body');
  const typeFilter = document.querySelector('#type-filter');
  const statusFilter = document.querySelector('#status-filter');
  const clearFiltersButton = document.querySelector('#clear-filters');
  const feedback = document.querySelector('#form-feedback');

  const totalCount = document.querySelector('#total-count');
  const openCount = document.querySelector('#open-count');
  const resolvedCount = document.querySelector('#resolved-count');
  const recordCount = document.querySelector('#record-count');
  const visibleCount = document.querySelector('#visible-count');

  // Records live in memory for the current browser session only.
  const exceptions = [];
  let nextRecordId = 1;

  function makeElement(tagName, className, text) {
    const element = document.createElement(tagName);
    if (className) element.classList.add(className);
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function updateSummary() {
    const open = exceptions.filter(function (item) {
      return item.status === 'Open';
    }).length;
    const resolved = exceptions.length - open;

    totalCount.textContent = String(exceptions.length);
    openCount.textContent = String(open);
    resolvedCount.textContent = String(resolved);
    recordCount.textContent = exceptions.length + (exceptions.length === 1 ? ' record' : ' records');
  }

  function makeBadge(label, className) {
    return makeElement('span', className, label);
  }

  function createActionButton(label, action, extraClass, disabled) {
    const button = makeElement('button', 'action-button', label);
    button.type = 'button';
    button.dataset.action = action;
    if (extraClass) button.classList.add(extraClass);
    button.disabled = Boolean(disabled);
    return button;
  }

  function createExceptionRow(item) {
    const row = document.createElement('tr');
    row.dataset.recordId = String(item.recordId);
    if (item.status === 'Resolved') row.classList.add('resolved-row');

    const deliveryCell = makeElement('td', 'delivery-cell', item.deliveryId);
    const customerCell = makeElement('td', 'customer-cell');
    customerCell.appendChild(makeElement('span', '', item.customerName));

    if (item.notes) {
      const note = makeElement('span', 'customer-note', item.notes);
      note.title = item.notes;
      customerCell.appendChild(note);
    }

    const typeCell = makeElement('td', '', item.issueType);
    const priorityCell = document.createElement('td');
    const priorityClass = 'priority-' + item.priority.toLowerCase();
    priorityCell.appendChild(makeBadge(item.priority, 'priority-badge'));
    priorityCell.firstElementChild.classList.add(priorityClass);

    const statusCell = document.createElement('td');
    const statusClass = item.status === 'Resolved' ? 'status-resolved' : 'status-open';
    statusCell.appendChild(makeBadge(item.status, 'status-badge'));
    statusCell.firstElementChild.classList.add(statusClass);

    const actionsCell = document.createElement('td');
    const actionGroup = makeElement('div', 'action-group');
    actionGroup.appendChild(createActionButton(
      'Resolve', 'resolve', 'resolve-button', item.status === 'Resolved'
    ));
    actionGroup.appendChild(createActionButton('Delete', 'delete', 'delete-button', false));
    actionsCell.appendChild(actionGroup);

    row.appendChild(deliveryCell);
    row.appendChild(customerCell);
    row.appendChild(typeCell);
    row.appendChild(priorityCell);
    row.appendChild(statusCell);
    row.appendChild(actionsCell);

    return row;
  }

  function showEmptyState(message) {
    const row = makeElement('tr', 'empty-row');
    const cell = document.createElement('td');
    cell.colSpan = 6;
    const state = makeElement('div', 'empty-state');
    state.appendChild(makeElement('span', 'empty-icon', '≡'));
    state.appendChild(makeElement('strong', '', message));
    state.appendChild(makeElement('span', '', 'Try changing the filters or report a new delivery issue.'));
    cell.appendChild(state);
    row.appendChild(cell);
    tableBody.appendChild(row);
  }

  function renderExceptions() {
    tableBody.replaceChildren();

    if (exceptions.length === 0) {
      showEmptyState('No exceptions reported yet');
      visibleCount.textContent = 'Showing 0 of 0 records';
      updateSummary();
      return;
    }

    const selectedType = typeFilter.value;
    const selectedStatus = statusFilter.value;
    let visible = 0;

    exceptions.forEach(function (item) {
      const matchesType = selectedType === 'all' || item.issueType === selectedType;
      const matchesStatus = selectedStatus === 'all' || item.status === selectedStatus;
      if (matchesType && matchesStatus) {
        tableBody.appendChild(createExceptionRow(item));
        visible += 1;
      }
    });

    if (visible === 0) {
      showEmptyState('No matching exceptions');
    }

    visibleCount.textContent = 'Showing ' + visible + ' of ' + exceptions.length + ' records';
    updateSummary();
  }

  function clearFeedback() {
    feedback.textContent = '';
    feedback.classList.remove('error');
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    clearFeedback();

    if (!form.reportValidity()) return;

    const deliveryId = document.querySelector('#delivery-id').value.trim();
    const customerName = document.querySelector('#customer-name').value.trim();
    const issueType = document.querySelector('#issue-type').value;
    const priorityInput = form.querySelector('input[name="priority"]:checked');
    const notes = document.querySelector('#notes').value.trim();

    if (!deliveryId || !customerName || !issueType || !priorityInput) {
      feedback.textContent = 'Please complete all required fields.';
      feedback.classList.add('error');
      return;
    }

    const newException = {
      recordId: nextRecordId,
      deliveryId: deliveryId,
      customerName: customerName,
      issueType: issueType,
      priority: priorityInput.value,
      notes: notes,
      status: 'Open'
    };

    nextRecordId += 1;
    exceptions.unshift(newException);
    form.reset();
    typeFilter.value = 'all';
    statusFilter.value = 'all';
    renderExceptions();

    feedback.textContent = 'Exception ' + newException.deliveryId + ' added successfully.';
    document.querySelector('#delivery-id').focus();
  });

  tableBody.addEventListener('click', function (event) {
    const button = event.target.closest('button[data-action]');
    if (!button || button.disabled) return;

    const row = button.closest('tr[data-record-id]');
    if (!row) return;

    const recordId = Number(row.dataset.recordId);
    const recordIndex = exceptions.findIndex(function (item) {
      return item.recordId === recordId;
    });
    if (recordIndex === -1) return;

    const action = button.dataset.action;

    if (action === 'resolve') {
      exceptions[recordIndex].status = 'Resolved';
      renderExceptions();
    } else if (action === 'delete') {
      const deliveryId = exceptions[recordIndex].deliveryId;
      const confirmed = window.confirm('Delete the exception for delivery ' + deliveryId + '? This cannot be undone.');
      if (confirmed) {
        exceptions.splice(recordIndex, 1);
        renderExceptions();
      }
    }
  });

  typeFilter.addEventListener('change', renderExceptions);
  statusFilter.addEventListener('change', renderExceptions);

  clearFiltersButton.addEventListener('click', function () {
    typeFilter.value = 'all';
    statusFilter.value = 'all';
    renderExceptions();
  });

  renderExceptions();
});
