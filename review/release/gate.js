'use strict';

const builds = {
  418: [true, false, true, true],
  419: [true, true, true, true],
  420: [true, true, true, false],
  421: [false, false, false, true],
};
const jobs = [
  { name: 'Compile', required: true },
  { name: 'Integration tests', required: true },
  { name: 'Browser tests', required: true },
  { name: 'Generate docs', required: false },
];

function isReady(required) {
  return required.length > 0 && required.every(job => job.passed);
}

const build = document.querySelector('#build');
const checks = document.querySelector('#checks');
const result = document.querySelector('#result');
const decision = document.querySelector('#decision');
const summary = document.querySelector('#summary');

function currentJobs() {
  return jobs.map((job, i) => ({ ...job, passed: builds[build.value][i] }));
}

function renderBuild() {
  checks.replaceChildren();
  for (const job of currentJobs()) {
    const row = document.createElement('li');
    const label = document.createElement('span');
    label.textContent = job.name;
    const type = document.createElement('small');
    type.textContent = job.required ? 'Required' : 'Optional';
    label.append(type);
    const status = document.createElement('b');
    status.textContent = job.passed ? 'Passed' : 'Failed';
    status.classList.toggle('failed', !job.passed);
    row.append(label, status);
    checks.append(row);
  }
  delete result.dataset.ready;
  summary.textContent = '';
  decision.textContent = 'Not checked';
}

function checkReadiness() {
  const required = currentJobs().filter(job => job.required);
  const failed = required.filter(job => !job.passed).length;
  summary.textContent = failed === 0 ? 'All required checks passed'
    : failed + ' required check' + (failed === 1 ? '' : 's') + ' failed';
  const ready = isReady(required);
  result.dataset.ready = String(ready);
  decision.textContent = ready ? 'Ready to ship' : 'Release blocked';
}

build.addEventListener('change', renderBuild);
document.querySelector('#run').addEventListener('click', checkReadiness);
renderBuild();
