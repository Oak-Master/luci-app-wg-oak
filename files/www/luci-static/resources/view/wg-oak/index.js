'use strict';
'require view';
'require rpc';
'require ui';
'require poll';
'require uqr';

var callGetState = rpc.declare({
	object: 'luci.wg_oak',
	method: 'getState',
	params: ['iface'],
	expect: { '': {} }
});

var callCreatePeer = rpc.declare({
	object: 'luci.wg_oak',
	method: 'createPeer',
	params: ['iface', 'name']
});

var callTogglePeer = rpc.declare({
	object: 'luci.wg_oak',
	method: 'togglePeer',
	params: ['iface', 'section', 'disabled']
});

var callDeletePeer = rpc.declare({
	object: 'luci.wg_oak',
	method: 'deletePeer',
	params: ['iface', 'section']
});

var callGetPeerConfig = rpc.declare({
	object: 'luci.wg_oak',
	method: 'getPeerConfig',
	params: ['iface', 'section']
});

var callSaveSettings = rpc.declare({
	object: 'luci.wg_oak',
	method: 'saveSettings',
	params: ['endpoint_host', 'dns', 'mtu', 'allowed_ips']
});

function formatBytes(bytes) {
	var b = Number(bytes || 0);
	if (b < 1024) return b + ' B';
	var units = ['KiB', 'MiB', 'GiB', 'TiB'];
	var i = -1;
	do {
		b /= 1024;
		i++;
	} while (b >= 1024 && i < units.length - 1);
	return b.toFixed(b >= 100 ? 1 : 2) + ' ' + units[i];
}

function formatAge(age) {
	if (age === null || age === undefined || age < 0) return 'Nunca';
	if (age < 60) return 'há ' + age + 's';
	if (age < 3600) return 'há ' + Math.floor(age / 60) + 'm ' + (age % 60) + 's';
	if (age < 86400) return 'há ' + Math.floor(age / 3600) + 'h ' + Math.floor((age % 3600) / 60) + 'm';
	return 'há ' + Math.floor(age / 86400) + 'd';
}

function formatEndpoint(state) {
	var host = (state && state.defaults && state.defaults.endpoint) ? String(state.defaults.endpoint).trim() : '';
	var port = (state && state.listen_port) ? String(state.listen_port).trim() : '';
	if (host && port) return host + ':' + port;
	if (host) return host;
	if (port) return 'Porta ' + port;
	return 'Não configurado';
}

function injectStyles() {
	if (document.getElementById('wg-oak-styles')) return;
	var css = [
		'.wgo-wrap { --wgo-card-bg: var(--background-color-high, #ffffff); --wgo-sub-bg: var(--background-color-medium, rgba(127,127,127,0.08)); --wgo-border: var(--border-color-medium, rgba(127,127,127,0.25)); --wgo-text: var(--text-color-high, inherit); --wgo-text-muted: var(--text-color-medium, inherit); --wgo-accent: var(--primary-color-high, #0284c7); display: flex; flex-direction: column; gap: 18px; color: var(--wgo-text); }',
		'[data-darkmode="true"] .wgo-wrap { --wgo-card-bg: #242424; --wgo-sub-bg: #161616; --wgo-border: #333333; --wgo-text: #f0f0f0; --wgo-text-muted: #a0a0a0; --wgo-accent: #38bdf8; }',
		'@media (prefers-color-scheme: dark) { :root:not([data-darkmode="false"]) .wgo-wrap { --wgo-card-bg: #242424; --wgo-sub-bg: #161616; --wgo-border: #333333; --wgo-text: #f0f0f0; --wgo-text-muted: #a0a0a0; --wgo-accent: #38bdf8; } }',
		'.wgo-topbar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; }',
		'.wgo-title-wrap { display: flex; flex-direction: column; gap: 2px; }',
		'.wgo-title-box { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }',
		'.wgo-title { font-size: 1.5rem; font-weight: 700; margin: 0; color: var(--wgo-text); line-height: 1.2; }',
		'.wgo-subtitle { font-size: 0.85rem; color: var(--wgo-text-muted); opacity: 0.85; }',
		'.wgo-iface-pill { display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px; border-radius: 999px; font-size: 0.78rem; font-weight: 600; font-family: monospace; background: var(--wgo-sub-bg); color: var(--wgo-accent); border: 1px solid var(--wgo-border); }',
		'.wgo-actions { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }',
		'.wgo-kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap: 12px; }',
		'.wgo-kpi { background: var(--wgo-card-bg); border: 1px solid var(--wgo-border); border-radius: 12px; padding: 14px 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }',
		'.wgo-kpi-label { font-size: 0.75rem; color: var(--wgo-text-muted); opacity: 0.85; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 6px; }',
		'.wgo-kpi-val { font-size: 1.22rem; font-weight: 700; color: var(--wgo-text); word-break: break-word; }',
		'.wgo-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(310px, 1fr)); gap: 14px; }',
		'.wgo-card { background: var(--wgo-card-bg); border: 1px solid var(--wgo-border); border-radius: 14px; padding: 16px; display: flex; flex-direction: column; gap: 12px; box-shadow: 0 1px 4px rgba(0,0,0,0.08); transition: transform 0.15s ease, border-color 0.15s ease; }',
		'.wgo-card:hover { border-color: var(--wgo-accent); transform: translateY(-1px); }',
		'.wgo-card.is-blocked { opacity: 0.7; }',
		'.wgo-card-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; }',
		'.wgo-peer-name { font-size: 1.08rem; font-weight: 700; color: var(--wgo-text); word-break: break-word; }',
		'.wgo-peer-ip { font-family: monospace; font-size: 0.84rem; color: var(--wgo-text-muted); opacity: 0.9; margin-top: 2px; }',
		'.wgo-badge { display: inline-flex; align-items: center; gap: 6px; font-size: 0.78rem; font-weight: 600; padding: 4px 10px; border-radius: 999px; white-space: nowrap; }',
		'.wgo-badge-on { background: rgba(16, 185, 129, 0.16); color: #059669; border: 1px solid rgba(16, 185, 129, 0.4); }',
		'.wgo-badge-off { background: rgba(100, 116, 139, 0.14); color: var(--wgo-text-muted); border: 1px solid rgba(100, 116, 139, 0.35); }',
		'.wgo-badge-blk { background: rgba(239, 68, 68, 0.14); color: #dc2626; border: 1px solid rgba(239, 68, 68, 0.38); }',
		'[data-darkmode="true"] .wgo-badge-on { color: #34d399; }',
		'[data-darkmode="true"] .wgo-badge-blk { color: #f87171; }',
		'@media (prefers-color-scheme: dark) { :root:not([data-darkmode="false"]) .wgo-badge-on { color: #34d399; } :root:not([data-darkmode="false"]) .wgo-badge-blk { color: #f87171; } }',
		'.wgo-dot { width: 8px; height: 8px; border-radius: 50%; background: currentColor; }',
		'.wgo-badge-on .wgo-dot { animation: wgo-pulse 1.8s infinite; }',
		'@keyframes wgo-pulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.45; transform: scale(0.85); } }',
		'.wgo-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; background: var(--wgo-sub-bg); border: 1px solid var(--wgo-border); border-radius: 10px; padding: 10px; }',
		'.wgo-stat-lbl { font-size: 0.72rem; color: var(--wgo-text-muted); opacity: 0.85; }',
		'.wgo-stat-val { font-size: 0.88rem; font-weight: 600; color: var(--wgo-text); margin-top: 2px; }',
		'.wgo-meta { font-size: 0.78rem; color: var(--wgo-text-muted); opacity: 0.85; font-family: monospace; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
		'.wgo-card-btns { display: flex; flex-wrap: wrap; gap: 6px; margin-top: auto; padding-top: 4px; }',
		'.wgo-btn { min-height: 36px; padding: 6px 12px; border-radius: 8px; font-size: 0.82rem; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; }',
		'.wgo-qr-box { display: flex; flex-direction: column; align-items: center; gap: 14px; padding: 10px 0; }',
		'.wgo-qr-svg { background: #ffffff; padding: 14px; border-radius: 12px; max-width: 260px; width: 100%; border: 1px solid rgba(127,127,127,0.25); }',
		'.wgo-qr-svg svg { width: 100%; height: auto; display: block; }',
		'.wgo-conf-pre { width: 100%; max-height: 200px; overflow: auto; padding: 10px; border-radius: 8px; font-size: 0.78rem; color: var(--wgo-text); background: var(--wgo-sub-bg); border: 1px solid var(--wgo-border); }'
	].join('\n');
	var st = document.createElement('style');
	st.id = 'wg-oak-styles';
	st.textContent = css;
	document.head.appendChild(st);
}

return view.extend({
	currentIface: '',
	state: null,
	modalOpen: false,

	load: function() {
		return callGetState(this.currentIface || '');
	},

	statusBadgeInfo: function(peer) {
		if (peer.disabled) return { cls: 'wgo-badge wgo-badge-blk', text: 'Bloqueado' };
		if (peer.connected) return { cls: 'wgo-badge wgo-badge-on', text: 'Conectado' };
		return { cls: 'wgo-badge wgo-badge-off', text: 'Offline' };
	},

	buildCard: function(peer) {
		var self = this;
		var st = this.statusBadgeInfo(peer);
		var ipText = (peer.allowed_ips && peer.allowed_ips.length) ? peer.allowed_ips.join(', ') : '(sem IP)';

		var btnQr = E('button', {
			'class': 'cbi-button cbi-button-action wgo-btn',
			'disabled': peer.has_private_key ? null : 'disabled',
			'title': peer.has_private_key ? 'Exibir QR Code' : 'Chave privada não armazenada neste peer',
			'click': function() { self.showQrModal(peer); }
		}, ['QR Code']);

		var btnDl = E('button', {
			'class': 'cbi-button cbi-button-neutral wgo-btn',
			'disabled': peer.has_private_key ? null : 'disabled',
			'title': peer.has_private_key ? 'Baixar arquivo .conf' : 'Chave privada não armazenada neste peer',
			'click': function() { self.downloadConf(peer); }
		}, ['.conf']);

		var btnToggle = E('button', {
			'class': 'cbi-button ' + (peer.disabled ? 'cbi-button-positive' : 'cbi-button-reset') + ' wgo-btn',
			'click': function() { self.handleToggle(peer); }
		}, [peer.disabled ? 'Desbloquear' : 'Bloquear']);

		var btnDel = E('button', {
			'class': 'cbi-button cbi-button-negative wgo-btn',
			'click': function() { self.showDeleteModal(peer); }
		}, ['Excluir']);

		return E('div', {
			'class': 'wgo-card' + (peer.disabled ? ' is-blocked' : ''),
			'data-peer-sec': peer.section
		}, [
			E('div', { 'class': 'wgo-card-head' }, [
				E('div', {}, [
					E('div', { 'class': 'wgo-peer-name' }, [peer.name]),
					E('div', { 'class': 'wgo-peer-ip' }, [ipText])
				]),
				E('span', { 'class': st.cls, 'data-role': 'badge' }, [
					E('span', { 'class': 'wgo-dot' }),
					E('span', { 'data-role': 'badge-text' }, [st.text])
				])
			]),
			E('div', { 'class': 'wgo-stats' }, [
				E('div', {}, [
					E('div', { 'class': 'wgo-stat-lbl' }, ['↓ Download']),
					E('div', { 'class': 'wgo-stat-val', 'data-role': 'tx' }, [formatBytes(peer.tx_bytes)])
				]),
				E('div', {}, [
					E('div', { 'class': 'wgo-stat-lbl' }, ['↑ Upload']),
					E('div', { 'class': 'wgo-stat-val', 'data-role': 'rx' }, [formatBytes(peer.rx_bytes)])
				]),
				E('div', {}, [
					E('div', { 'class': 'wgo-stat-lbl' }, ['Handshake']),
					E('div', { 'class': 'wgo-stat-val', 'data-role': 'hs' }, [formatAge(peer.handshake_age)])
				])
			]),
			E('div', { 'class': 'wgo-meta', 'data-role': 'ep', 'title': peer.endpoint || 'Sem conexão ativa' }, [
				peer.endpoint ? ('Origem: ' + peer.endpoint) : ('Chave: ' + (peer.public_key || '').slice(0, 18) + '...')
			]),
			E('div', { 'class': 'wgo-card-btns' }, [btnQr, btnDl, btnToggle, btnDel])
		]);
	},

	patchDom: function(newState) {
		var container = document.getElementById('wgo-root');
		if (!container || !newState) return;

		var peers = newState.peers || [];
		var total = peers.length;
		var online = 0, totalDown = 0, totalUp = 0;
		for (var i = 0; i < peers.length; i++) {
			if (peers[i].connected) online++;
			totalDown += Number(peers[i].tx_bytes || 0);
			totalUp += Number(peers[i].rx_bytes || 0);
		}

		var elTotal = document.getElementById('wgo-kpi-total');
		var elOnline = document.getElementById('wgo-kpi-online');
		var elDown = document.getElementById('wgo-kpi-down');
		var elUp = document.getElementById('wgo-kpi-up');
		var elEp = document.getElementById('wgo-kpi-ep');
		var elIface = document.getElementById('wgo-iface-pill');
		if (elTotal) elTotal.textContent = String(total);
		if (elOnline) elOnline.textContent = online + ' / ' + total;
		if (elDown) elDown.textContent = formatBytes(totalDown);
		if (elUp) elUp.textContent = formatBytes(totalUp);
		if (elEp) elEp.textContent = formatEndpoint(newState);
		if (elIface) elIface.textContent = newState.iface || 'wg0';

		var grid = document.getElementById('wgo-grid');
		if (!grid) return;

		var existing = grid.querySelectorAll('[data-peer-sec]');
		var sameSet = (existing.length === peers.length);
		if (sameSet) {
			for (var j = 0; j < peers.length; j++) {
				if (existing[j].getAttribute('data-peer-sec') !== peers[j].section) {
					sameSet = false;
					break;
				}
			}
		}

		if (!sameSet) {
			if (!this.modalOpen) {
				grid.innerHTML = '';
				if (peers.length === 0) {
					grid.appendChild(E('div', { 'class': 'wgo-kpi' }, ['Nenhum cliente cadastrado. Clique em "+ Novo Cliente" para começar.']));
				} else {
					for (var k = 0; k < peers.length; k++) {
						grid.appendChild(this.buildCard(peers[k]));
					}
				}
			}
			return;
		}

		for (var m = 0; m < peers.length; m++) {
			var p = peers[m];
			var card = existing[m];
			var st = this.statusBadgeInfo(p);
			card.className = 'wgo-card' + (p.disabled ? ' is-blocked' : '');
			var badge = card.querySelector('[data-role="badge"]');
			var badgeTxt = card.querySelector('[data-role="badge-text"]');
			if (badge) badge.className = st.cls;
			if (badgeTxt) badgeTxt.textContent = st.text;
			var tx = card.querySelector('[data-role="tx"]');
			var rx = card.querySelector('[data-role="rx"]');
			var hs = card.querySelector('[data-role="hs"]');
			var ep = card.querySelector('[data-role="ep"]');
			if (tx) tx.textContent = formatBytes(p.tx_bytes);
			if (rx) rx.textContent = formatBytes(p.rx_bytes);
			if (hs) hs.textContent = formatAge(p.handshake_age);
			if (ep) ep.textContent = p.endpoint ? ('Origem: ' + p.endpoint) : ('Chave: ' + (p.public_key || '').slice(0, 18) + '...');
		}
	},

	refreshNow: function() {
		var self = this;
		return callGetState(this.currentIface || '').then(function(st) {
			if (st && st.iface) {
				self.state = st;
				self.patchDom(st);
			}
		});
	},

	showCreateModal: function() {
		var self = this;
		self.modalOpen = true;
		var inp = E('input', {
			'type': 'text',
			'class': 'cbi-input-text',
			'placeholder': 'Ex.: Celular, Notebook, Escritório',
			'style': 'width: 100%; margin-top: 8px;'
		});

		var errBox = E('div', { 'style': 'color: #dc2626; margin-top: 8px; font-size: 0.85rem;' });

		var btnSubmit = E('button', {
			'class': 'cbi-button cbi-button-positive',
			'click': function() {
				var name = (inp.value || '').trim();
				if (!name) {
					errBox.textContent = 'Informe um nome para o cliente.';
					return;
				}
				btnSubmit.disabled = true;
				btnSubmit.textContent = 'Criando...';
				callCreatePeer(self.state.iface, name).then(function(res) {
					if (!res || !res.ok) {
						errBox.textContent = (res && res.error) ? res.error : 'Erro ao criar cliente.';
						btnSubmit.disabled = false;
						btnSubmit.textContent = 'Criar';
						return;
					}
					self.modalOpen = false;
					ui.hideModal();
					self.refreshNow().then(function() {
						var created = null;
						for (var i = 0; i < (self.state.peers || []).length; i++) {
							if (self.state.peers[i].section === res.section) {
								created = self.state.peers[i];
								break;
							}
						}
						if (created) self.showQrModal(created);
					});
				});
			}
		}, ['Criar']);

		ui.showModal('Novo Cliente — WG Oak', [
			E('p', {}, ['Será gerado automaticamente um par de chaves, PresharedKey e o próximo IP livre na interface ' + (this.state.iface || 'wg0') + '.']),
			E('label', {}, ['Nome do dispositivo:']),
			inp,
			errBox,
			E('div', { 'class': 'right', 'style': 'margin-top: 16px; display: flex; gap: 8px; justify-content: flex-end;' }, [
				E('button', { 'class': 'cbi-button', 'click': function() { self.modalOpen = false; ui.hideModal(); } }, ['Cancelar']),
				btnSubmit
			])
		]);
		setTimeout(function() { inp.focus(); }, 60);
	},

	showQrModal: function(peer) {
		var self = this;
		self.modalOpen = true;
		callGetPeerConfig(self.state.iface, peer.section).then(function(res) {
			if (!res || !res.ok) {
				self.modalOpen = false;
				ui.addNotification(null, E('p', {}, [res ? res.error : 'Erro ao obter configuração.']), 'error');
				return;
			}
			var qrWrap = E('div', { 'class': 'wgo-qr-svg' });
			var svgStr = uqr.render('svg', res.config);
			if (typeof svgStr === 'string') {
				qrWrap.innerHTML = svgStr;
			} else if (svgStr instanceof Node) {
				qrWrap.appendChild(svgStr);
			}

			ui.showModal('WG Oak — ' + peer.name, [
				E('div', { 'class': 'wgo-qr-box' }, [
					qrWrap,
					E('pre', { 'class': 'wgo-conf-pre' }, [res.config])
				]),
				E('div', { 'class': 'right', 'style': 'display: flex; gap: 8px; justify-content: flex-end;' }, [
					E('button', {
						'class': 'cbi-button cbi-button-action',
						'click': function() { self.triggerDownload(peer.name, res.config); }
					}, ['Baixar .conf']),
					E('button', {
						'class': 'cbi-button',
						'click': function() { self.modalOpen = false; ui.hideModal(); }
					}, ['Fechar'])
				])
			]);
		});
	},

	triggerDownload: function(name, content) {
		var safe = String(name || 'wg-oak').replace(/[^a-zA-Z0-9_-]/g, '_');
		var blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
		var url = URL.createObjectURL(blob);
		var a = document.createElement('a');
		a.href = url;
		a.download = safe + '.conf';
		document.body.appendChild(a);
		a.click();
		document.body.removeChild(a);
		URL.revokeObjectURL(url);
	},

	downloadConf: function(peer) {
		var self = this;
		callGetPeerConfig(this.state.iface, peer.section).then(function(res) {
			if (!res || !res.ok) {
				ui.addNotification(null, E('p', {}, [res ? res.error : 'Erro ao gerar .conf']), 'error');
				return;
			}
			self.triggerDownload(peer.name, res.config);
		});
	},

	handleToggle: function(peer) {
		var self = this;
		callTogglePeer(this.state.iface, peer.section, !peer.disabled).then(function(res) {
			if (!res || !res.ok) {
				ui.addNotification(null, E('p', {}, [res ? res.error : 'Erro ao alterar estado.']), 'error');
				return;
			}
			self.refreshNow();
		});
	},

	showDeleteModal: function(peer) {
		var self = this;
		self.modalOpen = true;
		ui.showModal('Excluir Cliente', [
			E('p', {}, ['Tem certeza que deseja excluir permanentemente "', peer.name, '"? Ele perderá o acesso à VPN imediatamente.']),
			E('div', { 'class': 'right', 'style': 'margin-top: 16px; display: flex; gap: 8px; justify-content: flex-end;' }, [
				E('button', { 'class': 'cbi-button', 'click': function() { self.modalOpen = false; ui.hideModal(); } }, ['Cancelar']),
				E('button', {
					'class': 'cbi-button cbi-button-negative',
					'click': function() {
						callDeletePeer(self.state.iface, peer.section).then(function(res) {
							self.modalOpen = false;
							ui.hideModal();
							if (!res || !res.ok) {
								ui.addNotification(null, E('p', {}, [res ? res.error : 'Erro ao excluir.']), 'error');
								return;
							}
							self.refreshNow();
						});
					}
				}, ['Excluir'])
			])
		]);
	},

	showSettingsModal: function() {
		var self = this;
		self.modalOpen = true;
		var d = (this.state && this.state.defaults) ? this.state.defaults : {};
		var inEp = E('input', { 'type': 'text', 'class': 'cbi-input-text', 'value': d.endpoint || '', 'style': 'width:100%' });
		var inDns = E('input', { 'type': 'text', 'class': 'cbi-input-text', 'value': d.dns || '', 'style': 'width:100%' });
		var inMtu = E('input', { 'type': 'text', 'class': 'cbi-input-text', 'value': d.mtu || '1412', 'style': 'width:100%' });
		var inAllow = E('input', { 'type': 'text', 'class': 'cbi-input-text', 'value': d.allowed_ips || '0.0.0.0/0, ::/0', 'style': 'width:100%' });

		ui.showModal('Configurações — WG Oak', [
			E('div', { 'style': 'display:flex; flex-direction:column; gap:10px;' }, [
				E('div', {}, [E('label', {}, ['Endpoint Público (domínio DDNS ou IP):']), inEp]),
				E('div', {}, [E('label', {}, ['Servidor DNS para os clientes:']), inDns]),
				E('div', {}, [E('label', {}, ['MTU (1412 recomendado para PPPoE):']), inMtu]),
				E('div', {}, [E('label', {}, ['AllowedIPs padrão do cliente:']), inAllow])
			]),
			E('div', { 'class': 'right', 'style': 'margin-top: 16px; display: flex; gap: 8px; justify-content: flex-end;' }, [
				E('button', { 'class': 'cbi-button', 'click': function() { self.modalOpen = false; ui.hideModal(); } }, ['Cancelar']),
				E('button', {
					'class': 'cbi-button cbi-button-positive',
					'click': function() {
						callSaveSettings(inEp.value, inDns.value, inMtu.value, inAllow.value).then(function() {
							self.modalOpen = false;
							ui.hideModal();
							self.refreshNow();
						});
					}
				}, ['Salvar'])
			])
		]);
	},

	render: function(state) {
		var self = this;
		state = state || {};
		this.state = state;
		this.currentIface = state.iface || 'wg0';
		injectStyles();

		var peers = state.peers || [];
		var online = 0, totalDown = 0, totalUp = 0;
		for (var i = 0; i < peers.length; i++) {
			if (peers[i].connected) online++;
			totalDown += Number(peers[i].tx_bytes || 0);
			totalUp += Number(peers[i].rx_bytes || 0);
		}

		var ifaceSelect = null;
		if ((state.interfaces || []).length > 1) {
			ifaceSelect = E('select', {
				'class': 'cbi-input-select',
				'change': function(ev) {
					self.currentIface = ev.target.value;
					self.refreshNow();
				}
			}, state.interfaces.map(function(ifn) {
				return E('option', { 'value': ifn, 'selected': ifn === state.iface ? 'selected' : null }, [ifn]);
			}));
		}

		var grid = E('div', { 'id': 'wgo-grid', 'class': 'wgo-grid' });
		if (peers.length === 0) {
			grid.appendChild(E('div', { 'class': 'wgo-kpi' }, ['Nenhum cliente cadastrado. Clique em "+ Novo Cliente" para começar.']));
		} else {
			for (var k = 0; k < peers.length; k++) {
				grid.appendChild(this.buildCard(peers[k]));
			}
		}

		var epLabel = formatEndpoint(state);

		var root = E('div', { 'id': 'wgo-root', 'class': 'wgo-wrap' }, [
			E('div', { 'class': 'wgo-topbar' }, [
				E('div', { 'class': 'wgo-title-wrap' }, [
					E('div', { 'class': 'wgo-title-box' }, [
						E('h2', { 'class': 'wgo-title', 'title': 'OpenWrt Access Keeper' }, ['WG Oak']),
						ifaceSelect || E('span', { 'id': 'wgo-iface-pill', 'class': 'wgo-iface-pill' }, [state.iface || 'wg0'])
					]),
					E('div', { 'class': 'wgo-subtitle' }, ['OpenWrt Access Keeper'])
				]),
				E('div', { 'class': 'wgo-actions' }, [
					E('button', { 'class': 'cbi-button cbi-button-neutral wgo-btn', 'click': function() { self.showSettingsModal(); } }, ['Configurações']),
					E('button', { 'class': 'cbi-button cbi-button-positive wgo-btn', 'click': function() { self.showCreateModal(); } }, ['+ Novo Cliente'])
				])
			]),
			E('div', { 'class': 'wgo-kpis' }, [
				E('div', { 'class': 'wgo-kpi' }, [
					E('div', { 'class': 'wgo-kpi-label' }, ['Clientes']),
					E('div', { 'id': 'wgo-kpi-total', 'class': 'wgo-kpi-val' }, [String(peers.length)])
				]),
				E('div', { 'class': 'wgo-kpi' }, [
					E('div', { 'class': 'wgo-kpi-label' }, ['Conectados']),
					E('div', { 'id': 'wgo-kpi-online', 'class': 'wgo-kpi-val' }, [online + ' / ' + peers.length])
				]),
				E('div', { 'class': 'wgo-kpi' }, [
					E('div', { 'class': 'wgo-kpi-label' }, ['↓ Download Total']),
					E('div', { 'id': 'wgo-kpi-down', 'class': 'wgo-kpi-val' }, [formatBytes(totalDown)])
				]),
				E('div', { 'class': 'wgo-kpi' }, [
					E('div', { 'class': 'wgo-kpi-label' }, ['↑ Upload Total']),
					E('div', { 'id': 'wgo-kpi-up', 'class': 'wgo-kpi-val' }, [formatBytes(totalUp)])
				]),
				E('div', { 'class': 'wgo-kpi' }, [
					E('div', { 'class': 'wgo-kpi-label' }, ['Endpoint']),
					E('div', { 'id': 'wgo-kpi-ep', 'class': 'wgo-kpi-val', 'style': 'font-size:0.98rem;' }, [epLabel])
				])
			]),
			grid
		]);

		poll.add(function() {
			return callGetState(self.currentIface || '').then(function(st) {
				if (st && st.iface) {
					self.state = st;
					self.patchDom(st);
				}
			});
		}, 5);

		return root;
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
