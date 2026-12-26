(() => {
  "use strict";
  const root = document.documentElement;
  root.dataset.atmosphere = "minimal";
  root.dataset.animation = "none";
  root.dataset.background = "solid";
  root.dataset.particles = "none";
  root.dataset.oceanEvents = "false";
  root.style.setProperty("--molly-season-background", "none");
  root.style.setProperty("--molly-season-image", "none");
  document.getElementById("molly-seasonal-particles")?.remove();
  document.getElementById("molly-season-particles")?.remove();
  document.getElementById("molly-ocean-events")?.remove();
})();