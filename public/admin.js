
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
    throw new Error('Сервер вернул неправильный ответ: ' + text.slice(0, 100));
  }

  if (!r.ok) {
    throw new Error(data.error || `Ошибка сервера: ${r.status}`);
  }

  return data;
}

function showDashboard(authenticated) {
  $('#loginPanel').classList.toggle('admin-hidden', authenticated);
  $('#dashboard').classList.toggle('admin-hidden', !authenticated);
}

async function loadProducts() {
  const rows = await api('/api/admin/products');

  $('#productsBody').innerHTML = rows.map(p => `
    <tr>
      <td>${p.name_ru} / ${p.name_kz}</td>
      <td>${money(p.price)}</td>
      <td>${p.category}</td>
      <td>
        <button data-delete="${p.id}">Удалить</button>
      </td>
    </tr>
  `).join('');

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

async function loadOrders() {
  const rows = await api('/api/admin/orders');

  $('#ordersBody').innerHTML = rows.map(o => {
    const items = JSON.parse(o.items);

    return `
      <tr>
        <td>${o.id}</td>
        <td>${o.customer_name}</td>
        <td>${o.phone}</td>
        <td>${money(o.total)}</td>
        <td>${items.map(x =>
          `${x.name} × ${x.quantity}`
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
  const [products, orders] = await Promise.all([
    loadProducts(),
    loadOrders()
  ]);
}

async function check() {
  const d = await api('/api/admin/me');

  showDashboard(!!d.authenticated);

  if (d.authenticated) {
    await refreshDashboard();
  }
}

$('#loginForm').onsubmit = async e => {
  e.preventDefault();

  const form = new FormData(e.target);
  const error = $('#loginError');

  error.textContent = 'Проверяем данные...';

  try {
    await api('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: form.get('username'),
        password: form.get('password')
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

$('#productForm').onsubmit = async e => {
  e.preventDefault();

  try {
    await api('/api/admin/products', {
      method: 'POST',
      body: new FormData(e.target)
    });

    e.target.reset();
    await loadProducts();
    alert('Товар добавлен!');
  } catch (err) {
    alert(err.message);
  }
};

check().catch(err => {
  $('#loginError').textContent = 'Ошибка: ' + err.message;
});
