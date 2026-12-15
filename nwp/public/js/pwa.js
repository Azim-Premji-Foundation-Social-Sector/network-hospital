// Lets the browser offer "Install app" for this site (see nwp/api/pwa.py).
(function () {
	if (document.querySelector('link[rel="manifest"]')) return;
	const link = document.createElement("link");
	link.rel = "manifest";
	link.href = "/api/method/nwp.api.pwa.manifest";
	document.head.appendChild(link);
})();
