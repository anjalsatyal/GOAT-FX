/* Hide only during initial script handoff; always recover if a module fails. */
(function(){
  'use strict';
  try {
    var previousPrefix = ['edit', 'suite'].join('-');
    var olderPrefix = ['bo', 'ka'].join('');
    ['presetPreviewSize', 'motion.favorites', 'motion.recent'].forEach(function(name) {
      var key = 'goat-fx.' + name;
      if (localStorage.getItem(key) !== null) return;
      var value = localStorage.getItem(previousPrefix + '.' + name);
      if (value === null) value = localStorage.getItem(olderPrefix + '.' + name);
      if (value !== null) localStorage.setItem(key, value);
    });
  } catch (error) { /* Browser storage may be unavailable. */ }
  if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  document.documentElement.classList.add('motion-boot');
  window.GoatFXMotionBoot=setTimeout(function(){document.documentElement.classList.remove('motion-boot');},1500);
}());
