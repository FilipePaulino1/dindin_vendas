//Extrai as horas do formato PostgreSQL e converte ao fuso horário de Manaus
export function parseHoras(str) {
	let horas = parseInt(str.slice(11, 13)) - 4;
	const minutos = str.slice(14,16);

	if (horas < 10) horas = '0'+horas;

	return `${horas}:${minutos}`;
}

export function sortHorasFn(a, b) {
	function horasToNumber(hora) {
		return parseInt(hora.replace(':',''));
	}

	return horasToNumber(a)-horasToNumber(b);
}
