api.controller = function ($location, $scope, $timeout) {
  'use strict';
  var c = this;

  c.messages = [];   // [{ role: 'user'|'assistant', content: '...' }]
  c.draft = '';      // bound to the chat input
  c.vkInput = '';    // bound to the virtual-key input
  c.sending = false;

  // ---- OAuth redirect handling --------------------------------------------
  // After the user authorizes, ServiceNow returns to this page with ?code&state.
  // Read the code, post it to the server for exchange, then clean the URL so a
  // refresh doesn't re-trigger the exchange.
  function readQueryParam(name) {
    try {
      var search = ($location && $location.search && $location.search()) || {};
      if (search[name]) return search[name];
    } catch (e) { /* fall through to window.location */ }
    var match = new RegExp('[?&]' + name + '=([^&]*)').exec(window.location.search || '');
    return match ? decodeURIComponent(match[1].replace(/\+/g, ' ')) : null;
  }

  function cleanUrl() {
    if (window.history && window.history.replaceState) {
      var clean = window.location.pathname + (window.location.hash || '');
      // Preserve the portal page id if it was in the query string.
      var idMatch = /[?&]id=([^&]*)/.exec(window.location.search || '');
      if (idMatch) clean = window.location.pathname + '?id=' + idMatch[1] + (window.location.hash || '');
      window.history.replaceState({}, document.title, clean);
    }
  }

  (function initOAuth() {
    var code = readQueryParam('code');
    if (code && c.data && c.data.needsAuth) {
      c.server.update({ action: 'exchange_code', code: code }).then(function () {
        cleanUrl();
      });
    }
  })();

  // ---- Actions -------------------------------------------------------------
  c.authorize = function () {
    if (c.data && c.data.authorizeUrl) {
      window.location.href = c.data.authorizeUrl;
    }
  };

  c.saveVirtualKey = function () {
    if (!c.vkInput) return;
    c.server.update({ action: 'save_virtual_key', virtual_key: c.vkInput }).then(function () {
      c.vkInput = '';
    });
  };

  c.sendMessage = function () {
    var text = (c.draft || '').trim();
    if (!text || c.sending) return;

    c.messages.push({ role: 'user', content: text });
    c.draft = '';

    var assistant = { role: 'assistant', content: '' };
    c.messages.push(assistant);
    c.sending = true;

    var payload = {
      model: 'claude',
      stream: true,
      messages: c.messages.slice(0, -1).map(function (m) {
        return { role: m.role, content: m.content };
      }),
    };

    fetch(c.data.litellmUrl + '/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + c.data.accessToken,
        'X-SN-Token': c.data.accessToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    }).then(function (resp) {
      if (!resp.ok || !resp.body) {
        return resp.text().then(function (t) {
          throw new Error('chat request failed (' + resp.status + '): ' + t);
        });
      }
      return streamSse(resp.body, assistant);
    }).catch(function (err) {
      $timeout(function () {
        assistant.content = (assistant.content || '') + '\n[error] ' + (err && err.message ? err.message : String(err));
        c.sending = false;
      });
    }).then(function () {
      $timeout(function () { c.sending = false; });
    });
  };

  // ---- SSE parsing ---------------------------------------------------------
  // Read the ReadableStream, split on SSE event boundaries, parse `data:` lines
  // as OpenAI-style chat completion chunks, and append the delta text.
  function streamSse(body, assistant) {
    var reader = body.getReader();
    var decoder = new TextDecoder('utf-8');
    var buffer = '';

    function pump() {
      return reader.read().then(function (result) {
        if (result.done) {
          flush(buffer);
          return;
        }
        buffer += decoder.decode(result.value, { stream: true });
        var parts = buffer.split('\n\n');
        buffer = parts.pop(); // keep the trailing partial event
        parts.forEach(handleEvent);
        return pump();
      });
    }

    function flush(remainder) {
      if (remainder) handleEvent(remainder);
    }

    function handleEvent(chunk) {
      chunk.split('\n').forEach(function (line) {
        line = line.trim();
        if (line.indexOf('data:') !== 0) return;
        var dataStr = line.slice(5).trim();
        if (!dataStr || dataStr === '[DONE]') return;
        try {
          var json = JSON.parse(dataStr);
          var delta =
            json.choices &&
            json.choices[0] &&
            json.choices[0].delta &&
            json.choices[0].delta.content;
          if (delta) {
            $timeout(function () { assistant.content += delta; });
          }
        } catch (e) { /* ignore non-JSON keepalive lines */ }
      });
    }

    return pump();
  }
};
