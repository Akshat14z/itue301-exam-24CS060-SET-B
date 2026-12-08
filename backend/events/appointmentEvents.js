const EventEmitter = require('events');

/**
 * Custom EventEmitter for appointment lifecycle domain events.
 */
class AppointmentEmitter extends EventEmitter {}

const appointmentEmitter = new AppointmentEmitter();

module.exports = appointmentEmitter;
