
const $ = s => document.querySelector(s);
const money = n => `${Number(n).toLocaleString('ru-RU')} ₸`;

async function api(url, opts = {}) {
  const r = await fetch(url, {
    credentials: 'same-origin',
    ...opts
  });

  const text = await r.text();
  let data;

  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Ошибка ответа сервера: ' + text.slice(0, 100));
  }

  if (!r.ok) throw new Error(data.error || `Ошибка ${r.status}`);
  return data;
}

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[c]);
}

function showDashboard(authenticated) {
  $('#loginPanel').classList.toggle('admin-hidden', authenticated);
  $('#dashboard').classList.toggle('admin-hidden', !authenticated);
}

async function loadProducts() {
  const rows = await api('/api/admin/products');

  $('#productsBody').innerHTML = rows.map(p => `
    <tr>
      <td>
        <strong>${escapeHTML(p.name_ru)}</strong><br>
        ${escapeHTML(p.name_kz)}
      </td>
      <td>${money(p.price)}</td>
      <td>${escapeHTML(p.category)}</td>
      <td>${Number(p.available) ? 'В наличии' : 'Нет в наличии'}</td>
      <td>
        <button data-edit="${p.id}">Изменить</button>
        <button data-delete="${p.id}">Удалить</button>
      </td>
    </tr>
  `).join('');

  document.querySelectorAll('[data-edit]').forEach(b => {
    b.onclick = () => editProduct(rows.find(
      p => p.id === Number(b.dataset.edit)
    ));
  });

  document.querySelectorAll('[data-delete]').forEach(b => {
    b.onclick = async () => {
      if (!confirm('Удалить товар?')) return;

      try {
        await api('/api/admin/products/' + b.dataset.delete, {
          method: 'DELETE'
        });
        await loadProducts();
      } catch (err) {
        alert(err.message);
      }
    };
  });
}

function editProduct(p) {
  if (!p) return;

  const form = $('#productForm');

  $('#editingId').value = p.id;
  form.elements.category.value = p.category;
  form.elements.price.value = p.price;
  form.elements.name_ru.value = p.name_ru;
  form.elements.name_kz.value = p.name_kz;
  form.elements.description_ru.value = p.description_ru || '';
  form.elements.description_kz.value = p.description_kz || '';
  form.elements.sort_order.value = p.sort_order || 0;
  form.elements.available.value = String(p.available);

  form.elements.image.value = '';

  $('#productSubmit').textContent = 'СОХРАНИТЬ ИЗМЕНЕНИЯ';
  $('#cancelEdit').hidden = false;

  form.scrollIntoView({ behavior: 'smooth' });
}

function resetProductForm() {
  $('#productForm').reset();
  $('#editingId').value = '';
  $('#productSubmit').textContent = 'СОХРАНИТЬ ТОВАР';
  $('#cancelEdit').hidden = true;
}

$('#cancelEdit').onclick = resetProductForm;

$('#productForm').onsubmit = async e => {
  e.preventDefault();

  const id = $('#editingId').value;
  const editing = Boolean(id);
  const url = editing
    ? '/api/admin/products/' + id
    : '/api/admin/products';

  try {
    await api(url, {
      method: editing ? 'PUT' : 'POST',
      body: new FormData(e.target)
    });

    resetProductForm();
    await loadProducts();

    alert(editing ? 'Товар обновлён!' : 'Товар добавлен!');
  } catch (err) {
    alert(err.message);
  }
};

async function loadOrders() {
  const rows = await api('/api/admin/orders');

  $('#ordersBody').innerHTML = rows.map(o => {
    let items = [];

    try {
      items = JSON.parse(o.items);
    } catch {}

    return `
      <tr>
        <td>${o.id}</td>
        <td>${escapeHTML(o.customer_name)}</td>
        <td>${escapeHTML(o.phone)}</td>
        <td>${money(o.total)}</td>
        <td>${items.map(x =>
          `${escapeHTML(x.name)} × ${x.quantity}`
        ).join('<br>')}</td>
        <td>
          <select class="order-status" data-status="${o.id}">
            <option value="new" ${o.status === 'new' ? 'selected' : ''}>Новый</option>
            <option value="processing" ${o.status === 'processing' ? 'selected' : ''}>В работе</option>
            <option value="done" ${o.status === 'done' ? 'selected' : ''}>Выполнен</option>
            <option value="cancelled" ${o.status === 'cancelled' ? 'selected' : ''}>Отменён</option>
          </select>
        </td>
      </tr>
    `;
  }).join('');

  document.querySelectorAll('[data-status]').forEach(s => {
    s.onchange = async () => {
      try {
        await api('/api/admin/orders/' + s.dataset.status, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: s.value })
        });
      } catch (err) {
        alert(err.message);
      }
    };
  });
}

async function refreshDashboard() {
  await Promise.all([loadProducts(), loadOrders()]);
}

async function check() {
  const d = await api('/api/admin/me');
  showDashboard(!!d.authenticated);

  if (d.authenticated) await refreshDashboard();
}

$('#loginForm').onsubmit = async e => {
  e.preventDefault();

  const f = new FormData(e.target);
  const error = $('#loginError');

  error.textContent = 'Проверяем данные...';

  try {
    await api('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: f.get('username'),
        password: f.get('password')
      })
    });

    await check();
    error.textContent = '';
  } catch (err) {
    error.textContent = err.message;
  }
};

$('#logout').onclick = async () => {
  try {
    await api('/api/admin/logout', { method: 'POST' });
    showDashboard(false);
  } catch (err) {
    alert(err.message);
  }
};

check().catch(err => {
  $('#loginError').textContent = 'Ошибка: ' + err.message;
});

