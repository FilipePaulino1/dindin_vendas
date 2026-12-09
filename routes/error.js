import { database } from "../database.js";

export function routeError(message) {
	content.innerHTML = `
	<h1>Ah não! um erro aconteceu :(</h1>
	<h2>A seguinte mensagem foi reportada pelo banco de dados:</h2>
	<h3 style="color: lightcoral;">${message}</h3>
	<button id="login_btn">Retornar ao login</button>
	`;

	document.getElementById('login_btn').addEventListener("click", event => {
		routeLogin(content);
	});
}
