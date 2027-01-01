//Extrai as horas do formato 'timestampz' PostgreSQL e converte ao fuso horário de Manaus
export function parseHoras(timestamp) {
	const localData = (new Date(timestamp))
		.toLocaleString("pt-BR", { timeZone: "America/Manaus" });

	const result = /\s+(\d+):(\d+)/.exec(localData);

	if (result === null)
		throw new Error(`parseHoras: Ocorreu um erro ao extrair horas de localData: ${localData}`);

	return `${result[1]}:${result[2]}`;
}

export function sortHorasFn(a, b) {
	function horasToNumber(hora) {
		return parseInt(hora.replace(':',''));
	}

	return horasToNumber(a)-horasToNumber(b);
}

export function filterDataFn(timestamp, dia, mes, ano) {
	const localData = (new Date(timestamp))
		.toLocaleString("pt-BR", { timeZone: "America/Manaus" });

	if (dia === null)
		dia = '\\d+';
	else if (dia < 10)
		dia = '0?'+dia;

	const patternData = new RegExp(`^${dia}/0?${mes}/${ano}`);
	return patternData.test(localData);
}
