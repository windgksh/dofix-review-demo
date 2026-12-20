(() => {
  const storageKey = 'kaidan:reading-list';
  const pathPattern = /^\/(?:articles\/[a-z0-9]+(?:-[a-z0-9]+)*(?:\/graphic-novel)?|fiction\/serials\/[a-z0-9]+(?:-[a-z0-9]+)*)$/;
  const valid = item => item && typeof item.path==='string' && item.path.length<=240 && pathPattern.test(item.path)
    && typeof item.title==='string' && item.title.trim() && item.title.length<=420;

  function load() {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
    if (!Array.isArray(saved)) return [];
    return [...new Map(saved.filter(valid).map(item=>[item.path,item])).values()].slice(0,50);
  }

  const save = items => localStorage.setItem(storageKey,JSON.stringify(items));
  const resumeHash = item => item?.path.endsWith('/graphic-novel') && typeof item.resumePanel==='string' &&
    /^(?:[1-9]|[12][0-9]|3[0-2])$/.test(item.resumePanel) ? '#panel-'+item.resumePanel : '';

  const featured = document.querySelector('[data-feature-resume]');
  if (featured) {
    const path = featured.dataset.featureResume;
    const link = featured.querySelector('a');
    const updateFeatured = () => {
      let hash = '';
      try { hash = resumeHash(load().find(item=>item.path===path)); } catch {}
      featured.hidden = !hash;
      link.href = path+hash;
    };
    addEventListener('pageshow',updateFeatured);
    addEventListener('storage',event=>{ if (event.key===storageKey || event.key===null) updateFeatured(); });
    updateFeatured();
  }


  const control = document.querySelector('[data-reading-save]');
  if (control) {
    const item = {path:control.dataset.itemPath,title:control.dataset.itemTitle};
    if (!valid(item)) return;
    const button = control.querySelector('[data-save-toggle]');
    const status = control.querySelector('[role="status"]');
    const update = () => {
      try {
        button.textContent = load().some(entry=>entry.path===item.path) ? 'Remove from reading list' : 'Save for later';
      } catch {
        status.textContent = 'This browser could not open your reading list.';
      }
    };
    update();
    control.hidden = false;
    button.addEventListener('click',()=>{
      try {
        const current = load();
        const exists = current.some(entry=>entry.path===item.path);
        if (!exists && current.length>=50) {
          status.textContent = 'Your list has 50 items. Remove one before adding another.';
          return;
        }
        save(exists ? current.filter(entry=>entry.path!==item.path) : [item,...current]);
        update();
        status.textContent = exists ? 'Removed from your reading list.' : 'Saved to your reading list.';
      } catch {
        status.textContent = 'This browser could not save the change.';
      }
    });
    for (const place of document.querySelectorAll('[data-save-place]')) {
      const resume = place.querySelector('[data-resume-panel]');
      const readingList = place.querySelector('[data-resume-list]');
      const feedback = place.querySelector('[role="status"]');
      place.hidden = false;
      resume.addEventListener('click',()=>{
        try {
          const current = load();
          const others = current.filter(entry=>entry.path!==item.path);
          if (others.length>=50) {
            feedback.textContent = 'Your list has 50 items. Remove one before adding another.';
            return;
          }
          save([{...item,resumePanel:resume.dataset.resumePanel},...others]);
          update();
          readingList.hidden = false;
          feedback.textContent = 'Reading place saved on this browser.';
        } catch {
          feedback.textContent = 'This browser could not save your reading place.';
        }
      });
    }
    addEventListener('storage',event=>{ if (event.key===storageKey || event.key===null) update(); });
    return;
  }

  const list = document.querySelector('[data-reading-list]');
  if (!list) return;
  const status = document.querySelector('[data-reading-list-status]');
  let removeEnterHeld = false;
  let removeEnterUsed = false;
  addEventListener('keydown',event=>{
    if (event.key==='Enter' && !event.repeat && event.target instanceof Element && list.contains(event.target) && event.target.matches('button.secondary-button')) {
      removeEnterHeld = true;
      removeEnterUsed = false;
    }
  });
  addEventListener('keyup',event=>{ if (event.key==='Enter') removeEnterHeld = false; });
  list.addEventListener('click',event=>{
    if (!removeEnterHeld || event.detail || !(event.target instanceof Element) || !event.target.matches('button.secondary-button')) return;
    if (removeEnterUsed) {
      event.stopImmediatePropagation();
      return;
    }
    removeEnterUsed = true;
  },true);
  const redraw = message => {
    let items;
    try { items = load(); } catch {
      status.textContent = 'This browser could not open your reading list.';
      return;
    }
    list.replaceChildren();
    status.textContent = message || (!items.length ? 'No articles or stories saved yet.' : '');
    for (const [index,item] of items.entries()) {
      const row = document.createElement('li');
      row.className = 'saved-list-item';
      const link = document.createElement('a');
      const resume = resumeHash(item);
      link.href = item.path+resume;
      link.textContent = resume ? item.title+' · Resume reading' : item.title;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'secondary-button';
      remove.textContent = 'Remove';
      remove.setAttribute('aria-label','Remove '+item.title);
      remove.addEventListener('click',()=>{
        try {
          save(load().filter(entry=>entry.path!==item.path));
          redraw(items.length===1 ? 'Removed. Your reading list is empty.' : 'Removed from your reading list.');
          const buttons = list.querySelectorAll('button');
          (buttons[Math.min(index,buttons.length-1)] || document.querySelector('main nav a')).focus();
        } catch {
          status.textContent = 'This browser could not save the change.';
        }
      });
      row.append(link,remove);
      list.append(row);
    }
  };
  redraw();
  addEventListener('storage',event=>{ if (event.key===storageKey || event.key===null) redraw(); });
})();
