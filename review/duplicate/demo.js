document.querySelector('#track').onclick = () => {
  const events = [];
  track(events);
  document.querySelector('#count').textContent = events.length + (events.length === 1 ? ' event' : ' events');
  document.querySelector('#events').textContent = events.map(event => JSON.stringify(event)).join('\n\n');
};
