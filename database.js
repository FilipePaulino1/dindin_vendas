/*
 * API de acesso ao banco de dados dos dindins
 */

import { parseTimestamp } from "./utils.js";

//TODO: Implementar caching durante a sessão ativa.
export const database = {
	get cliente() {
		if (!this._cliente)
			throw new Error("Chamou método do objeto sem estar logado");

		return this._cliente;
	},

	logar(url, apikey) {
		this._cliente = supabase.createClient(url, apikey);
	},

	async getVendas(dia, mes, ano) {
		if (!this._vendas) {
			const { data } = await this.cliente
				.from("venda")
				.select()
				.throwOnError();

			//Desserializar o formato PostgreSQL 'timestampz' da coluna venda.dia para object Javascript
			for (const venda of data) {
				venda.data = parseTimestamp(venda.dia);
				//Remover venda.dia já que não precisamos mais
				delete venda.dia;
			}

			this._vendas = data;
		}

		//É permitido 'dia' ser nulo, já que configura como buscar todas as vendas do mês
		if (mes && ano)
			return this._vendas.filter(v => {
				if (dia !== null)
					return v.data.dia === dia && v.data.mes === mes && v.data.ano === ano;
				else
					return v.data.mes === mes && v.data.ano === ano;
			});
		else
			return this._vendas;
	},

	async getDindins() {
		if (!this._dindins) {
			const { data } = await this.cliente
				.from("dindin")
				.select()
				.throwOnError();

			this._dindins = {};
			for (const dindin of data) {
				this._dindins[dindin.dindin_id] = dindin;
			}
		}

		return this._dindins;

	},

	
	async getItemVendas(vendasID) {
		if (!this._itemVendas) {
			const { data } = await this.cliente
				.from("item_venda")
				.select()
				//.in('venda_id', vendasID)
				.throwOnError();

			this._itemVendas = data;
		}

		return this._itemVendas.filter(item => vendasID.includes(item.venda_id));
	},

	async getTotalMes(mes, ano) {
		if (mes < 10) mes = '0'+mes;

		const vendasMes = await this.getVendas(null, mes, ano);

		if (vendasMes.length === 0) {
			return 0;
		}

		const itemVendas = await this.getItemVendas(vendasMes.map(v => v.venda_id));
		const dindins = await this.getDindins();

		function totalVenda(item) {
			return item.quantidade * dindins[item.dindin_id].valor;
		}

		const desconto = vendasMes.reduce((a,b) => a+b.desconto, 0);

		if (itemVendas.length === 0)
			return 0;
		else
			return itemVendas.reduce((a,b) => a + totalVenda(b), 0) - desconto;
	},

	async newVenda(dia, mes, ano, horas, desconto, vendaDindins) {

		if (mes < 10) mes = '0'+mes;
		if (dia < 10) dia = '0'+dia;

		let result = await this._cliente
			.from('venda')
			.insert({ dia: `${ano}-${mes}-${dia} ${horas}:00 -4:00`, desconto })
			.select()
			.throwOnError();

		//Update this.vendas
		this._vendas.push(result.data[0]);

		const venda_id = result.data[0].venda_id;
		const items = [];
		for (const dindin of vendaDindins) {
			items.push({
				venda_id,
				dindin_id: dindin.dindin_id,
				quantidade: parseInt(dindin.quantidade),
				metodo: dindin.metodo
			});
		}

		result = await this._cliente
			.from('item_venda')
			.insert(items)
			.throwOnError();

		//Update this._itemVendas
		this._itemVendas.push(...items);

		return venda_id;
	},

	async deleteVenda(vendaID) {
		//Primeiro deletamos os item_vendas com chave vendaID

		let result = await this._cliente
			.from('item_venda')
			.delete()
			.eq('venda_id', vendaID);

		if (result.error)
			return false;

		//Update this._itemVendas
		this._itemVendas = this._itemVendas.filter(item => item.venda_id != vendaID);

		result = await this._cliente
			.from('venda')
			.delete()
			.eq('venda_id', vendaID);

		//Update this._vendas
		this._vendas = this._vendas.filter(v=>v.venda_id != vendaID);

		return result.error ? false : true;
	},

	//Apenas um mockup para testes
	async mockDelete(vendaID) {
		console.log(`Deletando venda_id:${vendaID}`);
		await new Promise(r => setTimeout(r, 2000));
		console.log("Deletado! retornando...");

		return true;
	},

	async getTotalMetodo(metodo, vendasID) {
		const itemVendas = await this.getItemVendas(vendasID);
		const dindins = await this.getDindins();

		function totalItem(item) {
			return item.quantidade * dindins[item.dindin_id].valor;
		}

		return itemVendas
			.filter(item=> vendasID.includes(item.venda_id) && item.metodo === metodo)
			.reduce((acc,item)=> acc + totalItem(item), 0);
	}
};
