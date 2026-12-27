'use strict';

'require view';
'require fs';
'require ui';

function parseInfo(stdout) {
	var d = {};

	(stdout || '').split(/\r?\n/).forEach(function(line) {
		var i = line.indexOf('=');
		if (i > 0)
			d[line.slice(0, i)] = line.slice(i + 1);
	});

	return d;
}

function macOrDash(v) {
	if (!v || v === '00:00:00:00:00:00' || v === 'ff:ff:ff:ff:ff:ff')
		return '-';
	return v;
}

function row(label, value) {
	return E('tr', { 'class': 'tr' }, [
		E('td', { 'class': 'td', 'width': '35%' }, label),
		E('td', { 'class': 'td' }, value || '-')
	]);
}

return view.extend({
	load: function() {
		return fs.exec('/usr/sbin/ds100-info');
	},

	render: function(res) {
		var d = parseInfo(res && res.stdout);
		var rows = [
			row(_('Model'), d.MODEL),
			row(_('Firmware'), d.FIRMWARE),
			row(_('bdinfo MAC (offset 0xde00)'), macOrDash(d.BDINFO_MAC)),
			row(_('Factory WiFi MAC (offset 0x4)'), macOrDash(d.FACTORY_MAC)),
			row(_('Factory LAN MAC (offset 0x2a)'), macOrDash(d.FACTORY_LAN_MAC)),
			row(_('Factory WAN MAC (offset 0x24)'), macOrDash(d.FACTORY_WAN_MAC))
		];
		var buttons = [];

		if (d.HAS_5GMODEM === '1') {
			buttons.push(E('button', {
				'class': 'btn cbi-button cbi-button-action',
				'click': function(ev) {
					var btn = ev.currentTarget;
					btn.disabled = true;
					return fs.exec('/usr/share/5gmodem/reboot_modem.sh', [ 'soft' ])
						.then(function(r) {
							ui.addNotification(null, E('p',
								r.code === 0 ? _('5G radio restart requested.') :
								_('5G radio restart failed.')),
								r.code === 0 ? 'info' : 'error');
						})
						.catch(function(err) {
							ui.addNotification(null, E('p', String(err)), 'error');
						})
						.finally(function() {
							btn.disabled = false;
						});
				}
			}, _('Restart 5G radio')));
		}

		return E('div', { 'class': 'cbi-map' }, [
			E('h2', {}, _('DS100 board information')),
			E('div', { 'class': 'cbi-map-descr' },
				_('Read-only board information. The example bdinfo file from the Cudy TR3000 uses offset 0xde00 for its MAC; Dinstar DS100 uses the factory partition MAC at offset 0x4.')),
			E('fieldset', { 'class': 'cbi-section' }, [
				E('table', { 'class': 'table' }, [ E('tbody', {}, rows) ])
			]),
			E('fieldset', { 'class': 'cbi-section' }, [
				E('p', {}, [
					E('a', { 'href': L.url('admin/network/wireless') }, _('Wireless settings')),
					' | ',
					E('a', { 'href': L.url('admin/modem/5gmodem') }, _('5G Modem page'))
				]),
				E('div', { 'class': 'cbi-section-actions' }, buttons)
			])
		]);
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
