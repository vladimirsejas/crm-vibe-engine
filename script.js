const STATES = [
    { id: 'novo', name: 'Novo', color: 'var(--col-novo)' },
    { id: 'contatado', name: 'Contatado', color: 'var(--col-contatado)' },
    { id: 'proposta', name: 'Proposta', color: 'var(--col-proposta)' },
    { id: 'fechado', name: 'Fechado', color: 'var(--col-fechado)' },
    { id: 'perdido', name: 'Perdido', color: 'var(--col-perdido)' }
];

let clients = [];
let draggingCard = null;

// Initial Setup
document.addEventListener('DOMContentLoaded', () => {
    initAuth();
    initCRM();
});

// --- Authentication Logic ---
function initAuth() {
    const savedPwd = localStorage.getItem('crm_password');
    const authTitle = document.getElementById('auth-title');
    const authForm = document.getElementById('auth-form');
    const togglePwdBtn = document.getElementById('toggle-pwd');
    const pwdInput = document.getElementById('password');
    
    // Check if keep logged in is active
    const keepLogged = localStorage.getItem('crm_keep_logged');
    if (keepLogged === 'true' && savedPwd) {
        showView('crm-view');
        return;
    }

    if (!savedPwd) {
        authTitle.textContent = 'Crie uma senha de acesso';
        document.getElementById('keep-logged-group').classList.add('hidden');
    }

    // Toggle password visibility
    togglePwdBtn.addEventListener('click', () => {
        const type = pwdInput.type === 'password' ? 'text' : 'password';
        pwdInput.type = type;
        togglePwdBtn.innerHTML = type === 'password' ? '<i class="fa-regular fa-eye"></i>' : '<i class="fa-regular fa-eye-slash"></i>';
    });

    authForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const pwd = pwdInput.value;
        const errorEl = document.getElementById('auth-error');
        
        if (!savedPwd) {
            // First time setup
            localStorage.setItem('crm_password', pwd);
            showView('crm-view');
        } else {
            // Login
            if (pwd === savedPwd) {
                const keep = document.getElementById('keep-logged').checked;
                if (keep) {
                    localStorage.setItem('crm_keep_logged', 'true');
                }
                showView('crm-view');
                errorEl.classList.add('hidden');
            } else {
                errorEl.classList.remove('hidden');
            }
        }
        pwdInput.value = '';
    });

    // Logout
    document.getElementById('logout-btn').addEventListener('click', () => {
        localStorage.removeItem('crm_keep_logged');
        showView('auth-view');
    });

    // Change Password
    document.getElementById('change-pwd-btn').addEventListener('click', () => {
        document.getElementById('password-modal').classList.remove('hidden');
    });

    document.getElementById('change-pwd-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const currentPwd = document.getElementById('current-pwd').value;
        const newPwd = document.getElementById('new-pwd').value;
        const errorEl = document.getElementById('change-pwd-error');
        const savedPwd = localStorage.getItem('crm_password');

        if (currentPwd === savedPwd) {
            localStorage.setItem('crm_password', newPwd);
            closeModals();
            document.getElementById('change-pwd-form').reset();
            errorEl.classList.add('hidden');
            alert('Senha alterada com sucesso!');
        } else {
            errorEl.classList.remove('hidden');
        }
    });
}

function showView(viewId) {
    document.querySelectorAll('.view-container').forEach(el => el.classList.add('hidden'));
    document.getElementById(viewId).classList.remove('hidden');
    if (viewId === 'crm-view') {
        renderBoard();
    }
}

// --- CRM Logic ---
function initCRM() {
    loadClients();
    setupBoard();
    setupEventListeners();
}

function loadClients() {
    const saved = localStorage.getItem('crm_clients');
    if (saved) {
        clients = JSON.parse(saved);
    }
}

function saveClients() {
    localStorage.setItem('crm_clients', JSON.stringify(clients));
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function setupBoard() {
    const board = document.getElementById('board');
    board.innerHTML = '';

    STATES.forEach(state => {
        const col = document.createElement('div');
        col.className = 'column';
        col.style.setProperty('--col-color', state.color);
        
        col.innerHTML = `
            <div class="column-header">
                <span class="column-title">${state.name}</span>
                <span class="column-count" id="count-${state.id}">0</span>
            </div>
            <div class="column-cards" data-state="${state.id}"></div>
        `;

        board.appendChild(col);
    });

    setupDragAndDrop();
    renderBoard();
}

function renderBoard(searchTerm = '', filterState = 'all') {
    // Clear all columns
    document.querySelectorAll('.column-cards').forEach(col => col.innerHTML = '');
    
    // Reset counts
    const counts = {};
    STATES.forEach(s => counts[s.id] = 0);

    const term = searchTerm.toLowerCase();

    clients.forEach(client => {
        if (filterState !== 'all' && client.state !== filterState) return;
        
        if (term && !client.name.toLowerCase().includes(term) && !(client.company && client.company.toLowerCase().includes(term))) {
            return;
        }

        const card = createCard(client);
        const col = document.querySelector(`.column-cards[data-state="${client.state}"]`);
        if (col) {
            col.appendChild(card);
            counts[client.state]++;
        }
    });

    // Update counters
    STATES.forEach(s => {
        const countEl = document.getElementById(`count-${s.id}`);
        if(countEl) countEl.textContent = counts[s.id];
    });

    addCardEventListeners();
}

function createCard(client) {
    const div = document.createElement('div');
    div.className = 'card';
    div.draggable = true;
    div.dataset.id = client.id;

    let companyHtml = client.company ? `<div class="card-company"><i class="fa-regular fa-building"></i> ${client.company}</div>` : '';
    let phoneHtml = client.phone ? `<div class="contact-item"><i class="fa-brands fa-whatsapp"></i> ${client.phone}</div>` : '';
    let emailHtml = client.email ? `<div class="contact-item"><i class="fa-regular fa-envelope"></i> ${client.email}</div>` : '';

    div.innerHTML = `
        <div class="card-header">
            <div class="card-title">${client.name}</div>
            <div class="card-actions">
                <button class="card-btn edit" data-id="${client.id}" title="Editar"><i class="fa-solid fa-pen"></i></button>
                <button class="card-btn delete" data-id="${client.id}" title="Excluir"><i class="fa-solid fa-trash"></i></button>
            </div>
        </div>
        ${companyHtml}
        <div class="card-contact">
            ${phoneHtml}
            ${emailHtml}
        </div>
    `;

    return div;
}

// --- Specific Action Event Listeners ---
let clientToDelete = null;

function setupEventListeners() {
    // Modals generic close
    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', closeModals);
    });

    // Add Client
    document.getElementById('add-client-btn').addEventListener('click', () => {
        document.getElementById('client-form').reset();
        document.getElementById('client-id').value = '';
        document.getElementById('modal-title').textContent = 'Novo Cliente';
        document.getElementById('client-modal').classList.remove('hidden');
    });

    // Client Form Submit
    document.getElementById('client-form').addEventListener('submit', (e) => {
        e.preventDefault();
        
        const id = document.getElementById('client-id').value;
        const clientData = {
            id: id || generateId(),
            name: document.getElementById('client-name').value,
            company: document.getElementById('client-company').value,
            state: document.getElementById('client-state').value,
            phone: document.getElementById('client-phone').value,
            email: document.getElementById('client-email').value,
            notes: document.getElementById('client-notes').value,
            createdAt: id ? clients.find(c => c.id === id).createdAt : new Date().toISOString()
        };

        if (id) {
            const index = clients.findIndex(c => c.id === id);
            clients[index] = clientData;
        } else {
            clients.push(clientData);
        }

        saveClients();
        renderBoard(document.getElementById('search-input').value, document.getElementById('filter-state').value);
        closeModals();
    });

    // Delete Confirm
    document.getElementById('confirm-delete').addEventListener('click', () => {
        if (clientToDelete) {
            clients = clients.filter(c => c.id !== clientToDelete);
            saveClients();
            renderBoard(document.getElementById('search-input').value, document.getElementById('filter-state').value);
            closeModals();
            clientToDelete = null;
        }
    });

    // Search and Filter
    document.getElementById('search-input').addEventListener('input', (e) => {
        renderBoard(e.target.value, document.getElementById('filter-state').value);
    });

    document.getElementById('filter-state').addEventListener('change', (e) => {
        renderBoard(document.getElementById('search-input').value, e.target.value);
    });

    // Export
    document.getElementById('export-btn').addEventListener('click', () => {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(clients, null, 2));
        const downloadAnchorNode = document.createElement('a');
        downloadAnchorNode.setAttribute("href",     dataStr);
        downloadAnchorNode.setAttribute("download", "frutaria_vladi_crm.json");
        document.body.appendChild(downloadAnchorNode);
        downloadAnchorNode.click();
        downloadAnchorNode.remove();
    });

    // Import
    const importBtn = document.getElementById('import-btn');
    const importFile = document.getElementById('import-file');
    
    importBtn.addEventListener('click', () => {
        importFile.click();
    });

    importFile.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = function(e) {
            try {
                const imported = JSON.parse(e.target.result);
                if (Array.isArray(imported)) {
                    // Basic validation
                    const validClients = imported.filter(c => c.id && c.name && c.state);
                    if (validClients.length > 0) {
                        clients = [...clients, ...validClients];
                        // Removing duplicates by id just in case
                        clients = Array.from(new Map(clients.map(item => [item.id, item])).values());
                        saveClients();
                        renderBoard(document.getElementById('search-input').value, document.getElementById('filter-state').value);
                        alert(`${validClients.length} clientes importados com sucesso!`);
                    } else {
                        alert('Nenhum cliente válido encontrado no arquivo.');
                    }
                }
            } catch (error) {
                alert('Erro ao ler arquivo. Formato inválido.');
            }
        };
        reader.readAsText(file);
        // Reset file input
        importFile.value = '';
    });
}

function addCardEventListeners() {
    // Edit buttons
    document.querySelectorAll('.card-btn.edit').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = e.currentTarget.dataset.id;
            const client = clients.find(c => c.id === id);
            if (client) {
                document.getElementById('client-id').value = client.id;
                document.getElementById('client-name').value = client.name;
                document.getElementById('client-company').value = client.company || '';
                document.getElementById('client-state').value = client.state;
                document.getElementById('client-phone').value = client.phone || '';
                document.getElementById('client-email').value = client.email || '';
                document.getElementById('client-notes').value = client.notes || '';
                
                document.getElementById('modal-title').textContent = 'Editar Cliente';
                document.getElementById('client-modal').classList.remove('hidden');
            }
        });
    });

    // Delete buttons
    document.querySelectorAll('.card-btn.delete').forEach(btn => {
        btn.addEventListener('click', (e) => {
            clientToDelete = e.currentTarget.dataset.id;
            document.getElementById('delete-modal').classList.remove('hidden');
        });
    });
}

function closeModals() {
    document.querySelectorAll('.modal-overlay').forEach(el => el.classList.add('hidden'));
}

// --- Drag and Drop Logic ---
function setupDragAndDrop() {
    const board = document.getElementById('board');
    
    board.addEventListener('dragstart', e => {
        if (e.target.classList.contains('card')) {
            draggingCard = e.target;
            setTimeout(() => {
                e.target.classList.add('dragging');
            }, 0);
        }
    });

    board.addEventListener('dragend', e => {
        if (e.target.classList.contains('card')) {
            e.target.classList.remove('dragging');
            draggingCard = null;
            
            // Clean up drag-over classes
            document.querySelectorAll('.column-cards').forEach(col => {
                col.classList.remove('drag-over');
            });
        }
    });

    board.addEventListener('dragover', e => {
        e.preventDefault(); // Necessary to allow dropping
        
        const columnCards = e.target.closest('.column-cards');
        if (columnCards) {
            columnCards.classList.add('drag-over');
            const afterElement = getDragAfterElement(columnCards, e.clientY);
            if (draggingCard) {
                if (afterElement == null) {
                    columnCards.appendChild(draggingCard);
                } else {
                    columnCards.insertBefore(draggingCard, afterElement);
                }
            }
        }
    });

    board.addEventListener('dragleave', e => {
        const columnCards = e.target.closest('.column-cards');
        if (columnCards) {
            columnCards.classList.remove('drag-over');
        }
    });

    board.addEventListener('drop', e => {
        e.preventDefault();
        const columnCards = e.target.closest('.column-cards');
        
        if (columnCards && draggingCard) {
            columnCards.classList.remove('drag-over');
            const newState = columnCards.dataset.state;
            const cardId = draggingCard.dataset.id;
            
            // Update client data
            const clientIndex = clients.findIndex(c => c.id === cardId);
            if (clientIndex !== -1 && clients[clientIndex].state !== newState) {
                clients[clientIndex].state = newState;
                saveClients();
                renderBoard(document.getElementById('search-input').value, document.getElementById('filter-state').value);
            }
        }
    });
}

function getDragAfterElement(container, y) {
    const draggableElements = [...container.querySelectorAll('.card:not(.dragging)')];

    return draggableElements.reduce((closest, child) => {
        const box = child.getBoundingClientRect();
        // Distance from the mouse ptr to the center of the element
        const offset = y - box.top - box.height / 2;
        
        if (offset < 0 && offset > closest.offset) {
            return { offset: offset, element: child };
        } else {
            return closest;
        }
    }, { offset: Number.NEGATIVE_INFINITY }).element;
}
