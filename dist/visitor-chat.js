(() => {
  const button = document.getElementById('ngVisitorChatOpen');
  const mobile = navigator.userAgentData?.mobile || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
    || (/^Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
  const dialog = document.getElementById('ngVisitorChat');
  if (mobile) {
    document.querySelector('.design-logo').after(button);
    dialog.classList.add('mobile-visitor-chat');
  }
  button.hidden = false;
  const list = document.getElementById('ngVisitorChatMessages');
  const status = document.getElementById('ngVisitorChatStatus');
  const input = document.getElementById('ngVisitorChatText');
  const form = document.getElementById('ngVisitorChatForm');
  const send = form.querySelector('button');
  const name = document.getElementById('ngVisitorChatName');
  const avatar = document.getElementById('ngVisitorChatAvatar');
  const header = dialog.querySelector('header');
  const profileKey = 'ngs_visitor_chat_profile';
  try {
    const stored = JSON.parse(localStorage.getItem(profileKey));
    name.value = String(stored?.name ?? '').slice(0, 24);
    if ([...avatar.options].some(option => option.value === stored?.emoji)) avatar.value = stored.emoji;
  } catch {}
  function saveProfile() {
    const profile = { name: name.value.trim().slice(0, 24), emoji: avatar.value };
    try { localStorage.setItem(profileKey, JSON.stringify(profile)); } catch {}
    return profile;
  }
  name.addEventListener('change', saveProfile);
  avatar.addEventListener('change', saveProfile);

  let position, drag;
  function move(left, top) {
    left = Math.max(8, Math.min(left, innerWidth - dialog.offsetWidth - 8));
    top = Math.max(8, Math.min(top, innerHeight - dialog.offsetHeight - 8));
    position = { left, top };
    Object.assign(dialog.style, { left: left + 'px', top: top + 'px' });
  }
  header.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || event.target.closest('button')) return;
    const { left, top } = dialog.getBoundingClientRect();
    drag = { id: event.pointerId, x: event.clientX - left, y: event.clientY - top };
    header.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  header.addEventListener('pointermove', event => {
    if (drag?.id === event.pointerId) move(event.clientX - drag.x, event.clientY - drag.y);
  });
  header.addEventListener('lostpointercapture', () => { drag = undefined; });
  window.addEventListener('resize', () => {
    if (!dialog.hidden && position) move(position.left, position.top);
  });

  const url = 'https://niemi-share-store.slopedhyacinth8.chatgpt.site/chat';
  const dateFormat = new Intl.DateTimeFormat('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  const messages = new Map();
  let timer, sending = false, session = 0;

  function appendMessageText(body, text) {
    const message = String(text ?? '');
    let cursor = 0;
    const urls = /\b(?:https?:\/\/|www\.)[^\s<>"“”‘’]+/gi;
    for (const match of message.matchAll(urls)) {
      let label = match[0].replace(/[.,!?;:]+$/, '');
      for (const [open, close] of [['(', ')'], ['[', ']'], ['{', '}']]) {
        while (label.endsWith(close) && label.split(close).length > label.split(open).length) {
          label = label.slice(0, -1);
        }
      }
      let url;
      try { url = new URL(/^www\./i.test(label) ? 'https://' + label : label); }
      catch { continue; }
      if (!['http:', 'https:'].includes(url.protocol) || !url.hostname) continue;
      body.append(message.slice(cursor, match.index));
      const link = document.createElement('a');
      link.textContent = label;
      link.href = url.href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      if (window.niemiChatLinks) link.addEventListener('click', event => {
        event.preventDefault();
        window.niemiChatLinks.open(url.href).catch(() => {
          status.textContent = '링크를 열지 못했습니다.';
        });
      });
      body.append(link);
      cursor = match.index + label.length;
    }
    body.append(message.slice(cursor));
  }

  function add(messagesToAdd) {
    const scrollToEnd = list.scrollHeight - list.scrollTop - list.clientHeight < 40;
    for (const message of messagesToAdd) {
      if (messages.has(message.id)) continue;
      messages.set(message.id, message);
      const row = document.createElement('li');
      row.dataset.id = message.id;
      const author = document.createElement('strong');
      author.textContent = (message.emoji || '🙂') + ' ' + (message.name || '방문자');
      const time = document.createElement('time');
      time.textContent = dateFormat.format(message.time);
      const body = document.createElement('p');
      appendMessageText(body, message.text);
      row.append(author, time, body);
      const next = [...list.children].find(item => item.dataset.id < message.id);
      list.insertBefore(row, next || null);
    }
    while (list.children.length > 50) {
      const first = list.firstElementChild;
      messages.delete(first.dataset.id);
      first.remove();
    }
    if (scrollToEnd) list.scrollTop = list.scrollHeight;
  }

  async function refresh(current) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error();
      const { messages: currentMessages } = await response.json();
      if (current !== session || dialog.hidden) return;
      add(currentMessages);
      if (!sending && status.dataset.loading === 'true') {
        status.textContent = messages.size ? '' : '첫 메시지를 남겨 보세요.';
        delete status.dataset.loading;
      }
    } catch {
      if (current !== session || dialog.hidden) return;
      if (!sending) {
        status.textContent = '메시지를 불러오지 못했습니다. 잠시 후 다시 연결합니다.';
        status.dataset.loading = 'true';
      }
    }
    if (current === session && !dialog.hidden) timer = setTimeout(() => refresh(current), 5000);
  }

  function close() {
    dialog.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    if (dialog.contains(document.activeElement)) button.focus();
    ++session;
    clearTimeout(timer);
  }
  button.onclick = () => {
    if (!dialog.hidden) { close(); return; }
    dialog.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    if (position) move(position.left, position.top);
    else move(innerWidth - dialog.offsetWidth - 20, (document.querySelector('.design-shell')?.getBoundingClientRect().bottom ?? 76) + 8);
    status.textContent = '불러오는 중…';
    status.dataset.loading = 'true';
    refresh(++session);
  };
  document.getElementById('ngVisitorChatClose').onclick = close;
  dialog.addEventListener('keydown', event => {
    if (event.key === 'Escape') close();
    event.stopPropagation();
  });
  form.onsubmit = async event => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text || sending) return;
    sending = send.disabled = true;
    delete status.dataset.loading;
    status.textContent = '보내는 중…';
    try {
      const response = await fetch(url, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, ...saveProfile() }), signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw new Error();
      add([(await response.json()).message]);
      if (input.value.trim() === text) input.value = '';
      list.scrollTop = list.scrollHeight;
      status.textContent = '';
    } catch {
      status.textContent = '전송 상태를 확인하지 못했습니다. 채팅 목록을 확인해 주세요.';
    } finally {
      sending = send.disabled = false;
    }
  };
})();
