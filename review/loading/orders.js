const spinner = document.querySelector('#spinner');
const result = document.querySelector('#result');
document.querySelector('#load').onclick = async () => {
  result.textContent = '';
  spinner.removeAttribute('hidden');
  await new Promise(resolve => setTimeout(resolve, 350));
  result.textContent = '3 orders loaded';
  spinner.hidden = false;
};
