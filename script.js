const STORAGE_KEY = 'todos.v1';

const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const list = document.getElementById('todo-list');
const emptyState = document.getElementById('empty-state');
const countLabel = document.getElementById('todo-count');
const clearCompletedBtn = document.getElementById('clear-completed');
const filterButtons = document.querySelectorAll('.filter-btn');

let todos = loadTodos();
let currentFilter = 'all';

function loadTodos() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function saveTodos() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

const createId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

function addTodo(text) {
    const trimmed = text.trim();
    if (!trimmed) return;
    todos = [
        ...todos,
        { id: createId(), text: trimmed, completed: false, createdAt: Date.now() },
    ];
    saveTodos();
    render();
}

function toggleTodo(id) {
    todos = todos.map((todo) =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo
    );
    saveTodos();
    render();
}

function deleteTodo(id) {
    todos = todos.filter((todo) => todo.id !== id);
    saveTodos();
    render();
}

function clearCompleted() {
    todos = todos.filter((todo) => !todo.completed);
    saveTodos();
    render();
}

function setFilter(filter) {
    currentFilter = filter;
    filterButtons.forEach((btn) => {
        const isActive = btn.dataset.filter === filter;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });
    render();
}

function getVisibleTodos() {
    if (currentFilter === 'active') {
        return todos.filter((todo) => !todo.completed);
    }
    if (currentFilter === 'completed') {
        return todos.filter((todo) => todo.completed);
    }
    return todos;
}

function render() {
    const visible = getVisibleTodos();

    list.innerHTML = visible
        .map(
            (todo) => `
            <li class="todo-item ${todo.completed ? 'completed' : ''}" data-id="${todo.id}">
                <input
                    type="checkbox"
                    class="todo-checkbox"
                    ${todo.completed ? 'checked' : ''}
                    aria-label="Mark '${escapeHtml(todo.text)}' as ${todo.completed ? 'incomplete' : 'complete'}"
                >
                <span class="todo-text">${escapeHtml(todo.text)}</span>
                <button class="delete-btn" aria-label="Delete '${escapeHtml(todo.text)}'">×</button>
            </li>
        `
        )
        .join('');

    const remaining = todos.filter((todo) => !todo.completed).length;
    countLabel.textContent = `${remaining} ${remaining === 1 ? 'item' : 'items'} left`;

    const hasCompleted = todos.some((todo) => todo.completed);
    clearCompletedBtn.hidden = !hasCompleted;

    emptyState.hidden = visible.length > 0;
    if (visible.length === 0) {
        emptyState.textContent =
            todos.length === 0
                ? 'Nothing here yet — add your first todo above.'
                : `No ${currentFilter} todos.`;
    }
}

function escapeHtml(str) {
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

form.addEventListener('submit', (event) => {
    event.preventDefault();
    addTodo(input.value);
    input.value = '';
    input.focus();
});

list.addEventListener('click', (event) => {
    const item = event.target.closest('.todo-item');
    if (!item) return;
    const { id } = item.dataset;

    if (event.target.classList.contains('todo-checkbox')) {
        toggleTodo(id);
    } else if (event.target.classList.contains('delete-btn')) {
        deleteTodo(id);
    }
});

filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => setFilter(btn.dataset.filter));
});

clearCompletedBtn.addEventListener('click', clearCompleted);

window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY) {
        todos = loadTodos();
        render();
    }
});

render();
