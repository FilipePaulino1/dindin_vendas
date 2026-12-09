/*
 * Pequena API para gerenciamente de rotas no aplicativo
 * 
 * A API não mantém estado própio mas sincroniza com o "history" do browser
 *
 */

import { routeLogin } from "./routes/login.js";
import { routeCalendario } from "./routes/calendario.js";
import { routeEditorVendas } from "./routes/editorvendas.js";

const destinations = {
	'login': routeLogin,
	'calendario': routeCalendario,
	'editorvendas': routeEditorVendas
};

function loadingScreen() {
	document.getElementById("content").innerHTML = `
	<div style="display:flex; width:100vw; height:100vh; justify-content:center; align-items:center;">
	<div class="loader"></div>
	</div>
	`;
}

export const route = {
	get current() {
		return history.state.route;
	},

	push(r, ...args) {
		loadingScreen();
		if (r in destinations === false)
			throw new Error(`Destinação ${r} não existe nesse app`);

		history.pushState({ route: r, arg: [...args] }, "");
		destinations[r](...args);
	},

	pop() {
		history.back();
	}
};

window.addEventListener("popstate", event => {
	console.log(`popstate called state:${event.state}`);

	loadingScreen();
	destinations[event.state.route](...event.state.arg);
});

//Main entry point
try {
	route.push('login');
} catch (e) {
	route.push('error', e.message);
}
