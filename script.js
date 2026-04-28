document.getElementById('year').textContent = new Date().getFullYear();

const form = document.getElementById('intakeForm');
if (form) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = form.querySelector('#name').value.trim();
    const email = form.querySelector('#email').value.trim();
    if (!name || !email) return;

    const btn = form.querySelector('button[type="submit"]');
    const text = btn.querySelector('.btn-text');
    const arrow = btn.querySelector('.btn-arrow');
    btn.disabled = true;
    text.textContent = 'Sending';
    arrow.textContent = '...';

    try {
      const res = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' },
      });
      if (res.ok) {
        text.textContent = 'Brief received';
        arrow.textContent = '✓';
        setTimeout(() => {
          btn.disabled = false;
          text.textContent = 'Send brief';
          arrow.textContent = '→';
          form.reset();
        }, 4000);
      } else {
        text.textContent = 'Try again';
        arrow.textContent = '!';
        btn.disabled = false;
      }
    } catch {
      text.textContent = 'Try again';
      arrow.textContent = '!';
      btn.disabled = false;
    }
  });
}
