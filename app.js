// 待辦清單使用原生 JavaScript，資料儲存在瀏覽器的 localStorage。

const STORAGE_KEY = 'ncp-todos';

// 取得畫面上會用到的元素
const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const list = document.getElementById('todo-list');
const emptyState = document.getElementById('empty-state');
const remainingCount = document.getElementById('remaining-count');
const themeToggle = document.getElementById('theme-toggle');
const filterButtons = document.querySelectorAll('.filter-button');

// 每筆待辦包含 id、text 與 completed 欄位
let todos = loadTodos();
let currentFilter = 'all';
const themePreference = loadThemePreference();
let hasManualThemePreference = themePreference !== null;
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');

// 套用深淺色主題並更新切換按鈕
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeToggle.textContent = theme === 'dark' ? '☀️ 淺色模式' : '🌙 深色模式';
  themeToggle.setAttribute(
    'aria-label',
    theme === 'dark' ? '切換為淺色模式' : '切換為深色模式'
  );
}

// 讀取使用者儲存的主題偏好
function loadThemePreference() {
  try {
    const savedTheme = localStorage.getItem('ncp-theme');
    return savedTheme === 'light' || savedTheme === 'dark' ? savedTheme : null;
  } catch (error) {
    console.warn('讀取主題設定失敗，將使用系統色彩偏好。', error);
    return null;
  }
}

applyTheme(themePreference || (systemTheme.matches ? 'dark' : 'light'));

// 使用者手動切換主題後儲存偏好
themeToggle.addEventListener('click', () => {
  const nextTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  hasManualThemePreference = true;
  applyTheme(nextTheme);

  try {
    localStorage.setItem('ncp-theme', nextTheme);
  } catch (error) {
    console.warn('儲存主題設定失敗。', error);
  }
});

// 尚未手動選擇主題時，隨系統設定變更
systemTheme.addEventListener('change', (event) => {
  if (!hasManualThemePreference) {
    applyTheme(event.matches ? 'dark' : 'light');
  }
});

// 從 localStorage 載入待辦清單
function loadTodos() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn('讀取待辦清單失敗，將以空清單開始。', error);
    return [];
  }
}

// 將目前的待辦清單存回 localStorage
function saveTodos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

// 依照目前資料重新繪製清單
function render() {
  list.replaceChildren();

  const visibleTodos = todos.filter((todo) => {
    if (currentFilter === 'active') return !todo.completed;
    if (currentFilter === 'completed') return todo.completed;
    return true;
  });

  visibleTodos.forEach((todo) => {
    const item = document.createElement('li');
    item.className = todo.completed ? 'todo-item completed' : 'todo-item';
    item.dataset.id = todo.id;

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = todo.completed;
    checkbox.setAttribute('aria-label', `標記「${todo.text}」為完成`);

    const text = document.createElement('span');
    text.className = 'todo-text';
    text.textContent = todo.text;

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'btn-delete';
    deleteButton.textContent = '✕';
    deleteButton.setAttribute('aria-label', `刪除「${todo.text}」`);

    item.append(checkbox, text, deleteButton);
    list.append(item);
  });

  emptyState.hidden = visibleTodos.length > 0;
  if (currentFilter === 'all' && todos.length === 0) {
    emptyState.textContent = '還沒有任何待辦事項,新增一個吧!';
  } else if (currentFilter === 'active') {
    emptyState.textContent = '沒有未完成的待辦事項。';
  } else if (currentFilter === 'completed') {
    emptyState.textContent = '沒有已完成的待辦事項。';
  }
  remainingCount.textContent = `未完成:${todos.filter((todo) => !todo.completed).length} 項`;
}

// 產生待辦事項的唯一識別碼
function createId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

// 新增一筆待辦
function addTodo(text) {
  todos.push({
    id: createId(),
    text,
    completed: false,
  });
  saveTodos();
  render();
}

// 切換待辦事項的完成狀態
function toggleTodo(id) {
  todos = todos.map((todo) =>
    todo.id === id ? { ...todo, completed: !todo.completed } : todo
  );
  saveTodos();
  render();
}

// 刪除指定的待辦事項
function deleteTodo(id) {
  todos = todos.filter((todo) => todo.id !== id);
  saveTodos();
  render();
}

// 送出表單時新增待辦，空白內容不會加入
form.addEventListener('submit', (event) => {
  event.preventDefault();

  const text = input.value.trim();
  if (!text) return;

  addTodo(text);
  input.value = '';
  input.focus();
});

// 使用事件委派處理勾選與刪除
list.addEventListener('click', (event) => {
  const item = event.target.closest('.todo-item');
  if (!item) return;

  if (event.target.matches('input[type="checkbox"]')) {
    toggleTodo(item.dataset.id);
  } else if (event.target.matches('.btn-delete')) {
    deleteTodo(item.dataset.id);
  }
});

// 切換目前顯示的待辦篩選條件
filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    currentFilter = button.dataset.filter;
    filterButtons.forEach((filterButton) => {
      const isActive = filterButton === button;
      filterButton.classList.toggle('active', isActive);
      filterButton.setAttribute('aria-pressed', String(isActive));
    });
    render();
  });
});

// 頁面載入後顯示已儲存的待辦
render();
