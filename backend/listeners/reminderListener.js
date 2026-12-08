const appointmentEmitter = require('../events/appointmentEvents');

/**
 * Simulates an asynchronous 2-second SMS reminder whenever an appointment is booked.
 * Errors are caught and logged so background failures never crash the Express server.
 */
appointmentEmitter.on('appointment-booked', async (payload) => {
  const { appointmentNo, doctorName, date, timeSlot } = payload || {};
  try {
    console.log(
      `[REMINDER] start | ${new Date().toISOString()} | Appointment ${appointmentNo} with ${doctorName} on ${new Date(date).toISOString().slice(0, 10)} at ${timeSlot}`
    );

    await new Promise((resolve) => setTimeout(resolve, 2000));

    console.log(
      `[REMINDER] done  | ${new Date().toISOString()} | SMS reminder sent for ${appointmentNo}`
    );
  } catch (err) {
    console.error(
      `[REMINDER] error | ${new Date().toISOString()} | Failed for ${appointmentNo}:`,
      err.message
    );
  }
});
