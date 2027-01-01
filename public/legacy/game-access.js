// Public visitors can watch the game, but betting must go through the account gate.
window.aviatorGamePreview = document.documentElement.dataset.gamePreview !== "false";
window.aviatorRequestBet = function () {
  if (window.aviatorGamePreview) {
    window.location.assign("/play");
    return false;
  }
  return true;
};
