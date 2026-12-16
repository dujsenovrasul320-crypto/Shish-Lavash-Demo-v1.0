const state={products:[],cart:{},category:'all',lang:'ru',config:{}};
const $=s=>document.querySelector(s);const money=n=>`${Number(n).toLocaleString('ru-RU')} ₸`;
const translations={ru:{menu:'Меню',about:'О нас',contacts:'Контакты',fresh:'ГОРЯЧЕЕ. СОЧНОЕ. СВЕЖЕЕ.',heroText:'Любимые донеры и пицца — приготовлены с душой и для твоего настроения.',orderNow:'СМОТРЕТЬ МЕНЮ',heroNote:'Твой вкус. Твой выбор.',ourMenu:'НАШЕ МЕНЮ',chooseTaste:'ВЫБИРАЙ СВОЙ ВКУС',menuSub:'Только позиции из меню Shish Lavash',craving:'УЖЕ ХОЧЕТСЯ?',makeOrder:'СОБЕРИ СВОЙ ЗАКАЗ',aboutUs:'О НАС',simpleDelicious:'ПРОСТО.<br><em>ВКУСНО.</em><br>С ДУШОЙ.',aboutText:'Shish Lavash — место, где можно выбрать любимую еду и заказать её в пару простых шагов.',viewMenu:'Перейти к меню ↗',findUs:'МЫ НА СВЯЗИ',letsEat:'НУ ЧТО,<br><em>БУДЕМ ЕСТЬ?</em>',orderQuestions:'ЗАКАЗЫ И ВОПРОСЫ',contactHint:'Оформи заказ через корзину — мы подготовим сообщение для WhatsApp.',yourCart:'ТВОЯ КОРЗИНА',total:'Итого',checkout:'ОФОРМИТЬ ЗАКАЗ',whatsappNote:'Заказ будет отправлен через WhatsApp.',checkoutTitle:'ОФОРМЛЕНИЕ ЗАКАЗА',yourName:'Ваше имя',phone:'Номер телефона',address:'Адрес доставки',comment:'Комментарий',sendOrder:'ОТПРАВИТЬ ЗАКАЗ',emptyCart:'Корзина пока пуста',add:'Добавить',all:'Все',doner:'Донеры',pizza:'Пицца',burgers:'Бургеры',chicken:'Чикен',snacks:'Закуски',added:'Добавлено в корзину',orderSaved:'Заказ сохранён. WhatsApp откроется для отправки сообщения.',noWhatsapp:'Номер WhatsApp ещё не настроен. Заказ сохранён в демо-системе.'},kz:{menu:'Мәзір',about:'Біз туралы',contacts:'Байланыс',fresh:'ЫСТЫҚ. ШЫРЫНДЫ. ЖАҢА.',heroText:'Сүйікті донерлер мен пицца — көңіл-күйіңіз үшін ерекше ықыласпен дайындалады.',orderNow:'МӘЗІРДІ КӨРУ',heroNote:'Сенің дәмің. Сенің таңдауың.',ourMenu:'БІЗДІҢ МӘЗІР',chooseTaste:'ӨЗ ДӘМІҢДІ ТАҢДА',menuSub:'Shish Lavash мәзіріндегі тағамдар',craving:'ТАМАҚ ЖЕГІҢ КЕЛЕ МЕ?',makeOrder:'ТАПСЫРЫСЫҢДЫ ЖИНА',aboutUs:'БІЗ ТУРАЛЫ',simpleDelicious:'ҚАРАПАЙЫМ.<br><em>ДӘМДІ.</em><br>ЫҚЫЛАСПЕН.',aboutText:'Shish Lavash — сүйікті тағамыңызды таңдап, бірнеше қадаммен тапсырыс беретін орын.',viewMenu:'Мәзірге өту ↗',findUs:'БІЗБЕН БАЙЛАНЫС',letsEat:'АЛ, ҚАНЕ,<br><em>ТАМАҚТАНАЙЫҚ!</em>',orderQuestions:'ТАПСЫРЫСТАР МЕН СҰРАҚТАР',contactHint:'Себет арқылы тапсырыс беріңіз — WhatsApp хабарламасын дайындаймыз.',yourCart:'СЕБЕТІҢІЗ',total:'Барлығы',checkout:'ТАПСЫРЫС БЕРУ',whatsappNote:'Тапсырыс WhatsApp арқылы жіберіледі.',checkoutTitle:'ТАПСЫРЫСТЫ РӘСІМДЕУ',yourName:'Атыңыз',phone:'Телефон нөмірі',address:'Жеткізу мекенжайы',comment:'Түсініктеме',sendOrder:'ТАПСЫРЫСТЫ ЖІБЕРУ',emptyCart:'Себет әзірге бос',add:'Қосу',all:'Барлығы',doner:'Донерлер',pizza:'Пицца',burgers:'Бургерлер',chicken:'Тауық еті',snacks:'Тіскебасарлар',added:'Себетке қосылды',orderSaved:'Тапсырыс сақталды. Хабарламаны жіберу үшін WhatsApp ашылады.',noWhatsapp:'WhatsApp нөмірі әлі бапталмаған. Тапсырыс демо-жүйеде сақталды.'}};
const categoryKeys=['all','doner','pizza','burgers','chicken','snacks'];
function t(k){return translations[state.lang][k]||k}function productName(p){return state.lang==='kz'?(p.name_kz||p.name_ru):p.name_ru}function productDesc(p){return state.lang==='kz'?(p.description_kz||p.description_ru):p.description_ru}
function renderCategories(){ $('#categoryTabs').innerHTML=categoryKeys.map(c=>`<button class="category-tab ${state.category===c?'active':''}" data-category="${c}">${t(c)}</button>`).join('');document.querySelectorAll('[data-category]').forEach(b=>b.onclick=()=>{state.category=b.dataset.category;renderCategories();renderProducts()}) }

function renderProducts() {
  const list = state.products.filter(
    p => state.category === 'all' || p.category === state.category
  );

  $('#productGrid').innerHTML = list.length
    ? list.map(p => {
        const image = p.image || '';
        const isPhoto =
          image.startsWith('/uploads/') ||
          image.startsWith('https://') ||
          image.startsWith('http://');

        return `
          <article class="product-card">
            <div class="product-art">
              ${isPhoto
                ? `<img src="${image}" alt="${productName(p)}"
                    loading="lazy"
                    style="width:100%;height:100%;object-fit:cover">`
                : `<span class="product-emoji">${image || '🍽️'}</span>`
              }
              <span class="product-tag">SHISH LAVASH</span>
            </div>
            <div class="product-info">
              <h3>${productName(p)}</h3>
              <p>${productDesc(p) || 'Shish Lavash'}</p>
              <div class="product-bottom">
                <span class="price">${money(p.price)}</span>
                <button class="add-btn" data-add="${p.id}"
                  aria-label="${t('add')}">+</button>
              </div>
            </div>
          </article>
        `;
      }).join('')
    : `<div class="empty">${t('emptyCart')}</div>`;

  document.querySelectorAll('[data-add]').forEach(b => {
    b.onclick = () => addToCart(Number(b.dataset.add));
  });
}

function addToCart(id){state.cart[id]=(state.cart[id]||0)+1;renderCart();$('#cartCount').textContent=Object.values(state.cart).reduce((a,b)=>a+b,0);const b=document.querySelector(`[data-add="${id}"]`);if(b){b.textContent='✓';setTimeout(()=>b.textContent='+',700)}}
function changeQty(id,delta){state.cart[id]=(state.cart[id]||0)+delta;if(state.cart[id]<=0)delete state.cart[id];renderCart();$('#cartCount').textContent=Object.values(state.cart).reduce((a,b)=>a+b,0)}
function cartData(){return Object.entries(state.cart).map(([id,quantity])=>({product:state.products.find(p=>p.id===Number(id)),quantity})).filter(x=>x.product)}
function renderCart(){const items=cartData();$('#cartItems').innerHTML=items.length?items.map(({product:p,quantity})=>`<div class="cart-row"><div><strong>${productName(p)}</strong><small>${money(p.price)} × ${quantity}</small></div><div class="qty-control"><button data-qty="${p.id}" data-delta="-1">−</button><b>${quantity}</b><button data-qty="${p.id}" data-delta="1">+</button></div></div>`).join(''):`<div class="empty">${t('emptyCart')}</div>`;document.querySelectorAll('[data-qty]').forEach(b=>b.onclick=()=>changeQty(Number(b.dataset.qty),Number(b.dataset.delta)));$('#cartTotal').textContent=money(items.reduce((s,x)=>s+x.product.price*x.quantity,0));$('#cartCount').textContent=items.reduce((s,x)=>s+x.quantity,0)}
function openCart(){ $('#cartDrawer').classList.add('open');$('#cartOverlay').classList.add('show') }function closeCart(){ $('#cartDrawer').classList.remove('open');$('#cartOverlay').classList.remove('show') }
function setLanguage(){document.documentElement.lang=state.lang;document.querySelectorAll('[data-i18n]').forEach(el=>{const k=el.dataset.i18n;if(t(k).includes('<'))el.innerHTML=t(k);else el.textContent=t(k)});$('#langToggle').textContent=state.lang==='ru'?'ҚАЗ':'РУС';renderCategories();renderProducts();renderCart()}
$('#langToggle').onclick=()=>{state.lang=state.lang==='ru'?'kz':'ru';setLanguage()};$('#openCart').onclick=openCart;$('#closeCart').onclick=closeCart;$('#cartOverlay').onclick=closeCart;$('#checkoutBtn').onclick=()=>{if(!cartData().length)return;closeCart();$('#checkoutModal').classList.add('show')};$('#closeCheckout').onclick=()=>$('#checkoutModal').classList.remove('show');$('#checkoutModal').onclick=e=>{if(e.target.id==='checkoutModal')$('#checkoutModal').classList.remove('show')};
$('#checkoutForm').onsubmit=async e=>{e.preventDefault();const form=new FormData(e.target);const payload={customerName:form.get('customerName'),phone:form.get('phone'),address:form.get('address'),comment:form.get('comment'),items:cartData().map(x=>({id:x.product.id,quantity:x.quantity}))};const btn=e.target.querySelector('button[type=submit]');btn.disabled=true;try{const r=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});const data=await r.json();if(!r.ok)throw new Error(data.error||'Ошибка');const lines=data.items.map(x=>`${x.name} × ${x.quantity} — ${money(x.price*x.quantity)}`).join('\n');const msg=`Здравствуйте! Хочу оформить заказ №${data.orderId} в Shish Lavash.\n${lines}\nИтого: ${money(data.total)}\nИмя: ${payload.customerName}\nТелефон: ${payload.phone}\nАдрес: ${payload.address}\nКомментарий: ${payload.comment}`;if(data.whatsappNumber){const number=data.whatsappNumber.replace(/\D/g,'');window.open(`https://wa.me/${number}?text=${encodeURIComponent(msg)}`,'_blank')}else{$('#checkoutMessage').textContent=t('noWhatsapp')}state.cart={};renderCart();$('#checkoutModal').classList.remove('show');e.target.reset();alert(t('orderSaved'))}catch(err){alert(err.message)}finally{btn.disabled=false}};
(async()=>{try{const [p,c]=await Promise.all([fetch('/api/products'),fetch('/api/config')]);state.products=await p.json();state.config=await c.json();renderCategories();renderProducts();renderCart();setLanguage()}catch(e){$('#productGrid').innerHTML='<div class="empty">Не удалось загрузить меню. Обновите страницу.</div>'}})();
