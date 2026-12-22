/* Evita que otra web muestre Bruma dentro de la suya para engañar a quien la visita. */
if (window.top !== window.self) { document.documentElement.style.display = 'none'; try { window.top.location = window.self.location.href; } catch { /* se queda oculta */ } }
