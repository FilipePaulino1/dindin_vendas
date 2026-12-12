import { database } from "../database.js";
import { route } from "../routes.js";

import { estatisticaVendas, grafoBarras } from "../components/estatistica.js";

const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

function diasDoMes(mes, ano) {
	return new Date(ano, mes, 0).getDate();

}

export async function routeCalendario(mes, ano) {
	let innerHTML = '';

	innerHTML += `
	<div style="display: flex; flex-direction: column;">
	<h1 style="align-self: center;">Vendas de ${MESES[mes-1]}</h1>
	<div id="calendar">
	`;

	for (const semana of ['<span style="color:red;">D</span>', "S", "T", "Q", "Q", "S", "S"]) {
		innerHTML += `
		<h1 style="color: black; text-align: center;">${semana}</h1>
		`;
	}

	const primeiraSemana = (new Date(ano, mes-1, 1)).getDay();
	if (primeiraSemana > 0) {
		const prevMes = mes ? (mes-1) : 11;
		const prevAno = mes ? ano : ano-1;

		const diasDoPrev = diasDoMes(prevMes, prevAno);

		//Precisamos mostrar os dias do mes anterior, mas "desativado"
		for (let dia = diasDoPrev-(primeiraSemana-1); dia <= diasDoPrev; dia++) {
			innerHTML += await diaCard(dia, prevMes, prevAno, true);
		}
	}

	const dias = diasDoMes(mes, ano);
	for (let dia=1; dia <= dias; dia++) {
		innerHTML += await diaCard(dia, mes, ano);
	}

	innerHTML += '</div>'; //id = calendar

	const vendasMes = (await database.getVendas())
		.filter(v => v.dia.startsWith(`${2026}-${mes < 10? '0'+mes : mes}`))
		.map(v => v.venda_id);

	const totalDinheiro = await database.getTotalMetodo('dinheiro', vendasMes);
	const totalPIX = await database.getTotalMetodo('PIX', vendasMes);
	const totalMes = await database.getTotalMes(mes, ano);
	innerHTML += `
	<div style="display: flex; width: min(500px, 90vw); align-self: center;">
	<h3 style="text-align: end;">Dinheiro: <span style="color:white">${totalDinheiro.toFixed(2)}</span> PIX: <span style="color:white;">${totalPIX.toFixed(2)}</span> Total mês: <span style="color:white;">${totalMes.toFixed(2)}</span> </h3>
	</div>
	`;

	innerHTML += `
	<h2>Progressão de vendas do mês</h2>
	<canvas id="graph_mes"></canvas>
	`;

	innerHTML += `
	<h2>Grafo de Barras</h2>
	<canvas id="graph_barras"></canvas>
	`;

	innerHTML += "</div>";

	document.getElementById("content").innerHTML = innerHTML;

	await estatisticaVendas(document.getElementById("graph_mes").getContext("2d"), mes, ano);
	await grafoBarras(document.getElementById("graph_barras").getContext("2d"), vendasMes);
}

async function diaCard(dia, mes, ano, disabled) {
	const vendas_id = (await database.getVendas(dia, mes, ano))
		.map(v => v.venda_id);

	const itemVendas = await database.getItemVendas(vendas_id);
	const quantidade = itemVendas.length===0 ? 0 : itemVendas.reduce((acc, item) => acc+item.quantidade, 0);

	disabled = disabled ? "disabled" : "";
	return `
	<button class="cal_item ${disabled}" onclick="window.onClickDiaCard(${dia}, ${mes}, ${ano})" ${disabled}>
		<span style="font-size: 80cqw;">${dia}</span>
		<span style="font-size: 35cqw; text-align: center;">Vendas</span>
		<span style="font-size: 60cqw;">${quantidade}</span>
	</button>`;
}

function onClickDiaCard(dia, mes, ano) {
	route.push('editorvendas', dia, mes, ano);
}

//Gambiarra para que a função esteja acessível pro atributo onclick do html
window.onClickDiaCard = onClickDiaCard;


