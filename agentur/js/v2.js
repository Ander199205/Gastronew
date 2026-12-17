/* abweb v2: abre la pregunta frecuente enlazada y cierra las demás */
document.querySelectorAll('.faq').forEach(f => f.addEventListener('toggle', e => {
  if (e.target.open) f.querySelectorAll('details[open]').forEach(d => { if (d !== e.target) d.open = false; });
}, true));
