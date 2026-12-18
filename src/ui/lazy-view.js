// One download per feature. Replacing the status element (for example by
// changing tabs) cancels that render without discarding a useful download.
export function lazyView(label, load) {
  let pending, render;
  function prepare() {
    if (!pending) {
      pending = load();
      pending.then(
        (ready) => {
          render = ready;
        },
        () => {
          pending = undefined;
        }
      );
    }
    return pending;
  }
  function show(target, ...args) {
    if (render) return render(...args);
    const status = document.createElement('div');
    status.className = 'viewStatus';
    status.setAttribute('role', 'status');
    status.textContent = 'Loading ' + label + '…';
    target.replaceChildren(status);
    prepare().then(
      () => {
        if (!status.isConnected) return;
        status.remove();
        if (!target.hidden) render(...args);
      },
      () => {
        if (!status.isConnected) return;
        status.textContent = 'Could not load ' + label + '. ';
        const retry = document.createElement('button');
        retry.className = 'textBtn';
        retry.textContent = 'Retry';
        retry.onclick = () => show(target, ...args);
        status.append(retry);
      }
    );
  }
  show.prepare = prepare;
  return show;
}

// A deliberate hover or keyboard focus can overlap the first round trip
// with the user's decision. A quick pass, touch or data-saver visit waits
// for the click. Loading a module never opens a view or scans storage.
export function onIntent(button, prepare) {
  if (navigator.connection?.saveData) return;
  let timer;
  button.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse') timer = setTimeout(prepare, 65);
  });
  for (const event of ['pointerleave', 'pointerdown'])
    button.addEventListener(event, () => clearTimeout(timer));
  button.addEventListener('focus', () => {
    if (button.matches(':focus-visible')) prepare();
  });
}
