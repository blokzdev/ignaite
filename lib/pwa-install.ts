// Shared contract between the inline early-capture script (rendered in the root
// layout's <head>) and hooks/use-install-prompt.ts.
//
// Chrome fires `beforeinstallprompt` once per page load and often before React
// hydrates. A listener attached in a useEffect misses it: the event goes
// un-prevented, Chrome shows its own bottom mini-infobar (which auto-hides), and
// our branded prompt never appears. The inline script catches it during HTML
// parse, suppresses the native UI, and stashes the event for the hook to pick up.

export const INSTALL_EVENT_KEY = "__ignaiteInstallEvent";
export const INSTALLED_KEY = "__ignaiteInstalled";
export const INSTALLABLE_EVENT = "ignaite:installable";

export const INSTALL_CAPTURE_SCRIPT = `(function(){try{var w=window;w.addEventListener("beforeinstallprompt",function(e){e.preventDefault();w["${INSTALL_EVENT_KEY}"]=e;w.dispatchEvent(new Event("${INSTALLABLE_EVENT}"));});w.addEventListener("appinstalled",function(){w["${INSTALLED_KEY}"]=true;w["${INSTALL_EVENT_KEY}"]=null;});}catch(_){}})();`;
