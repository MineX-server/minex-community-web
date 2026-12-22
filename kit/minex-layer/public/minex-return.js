// MineX's sign-in window lands here, on the community site's own origin. It hands the answer (a one-time code, only
// usable with the secret the game tab holds) to the game tab over a channel only this origin's pages hear, keeps
// nothing, sends nothing anywhere else, and closes.
const channel = new BroadcastChannel("minex-door-signin");
channel.postMessage({ type: "minex-signin", search: location.search });
channel.close();
history.replaceState(null, "", location.pathname);
window.close();
// Some browsers refuse to close a window a script did not open: say what to do.
setTimeout(() => { document.getElementById("msg").textContent = "You can close this window and go back to the game."; }, 300);
