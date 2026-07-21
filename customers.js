(() => {
  const root = document.documentElement;

  function renderCustomers() {
    const rows = [
      { name: 'Amelia Foster', email: 'amelia.foster@gmail.com', orders: 14, ltv: '$1,284.60', last: 'Jul 18, 2026', status: 'good', statusLabel: 'VIP' },
      { name: 'Noah Chen', email: 'noah.chen@outlook.com', orders: 6, ltv: '$412.20', last: 'Jul 15, 2026', status: 'good', statusLabel: 'Active' },
      { name: 'Priya Sharma', email: 'priya.sharma@yahoo.com', orders: 9, ltv: '$768.90', last: 'Jul 12, 2026', status: 'good', statusLabel: 'Active' },
      { name: 'Liam O’Connor', email: 'liam.oconnor@icloud.com', orders: 2, ltv: '$96.40', last: 'May 30, 2026', status: 'warning', statusLabel: 'At risk' },
      { name: 'Sofia Ramirez', email: 'sofia.ramirez@gmail.com', orders: 11, ltv: '$941.10', last: 'Jul 20, 2026', status: 'good', statusLabel: 'VIP' },
      { name: 'Ethan Walker', email: 'ethan.walker@gmail.com', orders: 1, ltv: '$58.00', last: 'Feb 2, 2026', status: 'critical', statusLabel: 'Churned' },
      { name: 'Grace Kim', email: 'grace.kim@proton.me', orders: 5, ltv: '$334.75', last: 'Jul 9, 2026', status: 'good', statusLabel: 'Active' },
      { name: 'Marcus Bell', email: 'marcus.bell@hotmail.com', orders: 3, ltv: '$142.30', last: 'Jun 2, 2026', status: 'warning', statusLabel: 'At risk' },
    ];

    const tbody = document.getElementById('customerRows');
    tbody.innerHTML = '';
    rows.forEach(r => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><div class="cell-campaign"><strong>${r.name}</strong><span>${r.email}</span></div></td>
        <td>${r.orders}</td>
        <td>${r.ltv}</td>
        <td>${r.last}</td>
        <td><span class="badge is-${r.status}">${r.statusLabel}</span></td>
      `;
      tbody.appendChild(tr);
    });
  }

  document.getElementById('themeToggle').addEventListener('click', () => {
    const current = root.getAttribute('data-theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark = current ? current === 'dark' : prefersDark;
    root.setAttribute('data-theme', isDark ? 'light' : 'dark');
  });

  const menuBtn = document.getElementById('menuBtn');
  const scrim = document.getElementById('scrim');
  const app = document.querySelector('.app');
  menuBtn.addEventListener('click', () => app.classList.add('nav-open'));
  scrim.addEventListener('click', () => app.classList.remove('nav-open'));

  renderCustomers();
})();
