document.querySelector('#dismiss').onclick = () => {
  document.querySelector('#notice').hidden = true;
  document.querySelector('#feedback').textContent = 'Notice dismissed.';
};
