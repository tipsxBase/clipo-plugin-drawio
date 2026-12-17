// One frame per record. Messages from an old drawing must never update its successor.
window.emptyDrawing = () =>
  '<mxfile><diagram name="Page-1"><mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/></root></mxGraphModel></diagram></mxfile>';
window.encodeDrawing = (xml) => xml;
window.decodeDrawing = (xml) => {
  if (typeof xml !== 'string' || /<!DOCTYPE/i.test(xml)) throw Error('Invalid drawing');
  const root = new DOMParser().parseFromString(xml, 'application/xml').documentElement;
  if (!['mxfile', 'mxGraphModel'].includes(root.localName) || root.querySelector('parsererror')) {
    throw Error('Invalid drawing');
  }
  return xml;
};
let releaseFrame;
window.mountEditor = (xml, change) =>
  new Promise((resolve, reject) => {
    const editor = document.getElementById('editor');
    const frame = document.createElement('iframe');
    frame.title = 'Draw.io';
    frame.style.cssText =
      'position:absolute;inset:0;border:0;width:100%;height:100%;visibility:hidden';
    frame.src = '/index.html?embed=1&proto=json&offline=1&local=1&noSaveBtn=1&noExitBtn=1&spin=1';
    let loaded = false;
    let initialized = false;
    let pending;
    let exporting;
    function render() {
      return new Promise((resolve, reject) => {
        const token = crypto.randomUUID();
        const timer = setTimeout(() => {
          exporting = null;
          reject(Error('PNG timeout'));
        }, 10000);
        exporting = {
          token,
          done: (data) => {
            clearTimeout(timer);
            exporting = null;
            resolve(data);
          },
        };
        frame.contentWindow.postMessage(
          JSON.stringify({ action: 'export', format: 'png', token }),
          '*'
        );
      });
    }
    let valid = true;
    // Commit text editing, then wait for a later reply from this same message queue.
    function synchronize() {
      if (pending) return pending.promise;
      const token = crypto.randomUUID();
      let finish;
      const promise = new Promise((resolve) => {
        finish = resolve;
      });
      const timeout = setTimeout(() => {
        pending = null;
        finish(false);
      }, 2000);
      pending = {
        token,
        promise,
        done: () => {
          clearTimeout(timeout);
          pending = null;
          finish(valid);
        },
      };
      for (const action of ['resetEditor', 'textContent']) {
        frame.contentWindow.postMessage(JSON.stringify({ action, token }), '*');
      }
      return promise;
    }
    const cleanup = () => {
      clearTimeout(timer);
      window.removeEventListener('message', receive);
      frame.remove();
    };
    const fail = () => {
      cleanup();
      reject(Error('Draw.io load failed'));
    };
    const timer = setTimeout(fail, releaseFrame ? 4200 : 12500);
    function receive(event) {
      if (event.source !== frame.contentWindow || typeof event.data !== 'string') return;
      let msg;
      try {
        msg = JSON.parse(event.data);
      } catch {
        return;
      }
      if (msg?.event === 'init' && !initialized) {
        initialized = true;
        frame.contentWindow.postMessage(JSON.stringify({ action: 'load', autosave: 1, xml }), '*');
      } else if (initialized && !loaded && msg?.event === 'load') {
        if (msg.error) return fail();
        loaded = true;
        clearTimeout(timer);
        releaseFrame?.();
        releaseFrame = cleanup;
        window.syncEditor = synchronize;
        window.renderDrawing = render;
        frame.style.visibility = 'visible';
        resolve();
      } else if (
        loaded &&
        msg?.event === 'export' &&
        exporting &&
        msg.message?.token === exporting.token
      ) {
        exporting.done(msg.data);
      } else if (loaded && (msg?.event === 'autosave' || msg?.event === 'save') && msg.xml) {
        try {
          const next = window.decodeDrawing(msg.xml);
          valid = true;
          change(next);
        } catch {
          valid = false;
          window.reportEditorError();
        }
      } else if (
        loaded &&
        msg?.event === 'textContent' &&
        pending &&
        msg.message?.token === pending.token
      ) {
        pending.done();
      }
    }
    window.addEventListener('message', receive);
    editor.append(frame);
  });
