/* Hide only during initial script handoff; always recover if a module fails. */
(function(){
  'use strict';
  if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  document.documentElement.classList.add('motion-boot');
  window.EditSuiteMotionBoot=setTimeout(function(){document.documentElement.classList.remove('motion-boot');},1500);
}());
