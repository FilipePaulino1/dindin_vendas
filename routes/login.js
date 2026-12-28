import { database } from "../database.js";
import { route } from "../routes.js";

export function routeLogin() {
	let innerHTML = '';

	const urlParams = new URLSearchParams(window.location.search);
	const defaultUrl = urlParams.get("supabase_url") || localStorage.getItem("supabase_url") || "";
	const defaultApikey = urlParams.get("apikey") || localStorage.getItem("apikey") || "";

	innerHTML = `
	<div id="login_area">
		<h1 style="margin-bottom: 0px;">Dindins Gourmet</h1>
		<h3 style="margin-top: 0px;">Gerenciador de vendas</h3>

		<div style="display:flex;flex-direction: column;">
		<label style="align-self: start;">Url supabase:</label>
		<input type="text"
		style = "width: min(25em, 70vw); height: 1.2em;"
		id = "supabase_url"
		name = "url"
		value = "${defaultUrl}"
		/>

		<div style="padding: 0.2rem;"></div>

		<div style="display:flex; flex-direction: column; margin-bottom: 1em;">
		<label style="align-self: start;">Apikey:</label>
		<input type="text"
		style = "width: min(25em, 70vw); height: 1.2em;"
		id = "apikey"
		name = "key"
		value = "${defaultApikey}"
		/>
		</div>

		<div id="login_loading" style="display:none; gap:2em; color:white; align-self: center;"> <h3>Logando</h3> <div class="loader"></div></div>
		<div id="login_error" style="display:none; flex-direction:column; align-self: center;">
			<p>Aconteceu algum erro na autenticação:</p>
			<p id="login_error_msg"></p>
		</div>
		<button id="login_btn" style="align-self: center;">Logar</button>
	</div>
	`;

	document.getElementById("content").innerHTML = innerHTML;

	const login_button = document.getElementById('login_btn');
	const login_loading = document.getElementById("login_loading");
	const login_error = document.getElementById("login_error");
	const login_error_msg = document.getElementById("login_error_msg");

	const supabase_url = document.getElementById("supabase_url");
	const apikey = document.getElementById("apikey");

	function showLoadingIndicator(flag) {
		if (flag) {
			login_button.style.display = "none";
			login_loading.style.display = "flex";
		} else {
			login_button.style.display = "flex";
			login_loading.style.display = "none";
		}
	}

	showLoadingIndicator(false);

	login_button.addEventListener("click", async (event) => {
		login_error.style.display = "none";
		showLoadingIndicator(true);

		//Autenticar na supabase database
		database.logar(supabase_url.value, apikey.value);

		//Agora checar se a autenticação deu tudo certo
		database.getDindins()
			.then(() => {
				localStorage.setItem("supabase_url", supabase_url.value);
				localStorage.setItem("apikey", apikey.value);

				route.push('calendario', 12, 2026);
			})
			.catch(e => {
				showLoadingIndicator(false);

				login_error_msg.innerHTML = e.message;
				login_error.style.display = "flex";
			});
	});
}


