const products = [
  ['journal', 'Linen journal', 'paper', 24],
  ['pen', 'Brass pen', 'writing', 32],
  ['memo', 'Rose memo pad', 'paper', 9],
  ['roller', 'Ink roller', 'writing', 12],
  ['planner', 'Moss planner', 'paper', 28],
  ['pencil', 'Cedar pencil', 'writing', 5]
].map(([id, name, type, price]) => ({id, name, type, price}));

const el = id => document.getElementById(id);
const money = value => '$' + value.toFixed(2);
const cart = new Map();
const saved = new Map();
const dialog = document.querySelector('dialog');
let category = 'all';
let noticeTimer;
let clearedCart = null;

function setNotice(message = '') {
  clearTimeout(noticeTimer);
  const notice = el('notice');
  notice.textContent = message;
  if (message) {
    noticeTimer = setTimeout(() => { notice.textContent = ''; }, 2200);
  }
}

window.dataLayer = [];
function log(event, lines) {
  const items = [...lines].map(([p, quantity]) => ({
    item_id: p.id, item_name: p.name, price: p.price, quantity
  }));
  const value = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  window.dataLayer.push({event, ecommerce: {currency: 'USD', value, items}});
}

function catalog() {
  const list = products.filter(p => category === 'all' || p.type === category);
  const sort = el('sort').value;
  if (sort !== 'original') list.sort((a, b) => sort === 'asc' ? a.price - b.price : b.price - a.price);
  el('products').innerHTML = list.map(p => `
    <article>
      <div class="art ${p.type} ${p.id}" aria-hidden="true"><i></i></div>
      <h3>${p.name}</h3>
      <p>${money(p.price)}</p>
      <button id="add-${p.id}" aria-label="Add to cart, ${p.name}">Add to cart</button>
    </article>`).join('');
  list.forEach(p => {
    el('add-' + p.id).onclick = () => {
      cart.set(p, (cart.get(p) || 0) + 1);
      log('add_to_cart', [[p, 1]]);
      update();
      setNotice(p.name + ' added to cart');
    };
  });
  log('view_item_list', list.map(p => [p, 1]));
}

for (const button of el('filters').children) {
  button.onclick = () => {
    category = button.id;
    for (const b of el('filters').children) b.setAttribute('aria-pressed', b === button);
    catalog();
  };
}
el('sort').onchange = catalog;

function renderLines(target, lines, parked) {
  const box = el(target);
  box.replaceChildren();
  for (const [p, q] of lines) {
    const row = document.createElement('div');
    row.className = 'line';
    row.innerHTML = `<h3>${p.name} <span>${money(p.price * q)}</span></h3>`;
    box.append(row);
    function action(id, text, fn) {
      const b = document.createElement('button');
      b.id = id + '-' + p.id;
      b.textContent = text;
      const label = id === 'plus' ? 'Increase quantity of' : id === 'minus' ? 'Decrease quantity of' : text;
      b.setAttribute('aria-label', label + ' ' + p.name + (parked ? ' from saved items' : ''));
      b.onclick = () => {
        fn();
        update();
        (el(id === 'minus' && q === 2 ? 'plus-' + p.id : b.id) || el('cart')).focus({preventScroll: true});
      };
      row.append(b);
      return b;
    }
    if (parked) {
      row.append('Qty ' + q);
      action('move', 'Move to cart', () => {
        cart.set(p, (cart.get(p) || 0) + q);
        saved.delete(p);
        log('add_to_cart', [[p, q]]);
        setNotice();
      });
    } else {
      action('minus', '−', () => {
        cart.set(p, q - 1);
        log('remove_from_cart', [[p, 1]]);
      }).disabled = q === 1;
      row.append(String(q));
      action('plus', '+', () => {
        cart.set(p, q + 1);
        log('add_to_cart', [[p, 1]]);
      });
      action('save', 'Save for later', () => {
        saved.set(p, (saved.get(p) || 0) + q);
        cart.delete(p);
        log('add_to_wishlist', [[p, q]]);
        setNotice(p.name + ' saved for later');
      });
    }
    action(parked ? 'forget' : 'remove', 'Remove', () => {
      lines.delete(p);
      if (!parked) log('remove_from_cart', [[p, q]]);
      setNotice();
    });
  }
}

function update() {
  el('count').textContent = [...cart.values()].reduce((sum, q) => sum + q, 0);
  renderLines('items', cart, false);
  renderLines('saved-items', saved, true);
  el('saved').hidden = !saved.size;
  el('summary').hidden = !cart.size;
  if (cart.size) {
    // A new cart or a completed undo consumes the previous clear.
    clearedCart = null;
  } else {
    el('standard').checked = true;
    el('items').innerHTML = '<p>Your cart is empty.</p>';
  }
  el('undo').hidden = !clearedCart;
  const subtotal = [...cart].reduce((sum, [p, q]) => sum + p.price * q, 0);
  const delivery = subtotal >= 60 ? 0 : 5;
  el('rate').textContent = delivery ? money(delivery) : 'Free';
  el('subtotal').textContent = money(subtotal);
  el('total').textContent = money(subtotal + (el('pickup').checked ? 0 : delivery));
}

el('standard').onchange = el('pickup').onchange = update;
el('basket').onclick = () => log('view_cart', cart);
el('clear').onclick = () => {
  clearedCart = {items: new Map(cart), pickup: el('pickup').checked};
  log('remove_from_cart', cart);
  cart.clear();
  setNotice();
  update();
  el('undo').focus();
};
el('undo').onclick = () => {
  if (!clearedCart) return;
  clearedCart.items.forEach((q, p) => cart.set(p, q));
  el(clearedCart.pickup ? 'pickup' : 'standard').checked = true;
  log('add_to_cart', cart);
  update();
  el('clear').focus();
};
el('review').onclick = () => {
  log('begin_checkout', cart);
  const lines = [...cart].map(([p, q]) => `<p>${p.name} × ${q}<span>${money(p.price * q)}</span></p>`);
  el('receipt').innerHTML = lines.join('') + `
    <p>${el('pickup').checked ? 'Store pickup' : 'Standard delivery'} <span>${el('rate').textContent}</span></p>
    <p class="total">Total <span>${el('total').textContent}</span></p>`;
  dialog.showModal();
};
el('close').onclick = () => dialog.close();
catalog();
update();
