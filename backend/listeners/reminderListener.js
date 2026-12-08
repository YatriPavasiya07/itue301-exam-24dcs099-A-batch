const appointmentEvents = require('../events/appointmentEvents');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

appointmentEvents.on('appointment-booked', async (data) => {
  try {
    console.log(`[REMINDER] start ${new Date().toISOString()} - ${data.appointmentNo} - ${data.doctorName} - ${data.date} ${data.timeSlot}`);
    await delay(2000);
    console.log(`[REMINDER] done ${new Date().toISOString()} - SMS sent for ${data.appointmentNo}`);
  } catch (err) {
    console.error('[REMINDER] error:', err.message);
  }
});