document.getElementById('year').textContent = new Date().getFullYear();

// Gentle fade-up on scroll. Content stays visible if JS or IntersectionObserver is missing.
(function () {
  const items = document.querySelectorAll('.reveal');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('in'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  items.forEach((el) => io.observe(el));
})();

// Pricing buttons pre-select the tier in the intake form.
document.querySelectorAll('[data-tier]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const select = document.getElementById('tier');
    if (select) select.value = btn.dataset.tier;
  });
});

const form = document.getElementById('intakeForm');
if (form) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    // Required fields: name, business, email. Reject whitespace-only answers
    // (native "required" lets those through), then let the browser show its message.
    for (const field of form.querySelectorAll('[required]')) {
      if (!field.value.trim()) {
        field.value = '';
        form.reportValidity();
        return;
      }
    }
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const btn = form.querySelector('button[type="submit"]');
    const text = btn.querySelector('.btn-text');
    const arrow = btn.querySelector('.btn-arrow');
    const label = text.textContent;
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
        text.textContent = 'Sent. Check your email for what happens next.';
        arrow.textContent = '✓';
        setTimeout(() => {
          btn.disabled = false;
          text.textContent = label;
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
