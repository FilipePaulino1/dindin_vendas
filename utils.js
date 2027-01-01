export function sortHorasFn(a, b) {
	function horasToNumber(horas) {
		return parseInt(horas.replace(':',''));
	}

	return horasToNumber(a)-horasToNumber(b);
}

const datePattern = /(\d+)\/(\d+)\/(\d+)[^\d]+(\d+:\d+)/;
export function parseTimestamp(timestamp) {
	const localData = (new Date(timestamp))
		.toLocaleString("pt-BR", { timeZone: "America/Manaus" });

	const result = datePattern.exec(localData);

	if (result === null)
		throw new Error(`parseTimestamp: Não foi possível extrair os dados do timestamp, possívelmente um formato inválido`);

	console.log("horas ="+result[4]);
	return {
		dia: parseInt(result[1]),
		mes: parseInt(result[2]),
		ano: parseInt(result[3]),
		horas: result[4]
	};
}
