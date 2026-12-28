'use strict';

'require view';
'require fs';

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
			row(_('bdinfo base MAC (offset 0xde00)'), macOrDash(d.BDINFO_MAC)),
			row(_('GMAC0 MAC (base)'), macOrDash(d.GMAC0_MAC)),
			row(_('GMAC1 MAC (base+1)'), macOrDash(d.GMAC1_MAC)),
			row(_('LAN MAC (base+2)'), macOrDash(d.LAN_MAC)),
			row(_('WAN MAC (base+3)'), macOrDash(d.WAN_MAC)),
			row(_('WiFi 2.4G MAC (base+4)'), macOrDash(d.WIFI2G_MAC)),
			row(_('WiFi 5G MAC (base+5)'), macOrDash(d.WIFI5G_MAC))
		];
		return E('div', { 'class': 'cbi-map' }, [
			E('h2', {}, _('DS100 board information')),
			E('div', { 'class': 'cbi-map-descr' },
				_('Read-only board information. All MAC addresses are derived from the bdinfo base MAC at offset 0xde00; Factory MAC fields are not used.')),
			E('fieldset', { 'class': 'cbi-section' }, [
				E('table', { 'class': 'table' }, [ E('tbody', {}, rows) ])
			]),
			E('fieldset', { 'class': 'cbi-section' }, [
				E('p', {}, [
					E('a', { 'href': L.url('admin/network/wireless') }, _('Wireless settings')),
					' | ',
					E('a', { 'href': L.url('admin/modem/qmodem') }, _('QModem page'))
				])
			])
		]);
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
