import { database } from "../database.js";
import { parseHoras, sortHorasFn } from "../utils.js";

import { estatisticaHorarios } from "../components/estatistica.js";

var lastDia, lastMes, lastAno;

export async function routeEditorVendas(dia, mes, ano, scrollInViewVenda) {
	const vendas = await database.getVendas(dia, mes, ano);
	const itemVendas = await database.getItemVendas(vendas.map(v => v.venda_id));
	const dindins = await database.getDindins();

	let resolved;
	const promise = new Promise(r => { resolved = r });

	let innerHTML = '<div id="horarios">';
	innerHTML += `<h1>Vendas dia ${dia}-${mes}-${ano}</h1>`;

	const horas = new Set(vendas
		.map(venda => parseHoras(venda.dia))
		.sort(sortHorasFn));

	let totalDia = 0;
	for (const hora of horas) {
		const vendasHora = vendas.filter(venda => parseHoras(venda.dia) === hora);
		const card = await cardVendasHora(promise, hora, vendasHora, itemVendas);
		innerHTML += card.innerHTML;
		totalDia += card.total; 
	}




	function getTotalMetodo(metodo) {
		return itemVendas
			.filter(item => item.metodo === metodo)
			.reduce((acc, item) => acc + ((item.quantidade*dindins[item.dindin_id].valor) - vendas.find(v => v.venda_id === item.venda_id).desconto), 0);
	}

	innerHTML += `<div class="subtotal">`;

	innerHTML += `<h2 style="margin-bottom: 2px;">Total das vendas:</h2> <h2 style="margin-bottom: 2px; margin-left: 1em;">${totalDia.toFixed(2)}</h2>`;

	const totalDinheiro = getTotalMetodo("dinheiro");
	if (totalDinheiro > 0)
		innerHTML += `<h3 style="color:lime;">Dinheiro:</h3> <h3 style="color:white;">${totalDinheiro.toFixed(2)}</h3>`;

	const totalPIX = getTotalMetodo("PIX");
	if (totalPIX > 0)
		innerHTML += `<h3 style="color:green;">PIX:</h3> <h3 style="color:white;">${totalPIX.toFixed(2)}</h3>`;

	const totalDebito = getTotalMetodo("debito");
	if (totalDebito > 0)
		innerHTML += `<h3 style="color:aqua;">💳 débito:</h3> <h3 style="color:white;">${totalDebito.toFixed(2)}</h3>`;

	const totalCredito = getTotalMetodo("credito");
	if (totalDebito > 0)
		innerHTML += `<h3 style="color:aqua;">💳 crédito:</h3> <h3 style="color:white;">${totalCredito.toFixed(2)}</h3>`;

	innerHTML += "</div>";

	innerHTML += `<h2>Grafo da freq dos horários de venda</h2>`;
	innerHTML += `<div style="background-color: antiquewhite; width: 85vw;"><canvas id="stats_hour"></canvas></div>`;

	//Floating Action Button
	innerHTML += fabVendas(promise);

	//Confirm delete dialog
	innerHTML += dialogConfirmDelete(promise);

	//New venda dialog
	innerHTML += await dialogNewVenda(promise, dia, mes, ano);

	//error dialog
	innerHTML += dialogError(promise);

	innerHTML += '</div>'; //horarios

	document.getElementById("content").innerHTML = innerHTML;

	resolved();

	//Renderizar o grafo(chart) das freq de vendas por horas
	await estatisticaHorarios(document.getElementById("stats_hour").getContext("2d"), dia, mes, ano);

	lastDia = dia; lastMes = mes; lastAno = ano;

	if (scrollInViewVenda) {
		document.getElementById(`venda_${scrollInViewVenda}`).scrollIntoView();
	}
}

const iconMetodo = {
	null: '<h3 style="color: maroon; text-align: end;">?</h3>',
	'PIX': '<h3 style="color: green; text-align: end;">PIX</h3>',
	'dinheiro': '<h3 class="icon" style="text-align: end;">💵</h3>',
	'debito': '<h3 class="icon" style="text-align: end;">💳</h3>',
	'credito': '<h3 class="icon" style="text-align: end;">💳</h3>'
};

async function cardVendasHora(promise, hora, vendas, itemVendas) {
	const dindins = await database.getDindins();

	let innerHTML = "";
	let total = 0;

	innerHTML += `
	<div class="venda">
		<h2 class="horas" style="margin-top: 0.1em;">${hora}</h2>
		<div style="display: flex; flex-direction: column;">
	`;

	for (const venda of vendas) {
		const items = itemVendas.filter(item => item.venda_id == venda.venda_id);

		if (items.length == 0)
			continue; //skip

		innerHTML += `
			<div class="item_venda">
			<div class="item_venda_grid">
			<h2>Sabor</h2> <h2>Quant</h2> <h2 style="margin-left: 1em;">Método</h2>
		`;

		let totalVenda = 0;
		for (const item of items) {
			innerHTML += `<h3>${dindins[item.dindin_id].sabor}</h3> <h3 style="text-align: end;">${item.quantidade}</h3> ${iconMetodo[item.metodo]}`;
			totalVenda += dindins[item.dindin_id].valor * item.quantidade;
		}
		innerHTML += '</div>'; //item_venda_grid

		const desconto = venda.desconto || 0;
		totalVenda -= desconto;
		total += totalVenda;
		innerHTML += `<div style="display: flex; align-items: center; align-self: end; gap: 1em;"> <h3 style="align-self: start;">desconto: ${desconto.toFixed(2)}</h3> <h3> Total: ${totalVenda.toFixed(2)}</h3> <button id="delete_btn_${venda.venda_id}" style="height: 2em;">&#128465</button> </div>`;

		innerHTML += '</div>'; //item_venda

		promise.then(() => {
			document.getElementById(`delete_btn_${venda.venda_id}`).addEventListener("click", event => {
				deleting_vendaID = venda.venda_id;
				document.getElementById("dlg_confirm").showModal();
			});
		});
	}
	innerHTML += "</div>";
	innerHTML += '</div>'; //venda


	return { innerHTML, total };
}

/**
 	Componentes
*/

function fabVendas(promise) {
	promise.then(() => {
		document.getElementById("new_venda").addEventListener("click", e => document.getElementById("dlg_new_venda").showModal());
	});

	return `
		<button id="new_venda" class="fab">+</button>
	`;
}

var deleting_vendaID = null;
function dialogConfirmDelete(promise) {
	promise.then(() => {
		const dialog = document.getElementById("dlg_confirm");
		const errMessage = document.getElementById("err_message");
		const dlgLoading = document.getElementById("dlg_loading");
		const dlgBottom = document.getElementById("dlg_bottom");

		function showLoadingIndicator(flag) {
			if (flag) {
				dlgBottom.style.display = "none";
				dlgLoading.style.display = "flex";
			} else {
				dlgLoading.style.display = "none";
				dlgBottom.style.display = "flex";
			}
		}

		showLoadingIndicator(false);

		document.getElementById("confirm_btn").addEventListener("click", event => {
			errMessage.innerHTML = "";

			showLoadingIndicator(true);

			database.deleteVenda(deleting_vendaID).then(val => {
				showLoadingIndicator(false);


				if (val) { //success
					routeEditorVendas(lastDia, lastMes, lastAno);
				} else { //failure
					errMessage.innerHTML = `<h4 style="color:red;">Ocorreu um error ao realizar a ação</h4>`;
				}
			});
		});

		document.getElementById("cancel_btn").addEventListener("click", event => {
			errMessage.innerHTML = "";
			dialog.close();
		});
	});

	return `
	<dialog id="dlg_confirm">
	<div>
		<h2>Deletar venda</h2>
		<h3>Você confirma a remoção desta venda?</h3>
		<div id="err_message"></div>
		<div id="dlg_loading" style="display: hidden; gap: 2em;"> <h4>Processando</h4> <div class="loader"></div> </div>
		<div id="dlg_bottom" style="display: flex; gap: 2em;"> <button id="confirm_btn">Confirmar</button> <button id="cancel_btn" style="color: maroon;">Cancelar</button> </div>
	</div>
	</dialog>
	`;
}

function selectMetodoComponent(id) {
	return `
	<select id="${id}" nome="metodo de pagamento">
		<option value="">desconhecido</option>
		<option value="PIX">PIX</option>
		<option value="dinheiro">dinheiro</option>
		<option value="debito">cartao debito</option>
		<option value="credito">cartao credito</option>
	</select>
	`;
}

async function dialogNewVenda(promise, dia, mes, ano) {
	const dindins = await database.getDindins();

	function selectDindinsComponent() {
		let innerHTML = '';

		for (const key in dindins) {
			const dindin = dindins[key];
			innerHTML += '<div style="display:flex; align-items: center; gap: 1rem;">';
			innerHTML += `<h4 style="width: 10em;">${dindin.sabor}</h4> <input style="width:3em;" type="number" id="input_dindin_${dindin.dindin_id}" />`;
			innerHTML += selectMetodoComponent(`metodo_dindin_${dindin.dindin_id}`);
			innerHTML += '</div>';
		}

		return innerHTML;
	}

	promise.then(() => {
		const dialog = document.getElementById("dlg_new_venda");
		const loading = document.getElementById("bottom_loading");
		const bottom_btns = document.getElementById("bottom_btns");

		const error_dlg = document.getElementById("dlg_error");
		const error_txt = document.getElementById("error_txt");

		dialog.addEventListener("close", event => {
			for (const dindin_id in dindins) {
				document.getElementById(`input_dindin_${dindin_id}`).value = 0;
				document.getElementById(`metodo_dindin_${dindin_id}`).value = "";
			}
		});

		document.getElementById("submit_btn").addEventListener("click", event => {
			const vendaDindins = [];

			for (const dindin_id in dindins) {
				const quantidade = document.getElementById(`input_dindin_${dindin_id}`).value;
				let metodo = document.getElementById(`metodo_dindin_${dindin_id}`).value;

				if (metodo === "")
					metodo = null;

				if (quantidade > 0) {
					vendaDindins.push({
						dindin_id,
						quantidade,
						metodo
					});
				}
			}

			function showError(message) {
				error_txt.innerHTML = message;
				error_dlg.showModal();
			}

			const horas = document.getElementById("hora_input").value;
			let desconto = document.getElementById("desconto").value;

			if (vendaDindins.length == 0) {
				showError("Você precisa inserir pelo menos um dindin na venda");
				return;
			} else if (horas == "") {
				showError("Você precisa inserir a hora da venda");
				return;
			} else if (desconto < 0) {
				showError("desconto não pode ser um número negativo");
				return;
			}

			if (!desconto)
				desconto = null;

			function showLoading(flag) {
				bottom_btns.style.display = flag ? "none" : "flex";
				loading.style.display = flag ? "flex" : "none";
			}

			//Show loading animation
			showLoading(true);

			database.newVenda(dia, mes, ano, horas, desconto, vendaDindins)
				.then(venda => {
					routeEditorVendas(lastDia, lastMes, lastAno, venda);
				})
				.catch(e => {
					showLoading(false);
					showError(e.message);
				});
		});

		document.getElementById("cancel_btn2").addEventListener("click", event => { dialog.close(); });
	});

	return `
	<dialog id="dlg_new_venda">
		<h1>Inserir Venda</h1>
		<div style="display:flex; align-items: center; gap: 1rem;"><h3 style="margin: 0.5em;">Horas:</h3> <input id="hora_input" type="time"/></div>
		<div style="display:flex; align-items: center; gap: 1rem;"><h3 style="margin: 0.5em;">desconto:</h3> <input id="desconto" style="width: 3em;" type="number"/></div>
		<div id="sabores_select">
		</div>
		<div id="dialog_items_grid">
		${selectDindinsComponent()}
		</div>

		<div id="bottom_loading" style="display: none; justify-content: center; gap: 2rem;"> <h4>Processando... </h4> <div class="loader" style="width: 1rem;"></div> </div>
		<div id="bottom_btns" style="display: flex; justify-content: center; gap: 2rem;"> <button id="submit_btn">Adicionar</button> <button id="cancel_btn2" style="color: red;">Cancelar</button> </div>
	</dialog>`;
}

function dialogError(promise) {

	promise.then(() => {
		const dlg_error = document.getElementById("dlg_error");

		document.getElementById("close_btn").addEventListener("click", event => {
			dlg_error.close();
		});
	});

	return `
	<dialog id="dlg_error">
	<div style="display: flex; flex-direction: column; align-items: center; justify-content: center;">
		<h1>Um error aconteceu ao realizar a operação</h1>
		<h3 id="error_txt" style="color:red;"></h3>
		<button id="close_btn">fechar</button>
	</div>
	</dialog>`;
}
