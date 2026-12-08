const appointmentEvents = require('../events/appointmentEvents');

appointmentEvents.on('appointment-booked', ({ appointmentNo, doctorName, date, timeSlot }) => {
  try {
    console.log(
      `[REMINDER] start [${new Date().toISOString()}] Sending SMS reminder for ${appointmentNo} (${doctorName}, ${date}, ${timeSlot})`
    );
    setTimeout(() => {
      try {
        console.log(
          `[REMINDER] done [${new Date().toISOString()}] SMS reminder sent for ${appointmentNo}`
        );
      } catch (innerErr) {
        console.error('[REMINDER] error in async callback:', innerErr);
      }
    }, 2000);
  } catch (err) {
    console.error('[REMINDER] error:', err);
  }
});
