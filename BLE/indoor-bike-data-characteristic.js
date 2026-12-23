var Bleno = require('@stoprocent/bleno');
var DEBUG = false;

class IndoorBikeDataCharacteristic extends Bleno.Characteristic {

	constructor() {
		super({
			uuid: '2AD2',
			value: null,
			properties: ['notify'],
			descriptors: []
		});
	}

	notify(event) {
		if (!('power' in event) && !('hr' in event)) {
			// ignore events with no power and no hr data
			return this.RESULT_SUCCESS;
		}

		var buffer = Buffer.alloc(10);
		// speed + power + heart rate
		buffer.writeUInt8(0x44, 0);
		buffer.writeUInt8(0x02, 1);

		var index = 2;
		if ('speed' in event) {
			buffer.writeInt16LE(parseInt(event.speed), index);
			index += 2;
		}

		if ('rpm' in event) {
			buffer.writeInt16LE(event.rpm * 2, index);
			index += 2;
		}

		if ('power' in event) {
			buffer.writeInt16LE(event.power, index);
			index += 2;
		}

		if ('hr' in event) {
			buffer.writeUInt16LE(event.hr, index);
			index += 2;
		}

		super.notify(buffer); // send to all subscribed clients via base class
		return this.RESULT_SUCCESS;
	}

};

module.exports = IndoorBikeDataCharacteristic;
