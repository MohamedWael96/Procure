// Sign-in authentication module
(function(){
  const form = document.querySelector('.signin-card');
  if(!form) return; // Only run on sign-in page
  
  const errorEl = form.querySelector('.error');
  form.addEventListener('submit', function(e){
    e.preventDefault();
    const u = document.getElementById('username').value.trim();
    const p = document.getElementById('password').value;
    if(u === 'Emam' && p === '1234'){
      localStorage.setItem('signedIn','1');
      // Redirect to home page
      window.location.href = 'index.html';
    } else {
      errorEl.textContent = 'Invalid username or password';
      // small shake animation
      form.classList.remove('shake');
      void form.offsetWidth;
      form.classList.add('shake');
    }
  });
})();

// Data management module using localStorage
(function(){
  const STORAGE_KEY = 'f1_data_records';
  const dataForm = document.getElementById('dataForm');
  const tableBody = document.getElementById('tableBody');
  const editModal = document.getElementById('editModal');
  const editForm = document.getElementById('editForm');
  const closeBtn = document.querySelector('.close');
  let currentEditId = null;

  // Initialize page
  loadAndDisplayData();
  
  // Event listeners
  dataForm.addEventListener('submit', handleAddRecord);
  editForm.addEventListener('submit', handleUpdateRecord);
  closeBtn.addEventListener('click', closeModal);
  window.addEventListener('click', function(e){
    if(e.target === editModal) closeModal();
  });

  /**
   * Load all records from localStorage and display in table
   */
  function loadAndDisplayData(){
    const records = getRecords();
    tableBody.innerHTML = '';
    
    if(records.length === 0){
      tableBody.innerHTML = '<tr><td colspan="10" style="text-align:center;padding:2rem;">No records found. Add one to get started!</td></tr>';
      return;
    }

    records.forEach(record => {
      const row = createTableRow(record);
      tableBody.appendChild(row);
    });
  }

  /**
   * Get all records from localStorage
   */
  function getRecords(){
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch(e){
      console.error('Error reading localStorage:', e);
      return [];
    }
  }

  /**
   * Save all records to localStorage
   */
  function saveRecords(records){
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    } catch(e){
      console.error('Error writing to localStorage:', e);
      alert('Failed to save data. Storage may be full.');
    }
  }

  /**
   * Generate unique ID (timestamp-based)
   */
  function generateId(){
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  /**
   * Handle form submission to add a new record
   */
  function handleAddRecord(e){
    e.preventDefault();
    
    const formData = new FormData(dataForm);
    const record = {
      id: generateId(),
      tender: formData.get('tender').trim(),
      pr: parseInt(formData.get('pr'), 10),
      date: formData.get('date'),
      po: formData.get('po').trim(),
      totalCost: parseFloat(formData.get('totalCost')),
      paymentType: formData.get('paymentType') || 'including',
      currency: formData.get('currency') || '',
      buyerName: formData.get('buyerName').trim(),
      vendorName: formData.get('vendorName').trim(),
      createdAt: new Date().toLocaleString()
    };

    // Validate PR is numeric and within range
    if(isNaN(record.pr) || record.pr < 0 || record.pr > 9999999999){
      alert('PR must be a numeric value between 0 and 9999999999');
      return;
    }

    // Validate totalCost
    if(isNaN(record.totalCost) || record.totalCost < 0){
      alert('Total Cost must be a numeric value greater than or equal to 0');
      return;
    }

    const records = getRecords();
    // Enforce unique PO (case-insensitive)
    const poLower = record.po.toLowerCase();
    if(records.some(r => (r.po||'').toLowerCase() === poLower)){
      alert('PO cannot be duplicated');
      return;
    }
    records.push(record);
    saveRecords(records);
    
    dataForm.reset();
    loadAndDisplayData();
    alert('Record added successfully!');
  }

  /**
   * Create a table row from a record object
   */
  function createTableRow(record){
    const row = document.createElement('tr');
    row.setAttribute('data-id', record.id);
    
    row.innerHTML = `
      <td>${escapeHtml(record.tender)}</td>
      <td>${record.pr.toString().padStart(10, '0')}</td>
      <td>${record.date}</td>
      <td>${escapeHtml(record.po)}</td>
      <td>${escapeHtml(record.buyerName)}</td>
      <td>${escapeHtml(record.vendorName)}</td>
      <td>${escapeHtml(record.paymentType || '')}</td>
      <td>${escapeHtml(record.currency || '')}</td>
      <td>${(record.currency ? escapeHtml(record.currency) + ' ' : '') + (record.totalCost !== undefined && !isNaN(record.totalCost) ? Number(record.totalCost).toLocaleString(undefined, {minimumFractionDigits:2, maximumFractionDigits:2}) : '')}</td>
      <td>
        <button class="btn-edit" onclick="editRecord('${record.id}')">Edit</button>
        <button class="btn-delete" onclick="deleteRecord('${record.id}')">Delete</button>
      </td>
    `;
    
    return row;
  }

  /**
   * Open edit modal and populate form with record data
   */
  window.editRecord = function(id){
    const records = getRecords();
    const record = records.find(r => r.id === id);
    
    if(!record){
      alert('Record not found');
      return;
    }

    currentEditId = id;
    document.getElementById('editTender').value = record.tender;
    document.getElementById('editPr').value = record.pr;
    document.getElementById('editDate').value = record.date;
    document.getElementById('editPo').value = record.po;
    if(document.getElementById('editPaymentType')) document.getElementById('editPaymentType').value = record.paymentType || 'including';
    if(document.getElementById('editCurrency')) document.getElementById('editCurrency').value = record.currency || '';
    if(document.getElementById('editTotalCost')) document.getElementById('editTotalCost').value = record.totalCost !== undefined ? record.totalCost : '';
    document.getElementById('editBuyerName').value = record.buyerName;
    document.getElementById('editVendorName').value = record.vendorName;
    
    editModal.style.display = 'block';
  };

  /**
   * Handle update form submission
   */
  function handleUpdateRecord(e){
    e.preventDefault();
    
    if(!currentEditId){
      alert('No record selected for editing');
      return;
    }

    const records = getRecords();
    const recordIndex = records.findIndex(r => r.id === currentEditId);
    
    if(recordIndex === -1){
      alert('Record not found');
      return;
    }

    const formData = new FormData(editForm);
    const pr = parseInt(formData.get('pr'), 10);
    const totalCost = parseFloat(formData.get('totalCost'));

    if(isNaN(pr) || pr < 0 || pr > 9999999999){
      alert('PR must be a numeric value between 0 and 9999999999');
      return;
    }

    if(isNaN(totalCost) || totalCost < 0){
      alert('Total Cost must be a numeric value greater than or equal to 0');
      return;
    }

    const newPo = formData.get('po').trim();
    // Check duplicate PO against other records
    if(records.some(r => r.id !== currentEditId && (r.po||'').toLowerCase() === newPo.toLowerCase())){
      alert('PO cannot be duplicated');
      return;
    }

    records[recordIndex] = {
      ...records[recordIndex],
      tender: formData.get('tender').trim(),
      pr: pr,
      date: formData.get('date'),
      po: newPo,
      totalCost: totalCost,
      paymentType: formData.get('paymentType') || 'including',
      currency: formData.get('currency') || '',
      buyerName: formData.get('buyerName').trim(),
      vendorName: formData.get('vendorName').trim(),
      updatedAt: new Date().toLocaleString()
    };

    saveRecords(records);
    closeModal();
    loadAndDisplayData();
    alert('Record updated successfully!');
  }

  /**
   * Delete a record by ID
   */
  window.deleteRecord = function(id){
    if(!confirm('Are you sure you want to delete this record?')){
      return;
    }

    const records = getRecords();
    const filtered = records.filter(r => r.id !== id);
    saveRecords(filtered);
    loadAndDisplayData();
    alert('Record deleted successfully!');
  };

  /**
   * Close the edit modal
   */
  function closeModal(){
    editModal.style.display = 'none';
    currentEditId = null;
    editForm.reset();
  }

  /**
   * Escape HTML to prevent XSS
   */
  function escapeHtml(text){
    const map = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
  }
})();