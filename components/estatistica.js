import { database } from "../database.js";
import { parseHoras, sortHorasFn } from "../utils.js";

const DINDINS_CORES = {
	1: '#FFFFFF', //cremoso de coco
	2: '#d6cc9a', //cremoso de abacaxi
	4: '#fc5685', //cremoso de morango
	5: '#40c76f', //cremoso de abacate
	6: '#6c14fa', //cremoso de uva
	7: '#bdbbb5', //cremoso de cupuaçu
	8: '#f7c01b', //gourmet de maracujá
	9: '#700c3e', //gourmet de morango
	10: '#705746', //gourmet de ninho trufado
	11: '#463a63' //gourmet de açaí
};

export async function estatisticaVendas(ctx, mes, ano) {
	if (mes < 10) mes = '0'+mes;

	const vendasMes = (await database.getVendas())
		.filter(v => v.dia.startsWith(`${ano}-${mes}`));
	const itemsVendas = await database.getItemVendas(vendasMes.map(v => v.venda_id));

	const datasets = [];
	const dindins = await database.getDindins();
	for (const dindin in dindins) {
		datasets.push({
			dindin_id: dindins[dindin].dindin_id,

			label: dindins[dindin].sabor,
			data: [], // Iremos preencher no for-loop logo abaixo
			fill: true,
			borderColor: DINDINS_CORES[dindin],
			tension: 0.1
		});
	}

	function somaDindinsDia(dindin_id, itemsDia) {
		return itemsDia
			.filter(item => item.dindin_id === dindin_id)
			.reduce((acc, item) => acc+item.quantidade, 0);
	}

	const diasDoMes = (new Date(ano, mes, 0)).getDate();
	const labels = [];
	for (let dia = 1; dia <= diasDoMes; dia++) {
		const vendasDiaID = vendasMes
			.filter(v => v.dia.startsWith(`${ano}-${mes}-${(dia < 10) ? '0'+dia : dia}`))
			.map(v => v.venda_id);

		const itemsDia = itemsVendas
			.filter(item => vendasDiaID.includes(item.venda_id));

		for (const dataset of datasets) {
			dataset.data.push(somaDindinsDia(dataset.dindin_id, itemsDia));
		}

		labels.push(String(dia));
	}

	new Chart(ctx, {
		type: 'line',
		data: {
			labels,
			datasets: datasets
		}
	});
}

export async function grafoBarras(ctx, vendasMes) {
	const dindins = await database.getDindins();

	const labels = [];
	const dataset = {
		label: "Vendas dos dindins quantidade mês",
		data: [],
		backgroundColor: [],
		borderWidth: 1
	};

	const itemVendasMes = await database.getItemVendas(vendasMes);

	for (const dindin_id in dindins) {
		const dindin = dindins[dindin_id];

		labels.push(dindin.sabor);

		dataset.data.push(totalDindinMes(dindin_id, itemVendasMes));
		dataset.backgroundColor.push(DINDINS_CORES[dindin_id]);
	}

	new Chart(ctx, {
		type: 'bar',
		data: {
			labels,
			datasets: [dataset]
		}
	});
}

function totalDindinMes(dindin_id, itemVendasMes) {
	return itemVendasMes
		.filter(item => item.dindin_id == dindin_id)
		.reduce((acc,item) => acc+item.quantidade, 0);
}

export async function estatisticaHorarios(ctx, dia, mes, ano) {
	const todoMes = dia === null;

	if (mes < 10) mes = '0'+mes;
	if (!todoMes && dia < 10) dia = '0'+dia;

	let pattern;
	if (todoMes) {
		//Exibir a estatistica de horarios de todo o mes
		pattern = `${ano}-${mes}`;
	} else {
		pattern = `${ano}-${mes}-${dia}`;
	}

	const vendas = (await database.getVendas())
		.filter(v => v.dia.startsWith(pattern));
	
	const itemVendas = await database.getItemVendas(vendas.map(v=>v.venda_id));

	let horarios = [...new Set(vendas.map(v => parseHoras(v.dia)))].sort(sortHorasFn);
	if (todoMes) {
		//Agregar as vendas por horas
		horarios = [...new Set(horarios.map(h => h.slice(0,2)+":00"))];
	}

	function filterVendas(venda, hora) {
		if (todoMes)
			return parseHoras(venda.dia).slice(0,2) === hora.slice(0,2);
		else
			return parseHoras(venda.dia) === hora;
	}

	const data = [];
	for (const hora of horarios) {
		const vendasHoraID = vendas
			.filter(v => filterVendas(v, hora))
			.map(v => v.venda_id);

		const total = itemVendas
			.filter(item => vendasHoraID.includes(item.venda_id))
			.reduce((a,b) => a + b.quantidade, 0);

		data.push(total);
	}

	new Chart(ctx, {
		type: !todoMes ? 'line' : 'bar',
		data: {
			labels: horarios,
			datasets: [{ data }]
		}
	});
}
