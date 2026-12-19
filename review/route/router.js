function showScreen(name) {
  const payment = name === 'payment';
  document.querySelector('#screen-title').textContent = payment ? 'Payment' : 'Shopping cart';
  document.querySelector('#step').textContent = payment ? 'Review your payment method.' : 'Three items are ready to order.';
}
document.querySelector('#continue').onclick = () => {
  showScreen("payment");
};
