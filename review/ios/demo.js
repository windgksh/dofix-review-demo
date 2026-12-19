fetch('ReceiptRoute.swift').then(res => res.text()).then(src => {
  document.querySelector('#code').textContent = src.split('\n').filter(line => line.includes('return .')).map(line => line.trim()).join('\n');
});
