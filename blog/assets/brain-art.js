// WizzBox blog art: a knowledge graph in the shape of a brain, with dots that blink slowly.
// Any <div class="brain-art"></div> gets the line drawing (brain-edges.svg) plus one <i> per dot.
// The dots are plain elements animated with opacity and transform only, so the blink runs on the
// compositor and the page does almost no work while it plays. Each dot: [x %, y %, size % of width, colour].
(function () {
  var DOTS = [[4.3,48.45,1.4,"w"],[5.65,36.34,1.64,"a"],[11.29,25.47,1.67,"c"],[19.09,18.63,1.59,"c"],[28.23,12.42,1.77,"a"],[39.25,8.07,1.42,"h"],[51.34,6.52,3.47,"a"],[62.37,8.07,3.44,"h"],[72.58,12.42,1.8,"a"],[81.18,19.25,1.45,"c"],[87.9,27.95,1.53,"w"],[93.28,38.51,1.45,"a"],[95.97,50.0,1.91,"c"],[95.16,61.18,1.64,"a"],[91.67,70.19,1.48,"w"],[85.22,76.4,1.8,"a"],[77.96,78.26,2.98,"w"],[75.0,97.52,1.42,"w"],[66.94,79.19,1.48,"a"],[56.99,81.68,1.75,"h"],[46.24,83.54,1.48,"w"],[35.48,84.47,3.15,"h"],[28.23,78.57,1.42,"c"],[25.27,70.81,2.66,"c"],[16.67,68.32,1.88,"h"],[9.14,63.04,2.02,"w"],[40.05,48.91,1.94,"w"],[61.42,45.19,1.91,"c"],[45.16,21.27,3.31,"h"],[78.49,48.14,2.85,"w"],[59.54,67.39,1.83,"w"],[61.29,32.45,1.69,"a"],[23.52,56.21,1.83,"a"],[38.84,70.34,1.75,"w"],[48.79,34.47,1.69,"a"],[20.97,30.75,1.51,"c"],[72.72,67.7,3.39,"c"],[67.88,56.68,1.45,"h"],[57.93,20.65,1.45,"a"],[30.51,42.08,1.69,"a"],[49.19,64.29,3.23,"c"],[75.13,30.28,1.99,"h"],[31.85,24.69,2.63,"a"],[15.05,47.98,3.39,"a"],[82.53,59.63,1.85,"h"],[51.61,49.38,1.42,"c"]];
  var COLOUR = { c: 'c', h: 'h', w: 'w', a: 'a' };
  Array.prototype.forEach.call(document.querySelectorAll('.brain-art'), function (box) {
    if (box.childElementCount) return;
    var img = document.createElement('img');
    img.src = '/blog/assets/brain-edges.svg'; img.alt = '';
    box.appendChild(img);
    DOTS.forEach(function (d, k) {
      var i = document.createElement('i');
      i.className = COLOUR[d[3]];
      // centred on its point with margins (percent margins follow the box width, like the size),
      // so the animation is a plain scale the compositor can run on its own
      i.style.cssText = 'left:' + d[0] + '%;top:' + d[1] + '%;width:' + d[2] + '%;margin:-' + (d[2] / 2) + '% 0 0 -' + (d[2] / 2) + '%;' +
        'animation-duration:' + (7 + (k * 37 % 60) / 10).toFixed(1) + 's;animation-delay:-' + ((k * 53 % 100) / 10).toFixed(1) + 's';
      box.appendChild(i);
    });
  });
})();
